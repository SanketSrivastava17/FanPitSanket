import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Space, SpaceDocument } from '../schemas/space.schema';
import { Booking, BookingDocument } from '../schemas/booking.schema';
import { CreateSpaceDto, UpdateSpaceDto } from './dto/space.dto';

@Injectable()
export class SpacesService {
    constructor(
        @InjectModel(Space.name) private spaceModel: Model<SpaceDocument>,
        @InjectModel(Booking.name) private bookingModel: Model<BookingDocument>,
    ) { }

    // Create a new space (brand owners only)
    async create(createSpaceDto: CreateSpaceDto, ownerId: string): Promise<Space> {
        try {
            const space = new this.spaceModel({
                ...createSpaceDto,
                ownerId: new Types.ObjectId(ownerId),
                isActive: true,
                createdAt: new Date(),
                updatedAt: new Date(),
            });

            return await space.save();
        } catch (error) {
            throw new BadRequestException('Failed to create space: ' + error.message);
        }
    }

    // Get all spaces with filtering and pagination
    async findAll(filters: {
        type?: string;
        city?: string;
        minCapacity?: number;
        maxCapacity?: number;
        minPrice?: number;
        maxPrice?: number;
        amenities?: string[];
        page?: number;
        limit?: number;
        sortBy?: string;
        sortOrder?: 'asc' | 'desc';
    } = {}): Promise<{ spaces: Space[]; total: number; page: number; totalPages: number }> {
        const {
            type,
            city,
            minCapacity,
            maxCapacity,
            minPrice,
            maxPrice,
            amenities,
            page = 1,
            limit = 10,
            sortBy = 'createdAt',
            sortOrder = 'desc'
        } = filters;

        // Build query
        const query: any = { isActive: true };

        if (type) query.type = type;
        if (city) query['address.city'] = new RegExp(city, 'i');
        if (minCapacity) query.capacity = { ...query.capacity, $gte: minCapacity };
        if (maxCapacity) query.capacity = { ...query.capacity, $lte: maxCapacity };
        if (amenities && amenities.length > 0) {
            query.amenities = { $in: amenities };
        }

        // Price filtering (checking base price of first pricing rule)
        if (minPrice || maxPrice) {
            const priceQuery: any = {};
            if (minPrice) priceQuery.$gte = minPrice;
            if (maxPrice) priceQuery.$lte = maxPrice;
            query['pricingRules.0.basePrice'] = priceQuery;
        }

        // Execute query with pagination
        const skip = (page - 1) * limit;
        const sortOptions: any = {};
        sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

        const [spaces, total] = await Promise.all([
            this.spaceModel
                .find(query)
                .populate('ownerId', 'firstName lastName email')
                .sort(sortOptions)
                .skip(skip)
                .limit(limit)
                .exec(),
            this.spaceModel.countDocuments(query),
        ]);

        return {
            spaces,
            total,
            page,
            totalPages: Math.ceil(total / limit),
        };
    }

    // Get spaces owned by a specific user (brand owners)
    async findByOwner(ownerId: string): Promise<Space[]> {
        return this.spaceModel
            .find({ ownerId: new Types.ObjectId(ownerId) })
            .sort({ createdAt: -1 })
            .exec();
    }

    // Get a single space by ID
    async findOne(id: string): Promise<Space> {
        if (!Types.ObjectId.isValid(id)) {
            throw new BadRequestException('Invalid space ID');
        }

        const space = await this.spaceModel
            .findById(id)
            .populate('ownerId', 'firstName lastName email phone')
            .exec();

        if (!space || !space.isActive) {
            throw new NotFoundException('Space not found');
        }

        return space;
    }

    // Update a space (owner only)
    async update(id: string, updateSpaceDto: UpdateSpaceDto, userId: string): Promise<Space> {
        if (!Types.ObjectId.isValid(id)) {
            throw new BadRequestException('Invalid space ID');
        }

        const space = await this.spaceModel.findById(id);

        if (!space) {
            throw new NotFoundException('Space not found');
        }

        // Check ownership
        if (space.ownerId.toString() !== userId) {
            throw new ForbiddenException('You can only update your own spaces');
        }

        const updatedSpace = await this.spaceModel
            .findByIdAndUpdate(
                id,
                { ...updateSpaceDto, updatedAt: new Date() },
                { new: true, runValidators: true }
            )
            .populate('ownerId', 'firstName lastName email')
            .exec();

        if (!updatedSpace) {
            throw new NotFoundException('Space not found after update');
        }

        return updatedSpace;
    }

    // Delete/deactivate a space (owner only)
    async remove(id: string, userId: string): Promise<{ message: string }> {
        if (!Types.ObjectId.isValid(id)) {
            throw new BadRequestException('Invalid space ID');
        }

        const space = await this.spaceModel.findById(id);

        if (!space) {
            throw new NotFoundException('Space not found');
        }

        // Check ownership
        if (space.ownerId.toString() !== userId) {
            throw new ForbiddenException('You can only delete your own spaces');
        }

        // Soft delete by setting isActive to false
        await this.spaceModel.findByIdAndUpdate(id, {
            isActive: false,
            updatedAt: new Date()
        });

        return { message: 'Space successfully deleted' };
    }

