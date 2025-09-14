import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PromoCodeDocument = PromoCode & Document;

export enum PromoCodeType {
    PERCENTAGE = 'percentage',
    FIXED_AMOUNT = 'fixed_amount',
    FREE_HOURS = 'free_hours',
}

export enum PromoCodeStatus {
    ACTIVE = 'active',
    INACTIVE = 'inactive',
    EXPIRED = 'expired',
}

@Schema({ timestamps: true })
export class PromoCode {
    @Prop({ required: true, unique: true })
    code: string;

    @Prop({ required: true })
    name: string;

    @Prop()
    description?: string;

    @Prop({ type: String, enum: PromoCodeType, required: true })
    type: PromoCodeType;

    @Prop({ required: true })
    value: number; // Percentage (1-100), fixed amount in paise, or free hours

    @Prop({ type: String, enum: PromoCodeStatus, default: PromoCodeStatus.ACTIVE })
    status: PromoCodeStatus;

    // Usage limits
    @Prop()
    maxUses?: number; // Total maximum uses across all users

    @Prop({ default: 0 })
    currentUses: number; // Current number of uses

    @Prop()
    maxUsesPerUser?: number; // Maximum uses per individual user

    // Validity period
    @Prop({ required: true })
    validFrom: Date;

    @Prop({ required: true })
    validUntil: Date;

    // Conditions
    @Prop()
    minBookingAmount?: number; // Minimum booking amount in paise

    @Prop()
    maxDiscountAmount?: number; // Maximum discount amount in paise (for percentage type)

    // Applicable spaces (empty array means all spaces)
    @Prop([{ type: Types.ObjectId, ref: 'Space' }])
    applicableSpaces?: Types.ObjectId[];

    // Applicable space types
    @Prop([String])
    applicableSpaceTypes?: string[];

    // Applicable user roles
    @Prop([String])
    applicableUserRoles?: string[];

    // Days of week (0-6, Sunday-Saturday)
    @Prop([Number])
    applicableDays?: number[];

    // Hour ranges (24-hour format)
    @Prop()
    applicableTimeRange?: {
        startHour: number; // 0-23
        endHour: number; // 0-23
    };

    // Created by
    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    createdBy: Types.ObjectId;

    // First-time user only
    @Prop({ default: false })
    firstTimeUserOnly: boolean;

    // Stackable with other offers
    @Prop({ default: false })
    stackable: boolean;

    // Timestamps
    createdAt?: Date;
    updatedAt?: Date;
}

export const PromoCodeSchema = SchemaFactory.createForClass(PromoCode);
