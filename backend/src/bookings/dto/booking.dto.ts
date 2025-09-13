import { IsNotEmpty, IsString, IsDateString, IsNumber, IsOptional, IsEnum, Min } from 'class-validator';
import { Type } from 'class-transformer';

export enum BookingStatus {
    PENDING = 'pending',
    CONFIRMED = 'confirmed',
    CANCELLED = 'cancelled',
    COMPLETED = 'completed'
}

export enum BookingDuration {
    HOURLY = 'hourly',
    DAILY = 'daily',
    WEEKLY = 'weekly',
    MONTHLY = 'monthly'
}

export class CreateBookingDto {
    @IsNotEmpty()
    @IsString()
    spaceId: string;

    @IsNotEmpty()
    @IsDateString()
    startDate: string;

    @IsNotEmpty()
    @IsDateString()
    endDate: string;

    @IsNotEmpty()
    @IsEnum(BookingDuration)
    durationType: BookingDuration;

    @IsNotEmpty()
    @IsNumber()
    @Min(1)
    @Type(() => Number)
    numberOfGuests: number;

    @IsOptional()
    @IsString()
    specialRequests?: string;

    @IsOptional()
    @IsString()
    contactPhone?: string;

    @IsNotEmpty()
    @IsNumber()
    @Type(() => Number)
    totalAmount: number;
}

export class UpdateBookingDto {
    @IsOptional()
    @IsDateString()
    startDate?: string;

    @IsOptional()
    @IsDateString()
    endDate?: string;

    @IsOptional()
    @IsNumber()
    @Min(1)
    @Type(() => Number)
    numberOfGuests?: number;

    @IsOptional()
    @IsString()
    specialRequests?: string;

    @IsOptional()
    @IsString()
    contactPhone?: string;

    @IsOptional()
    @IsEnum(BookingStatus)
    status?: BookingStatus;
}

export class BookingQueryDto {
    @IsOptional()
    @IsString()
    spaceId?: string;

    @IsOptional()
    @IsString()
    userId?: string;

    @IsOptional()
    @IsEnum(BookingStatus)
    status?: BookingStatus;

    @IsOptional()
    @IsDateString()
    startDate?: string;

    @IsOptional()
    @IsDateString()
    endDate?: string;

    @IsOptional()
    @IsNumber()
    @Type(() => Number)
    page?: number = 1;

    @IsOptional()
    @IsNumber()
    @Type(() => Number)
    limit?: number = 10;
}

export class BookingAvailabilityDto {
    @IsNotEmpty()
    @IsString()
    spaceId: string;

    @IsNotEmpty()
    @IsDateString()
    startDate: string;

    @IsNotEmpty()
    @IsDateString()
    endDate: string;
}
