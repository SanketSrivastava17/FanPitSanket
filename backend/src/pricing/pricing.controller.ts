import {
    Controller,
    Get,
    Post,
    Body,
    Param,
    Query,
    UseGuards,
    Request,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { PricingService } from './pricing.service';

@Controller('pricing')
export class PricingController {
    constructor(private readonly pricingService: PricingService) { }

    // Calculate pricing for a booking
    @Post('calculate')
    async calculatePrice(
        @Body() calculateDto: {
            spaceId: string;
            startTime: string;
            endTime: string;
            userId?: string;
            promoCode?: string;
        }
    ) {
        return this.pricingService.calculateBookingPrice(
            calculateDto.spaceId,
            calculateDto.userId || null,
            new Date(calculateDto.startTime),
            new Date(calculateDto.endTime),
            calculateDto.promoCode
        );
    }

    // Get monthly pass templates for a space
    @Get('monthly-pass-templates/:spaceId')
    async getMonthlyPassTemplates(@Param('spaceId') spaceId: string) {
        return this.pricingService.getMonthlyPassTemplates(spaceId);
    }

    // Calculate ROI for a monthly pass
    @UseGuards(AuthGuard('jwt'))
    @Post('monthly-pass-roi')
    async calculatePassROI(
        @Body() roiDto: {
            spaceId: string;
            passTemplateId: string;
            estimatedMonthlyHours: number;
        },
        @Request() req: any
    ) {
        return this.pricingService.calculatePassROI(
            roiDto.spaceId,
            req.user.userId,
            roiDto.passTemplateId,
            roiDto.estimatedMonthlyHours
        );
    }
}
