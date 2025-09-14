import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PromoCode, PromoCodeDocument, PromoCodeType, PromoCodeStatus } from '../schemas/promocode.schema';
import { User, UserDocument } from '../schemas/user.schema';
import { Space, SpaceDocument } from '../schemas/space.schema';

export interface PromoCodeValidationResult {
    isValid: boolean;
    discount: number;
    discountType: PromoCodeType;
    message?: string;
    promoCode?: PromoCode;
}

export interface ApplyPromoCodeDto {
    code: string;
    userId: string;
    spaceId: string;
    bookingAmount: number;
    bookingDate: Date;
    bookingHours: number;
}

@Injectable()
export class PromoCodeService {
    constructor(
        @InjectModel(PromoCode.name) private promoCodeModel: Model<PromoCodeDocument>,
        @InjectModel(User.name) private userModel: Model<UserDocument>,
        @InjectModel(Space.name) private spaceModel: Model<SpaceDocument>,
    ) { }

    /**
     * Validate and apply promo code
     */
    async validateAndApplyPromoCode(dto: ApplyPromoCodeDto): Promise<PromoCodeValidationResult> {
        // Find the promo code
        const promoCode = await this.promoCodeModel.findOne({
            code: dto.code.toUpperCase(),
            status: PromoCodeStatus.ACTIVE,
        });

        if (!promoCode) {
            return {
                isValid: false,
                discount: 0,
                discountType: PromoCodeType.PERCENTAGE,
                message: 'Invalid or inactive promo code',
            };
        }

        // Check if promo code is expired
        const now = new Date();
        if (now < promoCode.validFrom || now > promoCode.validUntil) {
            return {
                isValid: false,
                discount: 0,
                discountType: promoCode.type,
                message: 'Promo code has expired',
            };
        }

        // Check maximum uses
        if (promoCode.maxUses && promoCode.currentUses >= promoCode.maxUses) {
            return {
                isValid: false,
                discount: 0,
                discountType: promoCode.type,
                message: 'Promo code usage limit exceeded',
            };
        }

        // Check minimum booking amount
        if (promoCode.minBookingAmount && dto.bookingAmount < promoCode.minBookingAmount) {
            return {
                isValid: false,
                discount: 0,
                discountType: promoCode.type,
                message: `Minimum booking amount of ₹${promoCode.minBookingAmount / 100} required`,
            };
        }

        // Get user and space details for additional validations
        const [user, space] = await Promise.all([
            this.userModel.findById(dto.userId),
            this.spaceModel.findById(dto.spaceId),
        ]);

        if (!user || !space) {
            return {
                isValid: false,
                discount: 0,
                discountType: promoCode.type,
                message: 'Invalid user or space',
            };
        }

        // Check if applicable to space
        if (promoCode.applicableSpaces && promoCode.applicableSpaces.length > 0) {
            if (!promoCode.applicableSpaces.some(spaceId => spaceId.toString() === dto.spaceId)) {
                return {
                    isValid: false,
                    discount: 0,
                    discountType: promoCode.type,
                    message: 'Promo code not applicable to this space',
                };
            }
        }

        // Check if applicable to space type
        if (promoCode.applicableSpaceTypes && promoCode.applicableSpaceTypes.length > 0) {
            if (!promoCode.applicableSpaceTypes.includes(space.type)) {
                return {
                    isValid: false,
                    discount: 0,
                    discountType: promoCode.type,
                    message: 'Promo code not applicable to this space type',
                };
            }
        }

        // Check if applicable to user role
        if (promoCode.applicableUserRoles && promoCode.applicableUserRoles.length > 0) {
            if (!promoCode.applicableUserRoles.includes(user.role)) {
                return {
                    isValid: false,
                    discount: 0,
                    discountType: promoCode.type,
                    message: 'Promo code not applicable to your user type',
                };
            }
        }

        // Check day of week restriction
        if (promoCode.applicableDays && promoCode.applicableDays.length > 0) {
            const bookingDay = dto.bookingDate.getDay();
            if (!promoCode.applicableDays.includes(bookingDay)) {
                return {
                    isValid: false,
                    discount: 0,
                    discountType: promoCode.type,
                    message: 'Promo code not applicable on this day',
                };
            }
        }

        // Check time range restriction
        if (promoCode.applicableTimeRange) {
            const bookingHour = dto.bookingDate.getHours();
            const { startHour, endHour } = promoCode.applicableTimeRange;

            if (bookingHour < startHour || bookingHour >= endHour) {
                return {
                    isValid: false,
                    discount: 0,
                    discountType: promoCode.type,
                    message: `Promo code only applicable between ${startHour}:00 and ${endHour}:00`,
                };
            }
        }

        // Check per-user usage limit
        if (promoCode.maxUsesPerUser) {
            const userUsageCount = await this.getUserPromoCodeUsageCount(dto.userId, (promoCode._id as any).toString());
            if (userUsageCount >= promoCode.maxUsesPerUser) {
                return {
                    isValid: false,
                    discount: 0,
                    discountType: promoCode.type,
                    message: 'You have reached the usage limit for this promo code',
                };
            }
        }

        // Check first-time user restriction
        if (promoCode.firstTimeUserOnly) {
            const isFirstTimeUser = await this.isFirstTimeUser(dto.userId);
            if (!isFirstTimeUser) {
                return {
                    isValid: false,
                    discount: 0,
                    discountType: promoCode.type,
                    message: 'This promo code is only for first-time users',
                };
            }
        }

        // Calculate discount
        let discount = 0;
        switch (promoCode.type) {
            case PromoCodeType.PERCENTAGE:
                discount = Math.round((dto.bookingAmount * promoCode.value) / 100);
                // Apply maximum discount limit if set
                if (promoCode.maxDiscountAmount && discount > promoCode.maxDiscountAmount) {
                    discount = promoCode.maxDiscountAmount;
                }
                break;

            case PromoCodeType.FIXED_AMOUNT:
                discount = Math.min(promoCode.value, dto.bookingAmount);
                break;

            case PromoCodeType.FREE_HOURS:
                // Calculate discount based on free hours
                const hourlyRate = dto.bookingAmount / dto.bookingHours;
                discount = Math.min(promoCode.value * hourlyRate, dto.bookingAmount);
                break;
        }

        return {
            isValid: true,
            discount: Math.round(discount),
            discountType: promoCode.type,
            message: 'Promo code applied successfully',
            promoCode,
        };
    }

