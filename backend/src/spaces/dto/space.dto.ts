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
    basePrice: number;

    @IsNumber()
    @Min(1)
    minDuration: number;

    @IsNumber()
    @IsOptional()
    maxDuration?: number;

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

    @IsString()
    @IsOptional()
    operatingHours?: string; // JSON string of operating hours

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
