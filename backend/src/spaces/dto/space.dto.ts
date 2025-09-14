import { IsString, IsNotEmpty, IsNumber, IsEnum, IsArray, IsOptional, ValidateNested, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { SpaceType } from '../../schemas/space.schema';

class AddressDto {
    @IsString()
    @IsNotEmpty()
    street: string;

    @IsString()
    @IsNotEmpty()
    city: string;

    @IsString()
    @IsNotEmpty()
    state: string;

    @IsString()
    @IsNotEmpty()
    zipCode: string;

    @IsString()
    @IsNotEmpty()
    country: string;
}

export class PricingRuleDto {
    @IsString()
    @IsNotEmpty()
    type: string; // 'hourly', 'daily', 'event_based'

    @IsNumber()
    @Min(0)
    price: number;

    @IsNumber()
    @IsOptional()
    @Min(0)
    peakMultiplier?: number;

    @IsNumber()
    @IsOptional()
    @Min(0)
    offPeakMultiplier?: number;

    @IsArray()
    @IsOptional()
    @IsString({ each: true })
    peakHours?: string[];

    @IsNumber()
    @IsOptional()
    @Min(1)
    minimumBookingHours?: number;

    @IsNumber()
    @IsOptional()
    @Min(1)
    maximumBookingHours?: number;

    @IsArray()
    @IsOptional()
    discounts?: {
        threshold: number;
        discountPercent: number;
    }[];
}

export class CreateSpaceDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsNotEmpty()
    description: string;

    @IsEnum(SpaceType)
    type: SpaceType;

    @IsNumber()
    @Min(1)
    capacity: number;

    @IsNumber()
    @Min(0)
    area: number; // in square feet

    @ValidateNested()
    @Type(() => AddressDto)
    address: AddressDto;

    @IsArray()
    @IsString({ each: true })
    amenities: string[];

    @IsArray()
    @IsOptional()
    @IsString({ each: true })
    images?: string[];

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => PricingRuleDto)
    pricingRules: PricingRuleDto[];

    @IsOptional()
    operatingHours?: any; // Operating hours object

    @IsArray()
    @IsOptional()
    @IsString({ each: true })
    tags?: string[];

    @IsString()
    @IsOptional()
    cancellationPolicy?: string;

    @IsNumber()
    @IsOptional()
    @Min(0)
    @Max(5)
    minimumRating?: number;
}

export class UpdateSpaceDto {
    @IsString()
    @IsOptional()
    name?: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsEnum(SpaceType)
    @IsOptional()
    type?: SpaceType;

    @IsNumber()
    @Min(1)
    @IsOptional()
    capacity?: number;

    @IsNumber()
    @Min(0)
    @IsOptional()
    area?: number;

    @ValidateNested()
    @Type(() => AddressDto)
    @IsOptional()
    address?: AddressDto;

    @IsArray()
    @IsString({ each: true })
    @IsOptional()
    amenities?: string[];

    @IsArray()
    @IsString({ each: true })
    @IsOptional()
    images?: string[];

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => PricingRuleDto)
    @IsOptional()
    pricingRules?: PricingRuleDto[];

    @IsString()
    @IsOptional()
    operatingHours?: string;

    @IsArray()
    @IsString({ each: true })
    @IsOptional()
    tags?: string[];

    @IsString()
    @IsOptional()
    cancellationPolicy?: string;

    @IsNumber()
    @Min(0)
    @Max(5)
    @IsOptional()
    minimumRating?: number;
}
