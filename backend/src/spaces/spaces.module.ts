import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SpacesService } from './spaces.service';
import { SpacesController } from './spaces.controller';
import { Space, SpaceSchema } from '../schemas/space.schema';
import { Booking, BookingSchema } from '../schemas/booking.schema';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Space.name, schema: SpaceSchema },
            { name: Booking.name, schema: BookingSchema }
        ]),
    ],
    controllers: [SpacesController],
    providers: [SpacesService],
    exports: [SpacesService],
})
export class SpacesModule { }
