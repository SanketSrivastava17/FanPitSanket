import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MonthlyPass, MonthlyPassDocument, PassStatus } from '../schemas/monthly-pass.schema';
import { Space, SpaceDocument } from '../schemas/space.schema';
import { Booking, BookingDocument } from '../schemas/booking.schema';

@Injectable()
export class MonthlyPassService {
    constructor(
        @InjectModel(MonthlyPass.name) private monthlyPassModel: Model<MonthlyPassDocument>,
        @InjectModel(Space.name) private spaceModel: Model<SpaceDocument>,
        @InjectModel(Booking.name) private bookingModel: Model<BookingDocument>,
    ) { }

    // Create a new monthly pass
    async createMonthlyPass(createPassDto: {
        userId: string;
        spaceId: string;
        passName: string;
        price: number;
        startDate: Date;
        endDate: Date;
        maxHoursPerDay?: number;
        maxHoursPerWeek?: number;
        maxHoursPerMonth?: number;
        maxBookingsPerDay?: number;
        maxBookingsPerWeek?: number;
        maxBookingsPerMonth?: number;
        allowedHours?: string[];
        allowedDays?: string[];
        includesWeekends?: boolean;
        includesHolidays?: boolean;
        rolloverHours?: number;
        canCancelBookings?: boolean;
        cancellationWindow?: number;
        additionalHourDiscount?: number;
        priorityBooking?: boolean;
        advanceBookingDays?: number;
        includedAmenities?: string[];
        autoRenewal?: boolean;
    }): Promise<MonthlyPass> {
        // Validate space exists
        const space = await this.spaceModel.findById(createPassDto.spaceId).exec();
        if (!space) {
            throw new NotFoundException('Space not found');
        }

        // Check if user already has an active pass for this space
        const existingPass = await this.monthlyPassModel.findOne({
            userId: new Types.ObjectId(createPassDto.userId),
            spaceId: new Types.ObjectId(createPassDto.spaceId),
            status: PassStatus.ACTIVE,
            endDate: { $gte: new Date() }
        }).exec();

        if (existingPass) {
            throw new BadRequestException('User already has an active monthly pass for this space');
        }

        const monthlyPass = new this.monthlyPassModel({
            ...createPassDto,
            userId: new Types.ObjectId(createPassDto.userId),
            spaceId: new Types.ObjectId(createPassDto.spaceId),
            status: PassStatus.ACTIVE,
        });

        return await monthlyPass.save();
    }

    // Get user's monthly passes
    async getUserPasses(userId: string, status?: PassStatus): Promise<MonthlyPass[]> {
        const filter: any = { userId: new Types.ObjectId(userId) };
        if (status) {
            filter.status = status;
        }

        return this.monthlyPassModel
            .find(filter)
            .populate('spaceId', 'name description images address')
            .sort({ createdAt: -1 })
            .exec();
    }

    // Get space's monthly passes (for space owners)
    async getSpacePasses(spaceId: string, ownerId: string): Promise<MonthlyPass[]> {
        // Verify space ownership
        const space = await this.spaceModel.findById(spaceId).exec();
        if (!space || space.ownerId.toString() !== ownerId) {
            throw new ForbiddenException('Access denied');
        }

        return this.monthlyPassModel
            .find({ spaceId: new Types.ObjectId(spaceId) })
            .populate('userId', 'firstName lastName email')
            .sort({ createdAt: -1 })
            .exec();
    }

