import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { SpacesModule } from './spaces/spaces.module';
import { BookingsModule } from './bookings/bookings.module';
import { RazorpayModule } from './razorpay/razorpay.module';
import { MonthlyPassModule } from './monthly-pass/monthly-pass.module';
import { PricingModule } from './pricing/pricing.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://localhost:27017/fanpit', {
      serverSelectionTimeoutMS: 30000,
      socketTimeoutMS: 30000,
      family: 4,
      tlsInsecure: true,
      ssl: true,
    }),
    AuthModule,
    SpacesModule,
    BookingsModule,
    RazorpayModule,
    MonthlyPassModule,
    PricingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
