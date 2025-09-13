import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export enum UserRole {
    CONSUMER = 'consumer',
    BRAND_OWNER = 'brand_owner',
    STAFF = 'staff',
}

@Schema({ timestamps: true })
export class User {
    _id: Types.ObjectId;

    @Prop({ required: true })
    firstName: string;

    @Prop({ required: true })
    lastName: string;

    @Prop({ required: true, unique: true })
    email: string;

    @Prop({ required: true })
    password: string;

    @Prop({ required: true })
    phone: string;

    @Prop({ type: String, enum: UserRole, default: UserRole.CONSUMER })
    role: UserRole;

    @Prop({ default: true })
    isActive: boolean;

    @Prop()
    profileImage?: string;

    // For password reset functionality
    @Prop()
    resetPasswordToken?: string;

    @Prop()
    resetPasswordExpires?: Date;

    // For email verification (optional future feature)
    @Prop({ default: false })
    isEmailVerified: boolean;

    @Prop()
    emailVerificationToken?: string;

    // Refresh token for JWT
    @Prop()
    refreshToken?: string;

    @Prop()
    lastLogin?: Date;

    // Timestamps are automatically added by mongoose
    createdAt?: Date;
    updatedAt?: Date;
}

export type UserDocument = User & Document;

export const UserSchema = SchemaFactory.createForClass(User);