    // Check if user has valid pass for a booking
    async validatePassForBooking(
        userId: string,
        spaceId: string,
        startTime: Date,
        endTime: Date
    ): Promise<{
        hasValidPass: boolean;
        pass?: MonthlyPass;
        canBook: boolean;
        restrictions: string[];
        discountPercentage: number;
    }> {
        const pass = await this.monthlyPassModel.findOne({
            userId: new Types.ObjectId(userId),
            spaceId: new Types.ObjectId(spaceId),
            status: PassStatus.ACTIVE,
            startDate: { $lte: startTime },
            endDate: { $gte: endTime }
        }).exec();

        if (!pass) {
            return {
                hasValidPass: false,
                canBook: true,
                restrictions: [],
                discountPercentage: 0
            };
        }

        const restrictions: string[] = [];
        let canBook = true;

        // Check day restrictions
        const bookingDay = startTime.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
        if (pass.allowedDays.length > 0 && !pass.allowedDays.includes(bookingDay)) {
            canBook = false;
            restrictions.push(`Booking not allowed on ${bookingDay}`);
        }

        // Check time restrictions
        if (pass.allowedHours.length > 0) {
            const bookingHour = startTime.getHours();
            const isTimeAllowed = pass.allowedHours.some(timeRange => {
                const [start, end] = timeRange.split('-');
                const [startHour] = start.split(':').map(Number);
                const [endHour] = end.split(':').map(Number);
                return bookingHour >= startHour && bookingHour < endHour;
            });

            if (!isTimeAllowed) {
                canBook = false;
                restrictions.push('Booking time not covered by pass');
            }
        }

        // Check weekend restrictions
        const isWeekend = [0, 6].includes(startTime.getDay()); // Sunday = 0, Saturday = 6
        if (isWeekend && !pass.includesWeekends) {
            canBook = false;
            restrictions.push('Pass does not include weekends');
        }

        // Check usage limits
        const currentMonth = new Date(startTime.getFullYear(), startTime.getMonth(), 1);
        const nextMonth = new Date(startTime.getFullYear(), startTime.getMonth() + 1, 1);

        // Get bookings for this month
        const monthlyBookings = await this.bookingModel.find({
            userId: new Types.ObjectId(userId),
            spaceId: new Types.ObjectId(spaceId),
            startTime: { $gte: currentMonth, $lt: nextMonth },
            status: { $in: ['confirmed', 'pending'] }
        }).exec();

        const bookingDuration = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60); // hours
        const usedHoursThisMonth = monthlyBookings.reduce((total, booking) => {
            const duration = (booking.endTime.getTime() - booking.startTime.getTime()) / (1000 * 60 * 60);
            return total + duration;
        }, 0);

        // Check monthly hour limits
        if (pass.maxHoursPerMonth > 0 && (usedHoursThisMonth + bookingDuration) > pass.maxHoursPerMonth) {
            canBook = false;
            restrictions.push(`Monthly hour limit exceeded (${pass.maxHoursPerMonth}h)`);
        }

        // Check monthly booking limits
        if (pass.maxBookingsPerMonth > 0 && monthlyBookings.length >= pass.maxBookingsPerMonth) {
            canBook = false;
            restrictions.push(`Monthly booking limit exceeded (${pass.maxBookingsPerMonth})`);
        }

        // Check daily limits for the booking date
        const bookingDate = new Date(startTime.getFullYear(), startTime.getMonth(), startTime.getDate());
        const nextDay = new Date(bookingDate.getTime() + 24 * 60 * 60 * 1000);

        const dailyBookings = monthlyBookings.filter(booking =>
            booking.startTime >= bookingDate && booking.startTime < nextDay
        );

        const usedHoursToday = dailyBookings.reduce((total, booking) => {
            const duration = (booking.endTime.getTime() - booking.startTime.getTime()) / (1000 * 60 * 60);
            return total + duration;
        }, 0);

        if (pass.maxHoursPerDay > 0 && (usedHoursToday + bookingDuration) > pass.maxHoursPerDay) {
            canBook = false;
            restrictions.push(`Daily hour limit exceeded (${pass.maxHoursPerDay}h)`);
        }

        if (pass.maxBookingsPerDay > 0 && dailyBookings.length >= pass.maxBookingsPerDay) {
            canBook = false;
            restrictions.push(`Daily booking limit exceeded (${pass.maxBookingsPerDay})`);
        }

