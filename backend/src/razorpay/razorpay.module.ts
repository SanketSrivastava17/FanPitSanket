import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { RazorpayService } from './razorpay.service';
import { PaymentsController } from './payments.controller';
import { WebhookService } from './webhook.service';
import { Booking, BookingSchema } from '../schemas/booking.schema';
import { Space, SpaceSchema } from '../schemas/space.schema';
import { User, UserSchema } from '../schemas/user.schema';
import { BookingsService } from '../bookings/bookings.service';

@Module({
    imports: [
        ConfigModule,
        MongooseModule.forFeature([
            { name: Booking.name, schema: BookingSchema },
            { name: Space.name, schema: SpaceSchema },
            { name: User.name, schema: UserSchema }
        ])
    ],
    controllers: [PaymentsController],
    providers: [RazorpayService, WebhookService, BookingsService],
    exports: [RazorpayService, WebhookService],
})
export class RazorpayModule { }
