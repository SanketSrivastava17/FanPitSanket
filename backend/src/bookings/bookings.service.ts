import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Booking, BookingDocument, BookingStatus as SchemaBookingStatus } from '../schemas/booking.schema';
import { Space, SpaceDocument } from '../schemas/space.schema';
import { User, UserDocument } from '../schemas/user.schema';
import {
    CreateBookingDto,
    UpdateBookingDto,
    BookingQueryDto,
    BookingAvailabilityDto,
    BookingStatus,
    BookingDuration
} from './dto/booking.dto';

@Injectable()
export class BookingsService {
    constructor(
        @InjectModel(Booking.name) private bookingModel: Model<BookingDocument>,
        @InjectModel(Space.name) private spaceModel: Model<SpaceDocument>,
        @InjectModel(User.name) private userModel: Model<UserDocument>,
    ) { }

    async create(createBookingDto: CreateBookingDto, userId: string): Promise<Booking> {
        // Verify space exists and is active
        const space = await this.spaceModel.findById(createBookingDto.spaceId);
        if (!space || !space.isActive) {
            throw new NotFoundException('Space not found or not available');
        }

        // Check if user exists
        const user = await this.userModel.findById(userId);
        if (!user) {
            throw new NotFoundException('User not found');
        }

        // Validate dates
        const startDate = new Date(createBookingDto.startDate);
        const endDate = new Date(createBookingDto.endDate);
        const now = new Date();

        if (startDate <= now) {
            throw new BadRequestException('Start date must be in the future');
        }

        if (endDate <= startDate) {
            throw new BadRequestException('End date must be after start date');
        }

        // Check availability
        const isAvailable = await this.checkAvailability({
            spaceId: createBookingDto.spaceId,
            startDate: createBookingDto.startDate,
            endDate: createBookingDto.endDate
        });

        if (!isAvailable) {
            throw new BadRequestException('Space is not available for the selected dates');
        }

        // Validate capacity
        if (createBookingDto.numberOfGuests > space.capacity) {
            throw new BadRequestException(`Space capacity is ${space.capacity}, but ${createBookingDto.numberOfGuests} guests requested`);
        }

        // Calculate total amount (validation)
        const calculatedAmount = this.calculateBookingAmount(space, createBookingDto);
        if (Math.abs(calculatedAmount - createBookingDto.totalAmount) > 0.01) {
            throw new BadRequestException('Total amount mismatch');
        }

        // Create booking
        const booking = new this.bookingModel({
            userId,
            spaceId: createBookingDto.spaceId,
            startTime: new Date(createBookingDto.startDate),
            endTime: new Date(createBookingDto.endDate),
            numberOfGuests: createBookingDto.numberOfGuests,
            status: SchemaBookingStatus.PENDING,
            specialRequests: createBookingDto.specialRequests,
            pricing: {
                basePrice: createBookingDto.totalAmount,
                taxes: 0,
                totalAmount: createBookingDto.totalAmount,
                peakHourSurcharge: 0,
                discount: 0
            },
            payment: {
                razorpayOrderId: '', // Will be set when payment is initiated
                amount: createBookingDto.totalAmount,
                currency: 'INR',
                status: 'pending' as any
            }
        });

        return booking.save();
    }

    async findAll(query: BookingQueryDto): Promise<{ bookings: Booking[]; total: number; page: number; limit: number }> {
        const { page = 1, limit = 10, ...filters } = query;
        const skip = (page - 1) * limit;

        // Build filter object
        const filterObj: any = {};
        if (filters.spaceId) filterObj.spaceId = filters.spaceId;
        if (filters.userId) filterObj.userId = filters.userId;
        if (filters.status) filterObj.status = filters.status;

        if (filters.startDate || filters.endDate) {
            filterObj.$and = [];
            if (filters.startDate) {
                filterObj.$and.push({ startTime: { $gte: new Date(filters.startDate) } });
            }
            if (filters.endDate) {
                filterObj.$and.push({ endTime: { $lte: new Date(filters.endDate) } });
            }
        }

        const [bookings, total] = await Promise.all([
            this.bookingModel
                .find(filterObj)
                .populate('spaceId', 'name location images')
                .populate('userId', 'firstName lastName email')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .exec(),
            this.bookingModel.countDocuments(filterObj)
        ]);

        return {
            bookings,
            total,
            page,
            limit
        };
    }