        return {
            hasValidPass: true,
            pass,
            canBook,
            restrictions,
            discountPercentage: canBook ? 100 : pass.additionalHourDiscount // 100% discount for included hours
        };
    }

    // Update pass usage after booking
    async updatePassUsage(passId: string, bookingHours: number): Promise<void> {
        await this.monthlyPassModel.findByIdAndUpdate(
            passId,
            {
                $inc: {
                    usedHoursThisMonth: bookingHours,
                    usedBookingsThisMonth: 1,
                    totalUsedHours: bookingHours,
                    totalBookings: 1
                }
            }
        ).exec();
    }

    // Cancel monthly pass
    async cancelPass(passId: string, userId: string): Promise<MonthlyPass> {
        const pass = await this.monthlyPassModel.findById(passId).exec();
        if (!pass) {
            throw new NotFoundException('Monthly pass not found');
        }

        if (pass.userId.toString() !== userId) {
            throw new ForbiddenException('Access denied');
        }

        pass.status = PassStatus.CANCELLED;
        pass.updatedAt = new Date();

        return await pass.save();
    }

    // Renew monthly pass
    async renewPass(passId: string, userId: string): Promise<MonthlyPass> {
        const pass = await this.monthlyPassModel.findById(passId).exec();
        if (!pass) {
            throw new NotFoundException('Monthly pass not found');
        }

        if (pass.userId.toString() !== userId) {
            throw new ForbiddenException('Access denied');
        }

        // Create new pass with same settings but new dates
        const newStartDate = new Date();
        const newEndDate = new Date();
        newEndDate.setMonth(newEndDate.getMonth() + 1);

        const renewedPass = new this.monthlyPassModel({
            ...pass.toObject(),
            _id: undefined,
            startDate: newStartDate,
            endDate: newEndDate,
            status: PassStatus.ACTIVE,
            usedHoursThisMonth: 0,
            usedBookingsThisMonth: 0,
            createdAt: new Date(),
            updatedAt: new Date()
        });

        // Mark old pass as expired
        pass.status = PassStatus.EXPIRED;
        await pass.save();

        return await renewedPass.save();
    }

    // Get pass statistics
    async getPassStatistics(passId: string, userId: string): Promise<{
        pass: MonthlyPass;
        usageStats: {
            hoursUsedThisMonth: number;
            bookingsThisMonth: number;
            hoursRemainingThisMonth: number;
            bookingsRemainingThisMonth: number;
            utilizationPercentage: number;
        };
        recentBookings: any[];
    }> {
        const pass = await this.monthlyPassModel.findById(passId).exec();
        if (!pass) {
            throw new NotFoundException('Monthly pass not found');
        }

        if (pass.userId.toString() !== userId) {
            throw new ForbiddenException('Access denied');
        }

        // Calculate remaining hours and bookings
        const hoursRemainingThisMonth = pass.maxHoursPerMonth > 0
            ? Math.max(0, pass.maxHoursPerMonth - pass.usedHoursThisMonth)
            : Infinity;

        const bookingsRemainingThisMonth = pass.maxBookingsPerMonth > 0
            ? Math.max(0, pass.maxBookingsPerMonth - pass.usedBookingsThisMonth)
            : Infinity;

        const utilizationPercentage = pass.maxHoursPerMonth > 0
            ? (pass.usedHoursThisMonth / pass.maxHoursPerMonth) * 100
            : 0;

        // Get recent bookings
        const currentMonth = new Date();
        currentMonth.setDate(1);
        currentMonth.setHours(0, 0, 0, 0);

        const recentBookings = await this.bookingModel
            .find({
                userId: pass.userId,
                spaceId: pass.spaceId,
                startTime: { $gte: currentMonth },
                status: { $in: ['confirmed', 'pending', 'completed'] }
            })
            .populate('spaceId', 'name')
            .sort({ startTime: -1 })
            .limit(10)
            .exec();

        return {
            pass,
            usageStats: {
                hoursUsedThisMonth: pass.usedHoursThisMonth,
                bookingsThisMonth: pass.usedBookingsThisMonth,
                hoursRemainingThisMonth: hoursRemainingThisMonth === Infinity ? -1 : hoursRemainingThisMonth,
                bookingsRemainingThisMonth: bookingsRemainingThisMonth === Infinity ? -1 : bookingsRemainingThisMonth,
                utilizationPercentage: Math.round(utilizationPercentage)
            },
            recentBookings
        };
    }

    // Reset monthly usage (to be called monthly via cron job)
    async resetMonthlyUsage(): Promise<void> {
        await this.monthlyPassModel.updateMany(
            { status: PassStatus.ACTIVE },
            {
                $set: {
                    usedHoursThisMonth: 0,
                    usedBookingsThisMonth: 0
                }
            }
        ).exec();
    }

    // Check and expire passes (to be called daily via cron job)
    async expireOldPasses(): Promise<void> {
        const now = new Date();
        await this.monthlyPassModel.updateMany(
            {
                status: PassStatus.ACTIVE,
                endDate: { $lt: now }
            },
            {
                $set: { status: PassStatus.EXPIRED }
            }
        ).exec();
    }
}
