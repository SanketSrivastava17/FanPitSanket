import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Space, SpaceDocument } from '../schemas/space.schema';
import { MonthlyPass, MonthlyPassDocument } from '../schemas/monthly-pass.schema';
import { MonthlyPassService } from '../monthly-pass/monthly-pass.service';

export interface PricingCalculation {
    basePrice: number;
    discountAmount: number;
    finalPrice: number;
    discountPercentage: number;
    priceBreakdown: {
        hourlyRate: number;
        hours: number;
        peakHourMultiplier?: number;
        passDiscount?: number;
        specialEventSurcharge?: number;
    };
    appliedDiscounts: string[];
    hasValidMonthlyPass: boolean;
    monthlyPassDetails?: {
        passName: string;
        remainingHours: number;
        remainingBookings: number;
    };
}

@Injectable()
export class PricingService {
    constructor(
        @InjectModel(Space.name) private spaceModel: Model<SpaceDocument>,
        @InjectModel(MonthlyPass.name) private monthlyPassModel: Model<MonthlyPassDocument>,
        private monthlyPassService: MonthlyPassService,
    ) { }

    async calculateBookingPrice(
        spaceId: string,
        userId: string | null,
        startTime: Date,
        endTime: Date,
        promoCode?: string
    ): Promise<PricingCalculation> {
        // Get space details
        const space = await this.spaceModel.findById(spaceId).exec();
        if (!space) {
            throw new Error('Space not found');
        }

        // Calculate booking duration in hours
        const durationMs = endTime.getTime() - startTime.getTime();
        const hours = durationMs / (1000 * 60 * 60);

        // Find applicable pricing rule
        const hourlyRule = space.pricingRules.find(rule => rule.type === 'hourly');
        if (!hourlyRule) {
            throw new Error('No hourly pricing rule found for this space');
        }

        let baseHourlyRate = hourlyRule.price;
        let peakHourMultiplier = 1;
        const appliedDiscounts: string[] = [];

        // Apply peak/off-peak pricing
        if (hourlyRule.peakHours && hourlyRule.peakHours.length > 0) {
            const bookingHour = startTime.getHours();
            const isPeakTime = hourlyRule.peakHours.some(peakRange => {
                const [startPeak, endPeak] = peakRange.split('-');
                const [startHour] = startPeak.split(':').map(Number);
                const [endHour] = endPeak.split(':').map(Number);
                return bookingHour >= startHour && bookingHour < endHour;
            });

            if (isPeakTime && hourlyRule.peakMultiplier) {
                peakHourMultiplier = hourlyRule.peakMultiplier;
                appliedDiscounts.push(`Peak hours (${peakHourMultiplier}x)`);
            } else if (!isPeakTime && hourlyRule.offPeakMultiplier) {
                peakHourMultiplier = hourlyRule.offPeakMultiplier;
                appliedDiscounts.push(`Off-peak hours (${peakHourMultiplier}x)`);
            }
        }

        const basePrice = baseHourlyRate * hours * peakHourMultiplier;
        let finalPrice = basePrice;
        let discountAmount = 0;
        let discountPercentage = 0;
        let hasValidMonthlyPass = false;
        let monthlyPassDetails: any = null;

        // Check for monthly pass if user is provided
        if (userId) {
            const passValidation = await this.monthlyPassService.validatePassForBooking(
                userId,
                spaceId,
                startTime,
                endTime
            );

            if (passValidation.hasValidPass && passValidation.canBook) {
                hasValidMonthlyPass = true;
                discountPercentage = passValidation.discountPercentage;
                discountAmount = (basePrice * discountPercentage) / 100;
                finalPrice = basePrice - discountAmount;
                appliedDiscounts.push(`Monthly Pass (${discountPercentage}% off)`);

                if (passValidation.pass) {
                    monthlyPassDetails = {
                        passName: passValidation.pass.passName,
                        remainingHours: passValidation.pass.maxHoursPerMonth > 0
                            ? passValidation.pass.maxHoursPerMonth - passValidation.pass.usedHoursThisMonth
                            : -1,
                        remainingBookings: passValidation.pass.maxBookingsPerMonth > 0
                            ? passValidation.pass.maxBookingsPerMonth - passValidation.pass.usedBookingsThisMonth
                            : -1,
                    };
                }
            }
        }

        // Check for special events
        const specialEventSurcharge = await this.calculateSpecialEventSurcharge(
            spaceId,
            startTime,
            userId
        );

        if (specialEventSurcharge.amount > 0) {
            finalPrice += specialEventSurcharge.amount;
            appliedDiscounts.push(specialEventSurcharge.description);
        }

        // Apply promo code if provided
        if (promoCode && !hasValidMonthlyPass) { // Don't apply promo codes with monthly passes
            // TODO: Integrate with promo code service
            // const promoDiscount = await this.promoCodeService.validateAndApplyPromoCode(promoCode, ...);
        }

        return {
            basePrice: Math.round(basePrice),
            discountAmount: Math.round(discountAmount),
            finalPrice: Math.round(finalPrice),
            discountPercentage,
            priceBreakdown: {
                hourlyRate: baseHourlyRate,
                hours,
                peakHourMultiplier: peakHourMultiplier !== 1 ? peakHourMultiplier : undefined,
                passDiscount: hasValidMonthlyPass ? discountAmount : undefined,
                specialEventSurcharge: specialEventSurcharge.amount > 0 ? specialEventSurcharge.amount : undefined,
            },
            appliedDiscounts,
            hasValidMonthlyPass,
            monthlyPassDetails,
        };
    }