    // Toggle space availability
    async toggleAvailability(id: string, userId: string): Promise<Space> {
        if (!Types.ObjectId.isValid(id)) {
            throw new BadRequestException('Invalid space ID');
        }

        const space = await this.spaceModel.findById(id);

        if (!space) {
            throw new NotFoundException('Space not found');
        }

        // Check ownership
        if (space.ownerId.toString() !== userId) {
            throw new ForbiddenException('You can only modify your own spaces');
        }

        const updatedSpace = await this.spaceModel
            .findByIdAndUpdate(
                id,
                {
                    isActive: !space.isActive,
                    updatedAt: new Date()
                },
                { new: true }
            )
            .populate('ownerId', 'firstName lastName email')
            .exec();

        if (!updatedSpace) {
            throw new NotFoundException('Space not found after update');
        }

        return updatedSpace;
    }

    // Search spaces by text
    async searchSpaces(searchTerm: string, filters: any = {}): Promise<Space[]> {
        const query = {
            isActive: true,
            $or: [
                { name: new RegExp(searchTerm, 'i') },
                { description: new RegExp(searchTerm, 'i') },
                { 'address.city': new RegExp(searchTerm, 'i') },
                { 'address.state': new RegExp(searchTerm, 'i') },
                { tags: { $in: [new RegExp(searchTerm, 'i')] } },
                { amenities: { $in: [new RegExp(searchTerm, 'i')] } }
            ],
            ...filters
        };

        return this.spaceModel
            .find(query)
            .populate('ownerId', 'firstName lastName')
            .sort({ createdAt: -1 })
            .limit(20)
            .exec();
    }

    // Get availability for a specific space on a specific date
    async getAvailability(spaceId: string, date: Date) {
        // Validate space exists
        const space = await this.spaceModel.findById(spaceId).exec();
        if (!space) {
            throw new NotFoundException('Space not found');
        }

        // Get the day of the week (0 = Sunday, 1 = Monday, etc.)
        const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const dayName = dayNames[date.getDay()];

        // Get operating hours for this day
        const operatingHours = space.operatingHours?.[dayName];
        if (!operatingHours || !operatingHours.open || !operatingHours.close) {
            return {
                date: date.toISOString().split('T')[0],
                timeSlots: [],
                message: 'Space is closed on this day'
            };
        }

        // Parse operating hours
        const [openHour, openMinute] = operatingHours.open.split(':').map(Number);
        const [closeHour, closeMinute] = operatingHours.close.split(':').map(Number);

        // Generate time slots (1-hour intervals)
        const timeSlots: any[] = [];
        const startDate = new Date(date);
        startDate.setHours(openHour, openMinute, 0, 0);

        const endDate = new Date(date);
        endDate.setHours(closeHour, closeMinute, 0, 0);

        // Get existing bookings for this date
        const startOfDay = new Date(date);
        startOfDay.setHours(0, 0, 0, 0);

        const endOfDay = new Date(date);
        endOfDay.setHours(23, 59, 59, 999);

        const existingBookings = await this.bookingModel.find({
            spaceId: new Types.ObjectId(spaceId),
            status: { $in: ['confirmed', 'pending'] },
            $or: [
                {
                    startTime: { $gte: startOfDay, $lte: endOfDay }
                },
                {
                    endTime: { $gte: startOfDay, $lte: endOfDay }
                },
                {
                    startTime: { $lte: startOfDay },
                    endTime: { $gte: endOfDay }
                }
            ]
        }).exec();

        // Generate hourly time slots
        const currentSlot = new Date(startDate);
        while (currentSlot < endDate) {
            const slotEnd = new Date(currentSlot);
            slotEnd.setHours(slotEnd.getHours() + 1);

            // Check if this slot conflicts with any booking
            const hasConflict = existingBookings.some(booking => {
                const bookingStart = new Date(booking.startTime);
                const bookingEnd = new Date(booking.endTime);

                return (currentSlot < bookingEnd && slotEnd > bookingStart);
            });

            // Calculate current occupancy for this slot
            const currentBookings = existingBookings.filter(booking => {
                const bookingStart = new Date(booking.startTime);
                const bookingEnd = new Date(booking.endTime);

                return (currentSlot < bookingEnd && slotEnd > bookingStart);
            }).length;

            // Calculate price for this slot based on pricing rules
            const currentHour = currentSlot.getHours();
            let price = 0;

            for (const rule of space.pricingRules) {
                if (rule.type === 'hourly') {
                    price = rule.price;

                    // Apply peak/off-peak pricing if configured
                    if (rule.peakHours && rule.peakMultiplier) {
                        const isPeakHour = rule.peakHours.some(peakHour => {
                            const [peakStart] = peakHour.split('-')[0].split(':').map(Number);
                            const [, peakEnd] = peakHour.split('-')[1]?.split(':').map(Number) || [peakStart + 1, 0];
                            return currentHour >= peakStart && currentHour < peakEnd;
                        });

                        if (isPeakHour) {
                            price *= rule.peakMultiplier;
                        } else if (rule.offPeakMultiplier) {
                            price *= rule.offPeakMultiplier;
                        }
                    }
                    break;
                }
            }

            const timeSlot = {
                time: `${currentSlot.toTimeString().slice(0, 5)} - ${slotEnd.toTimeString().slice(0, 5)}`,
                available: currentBookings < space.capacity,
                price: Math.round(price),
                bookings: currentBookings,
                capacity: space.capacity
            };

            timeSlots.push(timeSlot);
            currentSlot.setHours(currentSlot.getHours() + 1);
        }

        return {
            date: date.toISOString().split('T')[0],
            timeSlots,
            operatingHours: `${operatingHours.open} - ${operatingHours.close}`,
            capacity: space.capacity
        };
    }
}
