import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PricingService } from './pricing.service';
import { PricingController } from './pricing.controller';
import { Space, SpaceSchema } from '../schemas/space.schema';
import { MonthlyPass, MonthlyPassSchema } from '../schemas/monthly-pass.schema';
import { MonthlyPassModule } from '../monthly-pass/monthly-pass.module';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Space.name, schema: SpaceSchema },
            { name: MonthlyPass.name, schema: MonthlyPassSchema },
        ]),
        MonthlyPassModule,
    ],
    controllers: [PricingController],
    providers: [PricingService],
    exports: [PricingService],
})
export class PricingModule { }
