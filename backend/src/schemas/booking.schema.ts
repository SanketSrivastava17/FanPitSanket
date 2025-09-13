import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type BookingDocument = Booking & Document;

export enum BookingStatus {
    PENDING = 'pending',
    CONFIRMED = 'confirmed',
    CHECKED_IN = 'checked_in',
    CHECKED_OUT = 'checked_out',
    NO_SHOW = 'no_show',
    CANCELLED = 'cancelled',
    REFUNDED = 'refunded',
}

export enum PaymentStatus {
    PENDING = 'pending',
    PAID = 'paid',
    FAILED = 'failed',
    REFUNDED = 'refunded',
    PARTIALLY_REFUNDED = 'partially_refunded',
}

// Payment details sub-schema
@Schema({ _id: false })
export class PaymentDetails {
    @Prop({ required: true })
    razorpayOrderId: string;

    @Prop()
    razorpayPaymentId?: string;

    @Prop()
    razorpaySignature?: string;

    @Prop({ required: true })
    amount: number;

    @Prop({ default: 'INR' })
    currency: string;

    @Prop({ type: String, enum: PaymentStatus, default: PaymentStatus.PENDING })
    status: PaymentStatus;

    @Prop()
    paidAt?: Date;

    @Prop()
    refundedAt?: Date;

    @Prop()
    refundAmount?: number;

    @Prop()
    failureReason?: string;
}

export const PaymentDetailsSchema = SchemaFactory.createForClass(PaymentDetails);

// Pricing breakdown sub-schema
@Schema({ _id: false })
export class PricingBreakdown {
    @Prop({ required: true })
    basePrice: number;

    @Prop({ default: 0 })
    peakHourSurcharge: number;

    @Prop({ default: 0 })
    discount: number;

    @Prop()
    promoCode?: string;

    @Prop({ default: 0 })
    taxes: number;

    @Prop({ required: true })
    totalAmount: number;
}

export const PricingBreakdownSchema = SchemaFactory.createForClass(PricingBreakdown);

@Schema({ timestamps: true })
export class Booking {
    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    userId: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'Space', required: true })
    spaceId: Types.ObjectId;

    @Prop({ required: true })
    startTime: Date;

    @Prop({ required: true })
    endTime: Date;

    @Prop({ required: true, min: 1 })
    numberOfGuests: number;

    @Prop({ type: String, enum: BookingStatus, default: BookingStatus.PENDING })
    status: BookingStatus;

    @Prop({ type: PaymentDetailsSchema })
    payment: PaymentDetails;

    @Prop({ type: PricingBreakdownSchema })
    pricing: PricingBreakdown;

    // Check-in/out details
    @Prop()
    checkInTime?: Date;

    @Prop()
    checkOutTime?: Date;

    @Prop({ type: Types.ObjectId, ref: 'User' })
    checkedInBy?: Types.ObjectId; // Staff member who checked in

    @Prop({ type: Types.ObjectId, ref: 'User' })
    checkedOutBy?: Types.ObjectId; // Staff member who checked out

    // Booking confirmation
    @Prop({ unique: true, sparse: true })
    bookingCode?: string; // Unique code for check-in

    @Prop()
    specialRequests?: string;

    @Prop()
    notes?: string; // Staff notes

    @Prop()
    cancelledAt?: Date;

    @Prop()
    cancellationReason?: string;

    @Prop({ type: Types.ObjectId, ref: 'User' })
    cancelledBy?: Types.ObjectId;

    // Timestamps
    createdAt?: Date;
    updatedAt?: Date;
}

export const BookingSchema = SchemaFactory.createForClass(Booking);

// Add index for efficient queries
BookingSchema.index({ userId: 1, createdAt: -1 });
BookingSchema.index({ spaceId: 1, startTime: 1, endTime: 1 });
BookingSchema.index({ startTime: 1, endTime: 1 });
BookingSchema.index({ bookingCode: 1 });