    private async calculateSpecialEventSurcharge(
        spaceId: string,
        bookingDate: Date,
        userId?: string | null
    ): Promise<{ amount: number; description: string }> {
        // Check if user has a monthly pass with special event discounts
        if (userId) {
            const userPass = await this.monthlyPassModel.findOne({
                userId: new Types.ObjectId(userId),
                spaceId: new Types.ObjectId(spaceId),
                status: 'active',
                startDate: { $lte: bookingDate },
                endDate: { $gte: bookingDate }
            }).exec();

            if (userPass && userPass.specialEvents) {
                const relevantEvent = userPass.specialEvents.find(event => {
                    const eventDate = new Date(event.eventDate);
                    return eventDate.toDateString() === bookingDate.toDateString();
                });

                if (relevantEvent) {
                    // Calculate discount for pass holders
                    const surcharge = relevantEvent.priceOverride;
                    const passDiscount = (surcharge * relevantEvent.passDiscountPercentage) / 100;
                    return {
                        amount: surcharge - passDiscount,
                        description: `${relevantEvent.eventName} (${relevantEvent.passDiscountPercentage}% pass discount)`
                    };
                }
            }
        }

        // Check space-level special events (this would typically come from space configuration)
        // For now, we'll implement a simple holiday surcharge
        const holidays = this.getHolidays(bookingDate.getFullYear());
        const isHoliday = holidays.some(holiday =>
            holiday.toDateString() === bookingDate.toDateString()
        );

        if (isHoliday) {
            return {
                amount: 500, // ₹500 holiday surcharge
                description: 'Holiday surcharge (₹500)'
            };
        }

        return { amount: 0, description: '' };
    }

    private getHolidays(year: number): Date[] {
        // Return major holidays for the year
        return [
            new Date(year, 0, 26),  // Republic Day
            new Date(year, 7, 15),  // Independence Day
            new Date(year, 9, 2),   // Gandhi Jayanti
            // Add more holidays as needed
        ];
    }

    // Get available monthly pass templates for a space
    async getMonthlyPassTemplates(spaceId: string): Promise<any[]> {
        const space = await this.spaceModel.findById(spaceId).exec();
        if (!space) {
            throw new Error('Space not found');
        }

        // Get hourly rate for calculating pass values
        const hourlyRule = space.pricingRules.find(rule => rule.type === 'hourly');
        const baseHourlyRate = hourlyRule?.price || 0;

        // Define pass templates
        const templates = [
            {
                id: 'basic',
                name: 'Basic Monthly Pass',
                description: 'Perfect for occasional use',
                price: Math.round(baseHourlyRate * 40), // 40 hours worth
                maxHoursPerMonth: 40,
                maxBookingsPerMonth: 15,
                allowedDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
                allowedHours: ['09:00-18:00'],
                includesWeekends: false,
                priorityBooking: false,
                additionalHourDiscount: 15,
                features: [
                    '40 hours per month',
                    'Weekdays only (9 AM - 6 PM)',
                    '15% discount on additional hours',
                    'Up to 15 bookings per month'
                ]
            },
            {
                id: 'premium',
                name: 'Premium Monthly Pass',
                description: 'For regular users',
                price: Math.round(baseHourlyRate * 80 * 0.85), // 80 hours with 15% discount
                maxHoursPerMonth: 80,
                maxBookingsPerMonth: 30,
                allowedDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
                allowedHours: ['08:00-20:00'],
                includesWeekends: true,
                priorityBooking: true,
                additionalHourDiscount: 25,
                advanceBookingDays: 14,
                features: [
                    '80 hours per month',
                    'Weekdays + Saturdays (8 AM - 8 PM)',
                    'Priority booking',
                    '25% discount on additional hours',
                    'Book 14 days in advance',
                    'Up to 30 bookings per month'
                ]
            },
            {
                id: 'unlimited',
                name: 'Unlimited Monthly Pass',
                description: 'For power users',
                price: Math.round(baseHourlyRate * 120 * 0.75), // Equivalent to 120 hours with 25% discount
                maxHoursPerMonth: 0, // Unlimited
                maxBookingsPerMonth: 0, // Unlimited
                allowedDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
                allowedHours: ['00:00-23:59'],
                includesWeekends: true,
                includesHolidays: true,
                priorityBooking: true,
                additionalHourDiscount: 0,
                advanceBookingDays: 30,
                features: [
                    'Unlimited hours',
                    '24/7 access (subject to space hours)',
                    'All days including weekends & holidays',
                    'Priority booking',
                    'Book 30 days in advance',
                    'Unlimited bookings'
                ]
            }
        ];

        return templates;
    }

    // Calculate monthly pass ROI for user
    async calculatePassROI(
        spaceId: string,
        userId: string,
        passTemplateId: string,
        estimatedMonthlyHours: number
    ): Promise<{
        regularCost: number;
        passCost: number;
        monthlySavings: number;
        annualSavings: number;
        breakEvenHours: number;
        recommendedPass: boolean;
    }> {
        const templates = await this.getMonthlyPassTemplates(spaceId);
        const template = templates.find(t => t.id === passTemplateId);

        if (!template) {
            throw new Error('Pass template not found');
        }

        const space = await this.spaceModel.findById(spaceId).exec();
        const hourlyRule = space?.pricingRules.find(rule => rule.type === 'hourly');
        const baseHourlyRate = hourlyRule?.price || 0;

        const regularCost = baseHourlyRate * estimatedMonthlyHours;
        const passCost = template.price;
        const monthlySavings = Math.max(0, regularCost - passCost);
        const annualSavings = monthlySavings * 12;
        const breakEvenHours = Math.ceil(passCost / baseHourlyRate);
        const recommendedPass = estimatedMonthlyHours >= breakEvenHours;

        return {
            regularCost: Math.round(regularCost),
            passCost,
            monthlySavings: Math.round(monthlySavings),
            annualSavings: Math.round(annualSavings),
            breakEvenHours,
            recommendedPass
        };
    }
}
