import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MonthlyPassService } from './monthly-pass.service';
import { MonthlyPassController } from './monthly-pass.controller';
import { MonthlyPass, MonthlyPassSchema } from '../schemas/monthly-pass.schema';
import { Space, SpaceSchema } from '../schemas/space.schema';
import { Booking, BookingSchema } from '../schemas/booking.schema';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: MonthlyPass.name, schema: MonthlyPassSchema },
            { name: Space.name, schema: SpaceSchema },
            { name: Booking.name, schema: BookingSchema },
        ]),
    ],
    controllers: [MonthlyPassController],
    providers: [MonthlyPassService],
    exports: [MonthlyPassService],
})
export class MonthlyPassModule { }