    async findOne(id: string, userId: string, userRole: string): Promise<Booking> {
        const booking = await this.bookingModel
            .findById(id)
            .populate('spaceId', 'name location images pricing amenities')
            .populate('userId', 'firstName lastName email phone')
            .exec();

        if (!booking) {
            throw new NotFoundException('Booking not found');
        }

        // Check access permissions
        if (userRole === 'consumer' && booking.userId.toString() !== userId) {
            throw new ForbiddenException('Access denied');
        }

        // For brand owners, we need to check if they own the space
        if (userRole === 'brand_owner') {
            const space = await this.spaceModel.findById(booking.spaceId);
            if (!space || space.ownerId.toString() !== userId) {
                throw new ForbiddenException('Access denied');
            }
        }

        return booking;
    }

    async update(id: string, updateBookingDto: UpdateBookingDto, userId: string, userRole: string): Promise<Booking> {
        const booking = await this.bookingModel.findById(id);

        if (!booking) {
            throw new NotFoundException('Booking not found');
        }

        // Check permissions
        let canEdit = userRole === 'staff' || (userRole === 'consumer' && booking.userId.toString() === userId);

        if (userRole === 'brand_owner') {
            const space = await this.spaceModel.findById(booking.spaceId);
            canEdit = space ? space.ownerId.toString() === userId : false;
        }

        if (!canEdit) {
            throw new ForbiddenException('Access denied');
        }

        // Validate status changes
        if (updateBookingDto.status) {
            const validTransitions = this.getValidStatusTransitions(booking.status as any, userRole);
            if (!validTransitions.includes(updateBookingDto.status)) {
                throw new BadRequestException(`Cannot change status from ${booking.status} to ${updateBookingDto.status}`);
            }
        }

        // If dates are being updated, check availability
        if (updateBookingDto.startDate || updateBookingDto.endDate) {
            const startDate = updateBookingDto.startDate || booking.startTime.toISOString();
            const endDate = updateBookingDto.endDate || booking.endTime.toISOString();

            const isAvailable = await this.checkAvailability({
                spaceId: booking.spaceId.toString(),
                startDate,
                endDate
            }, id); // Exclude current booking from availability check

            if (!isAvailable) {
                throw new BadRequestException('Space is not available for the selected dates');
            }
        }

        // Update specific fields
        if (updateBookingDto.status) {
            booking.status = updateBookingDto.status as any;
        }
        if (updateBookingDto.startDate) {
            booking.startTime = new Date(updateBookingDto.startDate);
        }
        if (updateBookingDto.endDate) {
            booking.endTime = new Date(updateBookingDto.endDate);
        }
        if (updateBookingDto.numberOfGuests) {
            booking.numberOfGuests = updateBookingDto.numberOfGuests;
        }
        if (updateBookingDto.specialRequests !== undefined) {
            booking.specialRequests = updateBookingDto.specialRequests;
        }

        return booking.save();
    }

    async remove(id: string, userId: string, userRole: string): Promise<void> {
        const booking = await this.bookingModel.findById(id);

        if (!booking) {
            throw new NotFoundException('Booking not found');
        }

        // Only allow deletion by booking owner or staff
        const canDelete = userRole === 'staff' ||
            (userRole === 'consumer' && booking.userId.toString() === userId);

        if (!canDelete) {
            throw new ForbiddenException('Access denied');
        }

        // Only allow deletion of pending bookings
        if (booking.status !== SchemaBookingStatus.PENDING) {
            throw new BadRequestException('Can only delete pending bookings');
        }

        await this.bookingModel.findByIdAndDelete(id);
    }

    async checkAvailability(availabilityDto: BookingAvailabilityDto, excludeBookingId?: string): Promise<boolean> {
        const { spaceId, startDate, endDate } = availabilityDto;

        const query: any = {
            spaceId,
            status: { $in: [SchemaBookingStatus.PENDING, SchemaBookingStatus.CONFIRMED] },
            $or: [
                {
                    startTime: { $lt: new Date(endDate) },
                    endTime: { $gt: new Date(startDate) }
                }
            ]
        };

        if (excludeBookingId) {
            query._id = { $ne: excludeBookingId };
        }

        const conflictingBooking = await this.bookingModel.findOne(query);
        return !conflictingBooking;
    }

    async getMyBookings(userId: string, query: BookingQueryDto): Promise<{ bookings: Booking[]; total: number; page: number; limit: number }> {
        return this.findAll({ ...query, userId });
    }

    async getSpaceBookings(spaceId: string, ownerId: string, query: BookingQueryDto): Promise<{ bookings: Booking[]; total: number; page: number; limit: number }> {
        // Verify space ownership
        const space = await this.spaceModel.findById(spaceId);
        if (!space || space.ownerId.toString() !== ownerId) {
            throw new ForbiddenException('Access denied');
        }

        return this.findAll({ ...query, spaceId });
    }

