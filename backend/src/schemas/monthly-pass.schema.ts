import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type MonthlyPassDocument = MonthlyPass & Document;

export enum PassStatus {
    ACTIVE = 'active',
    EXPIRED = 'expired',
    CANCELLED = 'cancelled',
    SUSPENDED = 'suspended'
}

@Schema({ timestamps: true })
export class MonthlyPass {
    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    userId: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'Space', required: true })
    spaceId: Types.ObjectId;

    @Prop({ required: true })
    passName: string; // e.g., "Premium Monthly Pass", "Basic Monthly Pass"

    @Prop({ required: true })
    price: number; // Monthly subscription price

    @Prop({ required: true })
    startDate: Date;

    @Prop({ required: true })
    endDate: Date;

    @Prop({ type: String, enum: PassStatus, default: PassStatus.ACTIVE })
    status: PassStatus;

    // Pass features and limits
    @Prop({ default: 0 }) // 0 = unlimited
    maxHoursPerDay: number;

    @Prop({ default: 0 }) // 0 = unlimited
    maxHoursPerWeek: number;

    @Prop({ default: 0 }) // 0 = unlimited
    maxHoursPerMonth: number;

    @Prop({ default: 0 }) // 0 = unlimited
    maxBookingsPerDay: number;

    @Prop({ default: 0 }) // 0 = unlimited
    maxBookingsPerWeek: number;

    @Prop({ default: 0 }) // 0 = unlimited
    maxBookingsPerMonth: number;

    @Prop([String]) // Allowed booking hours, e.g., ['09:00-18:00']
    allowedHours: string[];

    @Prop([String]) // Allowed days of week, e.g., ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']
    allowedDays: string[];

    @Prop({ default: false })
    includesWeekends: boolean;

    @Prop({ default: false })
    includesHolidays: boolean;

    @Prop({ default: 0 }) // Hours that can be carried over to next month
    rolloverHours: number;

    @Prop({ default: false })
    canCancelBookings: boolean;

    @Prop({ default: 24 }) // Hours before booking when cancellation is allowed
    cancellationWindow: number;

    // Discounts and benefits
    @Prop({ default: 0 }) // Percentage discount on additional hours beyond pass limits
    additionalHourDiscount: number;

    @Prop({ default: false })
    priorityBooking: boolean; // Can book before non-pass holders

    @Prop({ default: 0 }) // Days in advance pass holders can book
    advanceBookingDays: number;

    @Prop([String]) // Additional amenities included in pass
    includedAmenities: string[];

    // Usage tracking (updated when bookings are made)
    @Prop({ default: 0 })
    usedHoursThisMonth: number;

    @Prop({ default: 0 })
    usedBookingsThisMonth: number;

    @Prop({ default: 0 })
    totalUsedHours: number;

    @Prop({ default: 0 })
    totalBookings: number;

    // Payment details
    @Prop()
    razorpaySubscriptionId?: string;

    @Prop()
    lastPaymentDate?: Date;

    @Prop()
    nextPaymentDate?: Date;

    @Prop({ default: false })
    autoRenewal: boolean;

    // Special events and overrides
    @Prop([{
        eventName: String,
        eventDate: Date,
        priceOverride: Number,
        passDiscountPercentage: Number,
        description: String
    }])
    specialEvents: Array<{
        eventName: string;
        eventDate: Date;
        priceOverride: number;
        passDiscountPercentage: number;
        description: string;
    }>;

    @Prop()
    notes?: string; // Admin notes

    @Prop({ default: Date.now })
    createdAt: Date;

    @Prop({ default: Date.now })
    updatedAt: Date;
}

export const MonthlyPassSchema = SchemaFactory.createForClass(MonthlyPass);
