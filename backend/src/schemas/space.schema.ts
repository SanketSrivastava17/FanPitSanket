import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type SpaceDocument = Space & Document;

export enum SpaceType {
    CO_WORKING = 'co_working',
    EVENT_SPACE = 'event_space',
    MEETING_ROOM = 'meeting_room',
    THIRD_SPACE = 'third_space',
}

export enum PricingType {
    FREE = 'free',
    HOURLY = 'hourly',
    DAILY = 'daily',
    MONTHLY_PASS = 'monthly_pass',
}

// Address sub-schema
@Schema({ _id: false })
export class Address {
    @Prop({ required: true })
    street: string;

    @Prop({ required: true })
    city: string;

    @Prop({ required: true })
    state: string;

    @Prop({ required: true })
    country: string;

    @Prop({ required: true })
    zipCode: string;

    @Prop()
    latitude?: number;

    @Prop()
    longitude?: number;
}

export const AddressSchema = SchemaFactory.createForClass(Address);

// Pricing Rules sub-schema
@Schema({ _id: false })
export class PricingRule {
    @Prop({ type: String, enum: PricingType, required: true })
    type: PricingType;

    @Prop({ required: true })
    price: number;

    @Prop()
    peakMultiplier?: number; // Multiplier for peak hours

    @Prop()
    offPeakMultiplier?: number; // Multiplier for off-peak hours

    @Prop([String])
    peakHours?: string[]; // e.g., ['09:00-12:00', '14:00-18:00']

    @Prop()
    minimumBookingHours?: number;

    @Prop()
    maximumBookingHours?: number;
}

export const PricingRuleSchema = SchemaFactory.createForClass(PricingRule);

@Schema({ timestamps: true })
export class Space {
    @Prop({ required: true })
    name: string;

    @Prop({ required: true })
    description: string;

    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    ownerId: Types.ObjectId;

    @Prop({ type: String, enum: SpaceType, required: true })
    type: SpaceType;

    @Prop({ type: AddressSchema, required: true })
    address: Address;

    @Prop({ required: true, min: 1 })
    capacity: number;

    @Prop([String])
    amenities: string[]; // e.g., ['WiFi', 'Coffee', 'Projector', 'Whiteboard']

    @Prop([String])
    images: string[]; // URLs to uploaded images

    @Prop({ type: [PricingRuleSchema] })
    pricingRules: PricingRule[];

    @Prop({ default: true })
    isActive: boolean;

    @Prop({ default: true })
    isAvailable: boolean;

    // Operating hours
    @Prop({
        type: {
            monday: { open: String, close: String },
            tuesday: { open: String, close: String },
            wednesday: { open: String, close: String },
            thursday: { open: String, close: String },
            friday: { open: String, close: String },
            saturday: { open: String, close: String },
            sunday: { open: String, close: String },
        }
    })
    operatingHours?: {
        monday: { open: string; close: string };
        tuesday: { open: string; close: string };
        wednesday: { open: string; close: string };
        thursday: { open: string; close: string };
        friday: { open: string; close: string };
        saturday: { open: string; close: string };
        sunday: { open: string; close: string };
    };

    // For search and filtering
    @Prop([String])
    tags?: string[];

    @Prop()
    averageRating?: number;

    @Prop({ default: 0 })
    totalBookings: number;

    // Timestamps
    createdAt?: Date;
    updatedAt?: Date;
}

export const SpaceSchema = SchemaFactory.createForClass(Space);
