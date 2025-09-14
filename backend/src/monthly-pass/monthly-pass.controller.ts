import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    UseGuards,
    Request,
    Query,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { MonthlyPassService } from './monthly-pass.service';
import { PassStatus } from '../schemas/monthly-pass.schema';

@Controller('monthly-passes')
export class MonthlyPassController {
    constructor(private readonly monthlyPassService: MonthlyPassService) { }

    // Create a new monthly pass (space owners only)
    @UseGuards(AuthGuard('jwt'))
    @Post()
    async createPass(@Body() createPassDto: any, @Request() req: any) {
        return this.monthlyPassService.createMonthlyPass({
            ...createPassDto,
            userId: req.user.userId, // For now, creating pass for self
        });
    }

    // Get user's monthly passes
    @UseGuards(AuthGuard('jwt'))
    @Get('my-passes')
    async getMyPasses(@Request() req: any, @Query('status') status?: PassStatus) {
        return this.monthlyPassService.getUserPasses(req.user.userId, status);
    }

    // Get passes for a space (space owners only)
    @UseGuards(AuthGuard('jwt'))
    @Get('space/:spaceId')
    async getSpacePasses(@Param('spaceId') spaceId: string, @Request() req: any) {
        return this.monthlyPassService.getSpacePasses(spaceId, req.user.userId);
    }

    // Validate pass for booking (internal use)
    @UseGuards(AuthGuard('jwt'))
    @Post('validate-booking')
    async validatePassForBooking(
        @Body() validateDto: {
            spaceId: string;
            startTime: string;
            endTime: string;
        },
        @Request() req: any
    ) {
        return this.monthlyPassService.validatePassForBooking(
            req.user.userId,
            validateDto.spaceId,
            new Date(validateDto.startTime),
            new Date(validateDto.endTime)
        );
    }

    // Get pass statistics
    @UseGuards(AuthGuard('jwt'))
    @Get(':passId/statistics')
    async getPassStatistics(@Param('passId') passId: string, @Request() req: any) {
        return this.monthlyPassService.getPassStatistics(passId, req.user.userId);
    }

    // Cancel a monthly pass
    @UseGuards(AuthGuard('jwt'))
    @Patch(':passId/cancel')
    async cancelPass(@Param('passId') passId: string, @Request() req: any) {
        return this.monthlyPassService.cancelPass(passId, req.user.userId);
    }

    // Renew a monthly pass
    @UseGuards(AuthGuard('jwt'))
    @Post(':passId/renew')
    async renewPass(@Param('passId') passId: string, @Request() req: any) {
        return this.monthlyPassService.renewPass(passId, req.user.userId);
    }
}