    private calculateBookingAmount(space: any, bookingDto: CreateBookingDto): number {
        const startDate = new Date(bookingDto.startDate);
        const endDate = new Date(bookingDto.endDate);
        const diffTime = Math.abs(endDate.getTime() - startDate.getTime());

        let amount = 0;

        switch (bookingDto.durationType) {
            case BookingDuration.HOURLY:
                const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
                amount = diffHours * (space.pricing.hourlyRate || 0);
                break;
            case BookingDuration.DAILY:
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                amount = diffDays * (space.pricing.dailyRate || 0);
                break;
            case BookingDuration.WEEKLY:
                const diffWeeks = Math.ceil(diffTime / (1000 * 60 * 60 * 24 * 7));
                amount = diffWeeks * (space.pricing.weeklyRate || 0);
                break;
            case BookingDuration.MONTHLY:
                const diffMonths = Math.ceil(diffTime / (1000 * 60 * 60 * 24 * 30));
                amount = diffMonths * (space.pricing.monthlyRate || 0);
                break;
        }

        return amount;
    }

    private getValidStatusTransitions(currentStatus: BookingStatus, userRole: string): BookingStatus[] {
        const transitions: Record<string, Record<string, BookingStatus[]>> = {
            'pending': {
                consumer: [BookingStatus.CANCELLED],
                brand_owner: [BookingStatus.CONFIRMED, BookingStatus.CANCELLED],
                staff: [BookingStatus.CONFIRMED, BookingStatus.CANCELLED]
            },
            'confirmed': {
                consumer: [BookingStatus.CANCELLED],
                brand_owner: [BookingStatus.COMPLETED, BookingStatus.CANCELLED],
                staff: [BookingStatus.COMPLETED, BookingStatus.CANCELLED]
            },
            'cancelled': {
                consumer: [],
                brand_owner: [],
                staff: [BookingStatus.CONFIRMED] // Staff can reactivate
            },
            'completed': {
                consumer: [],
                brand_owner: [],
                staff: []
            }
        };

        return transitions[currentStatus]?.[userRole] || [];
    }

    /**
     * Create booking after successful payment verification
     */
    async createBookingFromPayment(data: {
        userId: string;
        spaceId: string;
        bookingDates: { startTime: Date; endTime: Date }[];
        totalAmount: number;
        paymentDetails: {
            razorpayOrderId: string;
            razorpayPaymentId: string;
            paymentMethod?: string;
        };
    }): Promise<Booking> {
        // Verify space exists and is active
        const space = await this.spaceModel.findById(data.spaceId);
        if (!space || !space.isActive) {
            throw new NotFoundException('Space not found or not available');
        }

        // Check if user exists
        const user = await this.userModel.findById(data.userId);
        if (!user) {
            throw new NotFoundException('User not found');
        }

        // Use the first booking date for now (can be extended for multiple slots)
        const bookingDate = data.bookingDates[0];
        const startTime = new Date(bookingDate.startTime);
        const endTime = new Date(bookingDate.endTime);

        // Check availability one more time
        const isAvailable = await this.checkAvailability({
            spaceId: data.spaceId,
            startDate: startTime.toISOString(),
            endDate: endTime.toISOString(),
        });

        if (!isAvailable) {
            throw new BadRequestException('Space is no longer available for the selected time');
        }

        // Generate booking code
        const bookingCode = `BK${Date.now()}${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

        // Calculate duration in hours
        const durationHours = Math.ceil((endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60));

        // Create booking with confirmed status since payment is verified
        const booking = new this.bookingModel({
            userId: data.userId,
            spaceId: data.spaceId,
            bookingCode,
            startTime,
            endTime,
            status: SchemaBookingStatus.CONFIRMED,
            numberOfGuests: 1, // Default, can be updated later
            duration: durationHours,
            durationType: 'hourly',
            totalAmount: data.totalAmount,
            // Payment details
            paymentDetails: {
                status: 'completed',
                razorpayOrderId: data.paymentDetails.razorpayOrderId,
                razorpayPaymentId: data.paymentDetails.razorpayPaymentId,
                paymentMethod: data.paymentDetails.paymentMethod || 'razorpay',
                paidAt: new Date(),
            },
            // Pricing breakdown
            pricingBreakdown: {
                basePrice: data.totalAmount,
                peakHourSurcharge: 0,
                discount: 0,
                taxes: 0,
                totalAmount: data.totalAmount,
            },
            createdAt: new Date(),
            updatedAt: new Date(),
        });

        const savedBooking = await booking.save();

        // Update space total bookings count
        await this.spaceModel.findByIdAndUpdate(data.spaceId, {
            $inc: { totalBookings: 1 }
        });

        return savedBooking;
    }
}
