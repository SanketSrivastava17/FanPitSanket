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
    HttpStatus,
    HttpCode
} from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { CreateBookingDto, UpdateBookingDto, BookingQueryDto, BookingAvailabilityDto } from './dto/booking.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('bookings')
@UseGuards(JwtAuthGuard)
export class BookingsController {
    constructor(private readonly bookingsService: BookingsService) { }

    @Post()
    async create(@Body() createBookingDto: CreateBookingDto, @Request() req) {
        return this.bookingsService.create(createBookingDto, req.user.id);
    }

    @Post('check-availability')
    @HttpCode(HttpStatus.OK)
    async checkAvailability(@Body() availabilityDto: BookingAvailabilityDto) {
        const isAvailable = await this.bookingsService.checkAvailability(availabilityDto);
        return { available: isAvailable };
    }

    @Get()
    async findAll(@Query() query: BookingQueryDto, @Request() req) {
        // Only staff can see all bookings
        if (req.user.role !== 'staff') {
            return this.bookingsService.getMyBookings(req.user.id, query);
        }
        return this.bookingsService.findAll(query);
    }

    @Get('my-bookings')
    async getMyBookings(@Query() query: BookingQueryDto, @Request() req) {
        return this.bookingsService.getMyBookings(req.user.id, query);
    }

    @Get('space/:spaceId')
    async getSpaceBookings(
        @Param('spaceId') spaceId: string,
        @Query() query: BookingQueryDto,
        @Request() req
    ) {
        return this.bookingsService.getSpaceBookings(spaceId, req.user.id, query);
    }

    @Get(':id')
    async findOne(@Param('id') id: string, @Request() req) {
        return this.bookingsService.findOne(id, req.user.id, req.user.role);
    }

    @Patch(':id')
    async update(
        @Param('id') id: string,
        @Body() updateBookingDto: UpdateBookingDto,
        @Request() req
    ) {
        return this.bookingsService.update(id, updateBookingDto, req.user.id, req.user.role);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async remove(@Param('id') id: string, @Request() req) {
        await this.bookingsService.remove(id, req.user.id, req.user.role);
    }

    // Additional convenience endpoints

    @Post(':id/confirm')
    async confirmBooking(@Param('id') id: string, @Request() req) {
        return this.bookingsService.update(
            id,
            { status: 'confirmed' as any },
            req.user.id,
            req.user.role
        );
    }

    @Post(':id/cancel')
    async cancelBooking(@Param('id') id: string, @Request() req) {
        return this.bookingsService.update(
            id,
            { status: 'cancelled' as any },
            req.user.id,
            req.user.role
        );
    }

    @Post(':id/complete')
    async completeBooking(@Param('id') id: string, @Request() req) {
        return this.bookingsService.update(
            id,
            { status: 'completed' as any },
            req.user.id,
            req.user.role
        );
    }
}
