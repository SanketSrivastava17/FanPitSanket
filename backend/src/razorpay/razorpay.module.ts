import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RazorpayService } from './razorpay.service';
import { PaymentsController } from './payments.controller';

@Module({
    imports: [ConfigModule],
    controllers: [PaymentsController],
    providers: [RazorpayService],
    exports: [RazorpayService],
})
export class RazorpayModule { }