    /**
     * Mark promo code as used
     */
    async markPromoCodeAsUsed(code: string): Promise<void> {
        await this.promoCodeModel.findOneAndUpdate(
            { code: code.toUpperCase() },
            { $inc: { currentUses: 1 } }
        );
    }

    /**
     * Get user's promo code usage count for a specific promo code
     */
    private async getUserPromoCodeUsageCount(userId: string, promoCodeId: string): Promise<number> {
        // This would need to be implemented with a BookingPromoCodeUsage collection
        // For now, return 0 as placeholder
        // TODO: Implement proper usage tracking
        return 0;
    }

    /**
     * Check if user is a first-time user
     */
    private async isFirstTimeUser(userId: string): Promise<boolean> {
        // This would check if user has any completed bookings
        // For now, return true as placeholder
        // TODO: Implement proper first-time user check
        return true;
    }

    /**
     * Create a new promo code
     */
    async createPromoCode(createPromoCodeDto: any): Promise<PromoCode> {
        const promoCode = new this.promoCodeModel({
            ...createPromoCodeDto,
            code: createPromoCodeDto.code.toUpperCase(),
            currentUses: 0,
        });

        return promoCode.save();
    }

    /**
     * Get all promo codes (admin only)
     */
    async getAllPromoCodes(): Promise<PromoCode[]> {
        return this.promoCodeModel.find().sort({ createdAt: -1 });
    }

    /**
     * Get active promo codes
     */
    async getActivePromoCodes(): Promise<PromoCode[]> {
        const now = new Date();
        return this.promoCodeModel.find({
            status: PromoCodeStatus.ACTIVE,
            validFrom: { $lte: now },
            validUntil: { $gte: now },
        });
    }

    /**
     * Update promo code status
     */
    async updatePromoCodeStatus(id: string, status: PromoCodeStatus): Promise<PromoCode> {
        const promoCode = await this.promoCodeModel.findByIdAndUpdate(
            id,
            { status },
            { new: true }
        );
        if (!promoCode) {
            throw new NotFoundException('Promo code not found');
        }
        return promoCode;
    }
}
