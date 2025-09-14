import {
    Controller,
    Post,
    Get,
    Body,
    Param,
    UseGuards,
    Req,
    BadRequestException,
} from '@nestjs/common';
import { RazorpayService, CreateOrderDto, VerifyPaymentDto } from './razorpay.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

export class CreatePaymentOrderDto {
    amount: number;
    spaceId: string;
    bookingDates: {
        startTime: Date;
        endTime: Date;
    }[];
    notes?: any;
}

export class VerifyPaymentAndCreateBookingDto {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    spaceId: string;
    bookingDates: {
        startTime: Date;
        endTime: Date;
    }[];
}

@Controller('payments')
export class PaymentsController {
    constructor(private readonly razorpayService: RazorpayService) { }

    /**
     * Get Razorpay public key for frontend
     */
    @Get('config')
    getPaymentConfig() {
        return {
            key: this.razorpayService.getPublicKey(),
        };
    }

    /**
     * Create a payment order
     */
    @Post('create-order')
    @UseGuards(JwtAuthGuard)
    async createPaymentOrder(@Body() createOrderDto: CreatePaymentOrderDto, @Req() req: any) {
        try {
            // Validate amount
            if (!createOrderDto.amount || createOrderDto.amount <= 0) {
                throw new BadRequestException('Invalid amount');
            }

            // Convert amount to paise (₹1 = 100 paise)
            const amountInPaise = Math.round(createOrderDto.amount * 100);

            const orderOptions: CreateOrderDto = {
                amount: amountInPaise,
                currency: 'INR',
                receipt: `booking_${createOrderDto.spaceId}_${Date.now()}`,
                notes: {
                    spaceId: createOrderDto.spaceId,
                    userId: req.user.userId,
                    bookingType: 'space_booking',
                    ...createOrderDto.notes,
                },
            };

            const order = await this.razorpayService.createOrder(orderOptions);

            return {
                success: true,
                order: {
                    id: order.id,
                    amount: order.amount,
                    currency: order.currency,
                    receipt: order.receipt,
                },
                key: this.razorpayService.getPublicKey(),
            };
        } catch (error) {
            console.error('Create payment order error:', error);
            throw new BadRequestException('Failed to create payment order');
        }
    }

    /**
     * Verify payment and create booking
     */
    @Post('verify-payment')
    @UseGuards(JwtAuthGuard)
    async verifyPaymentAndCreateBooking(
        @Body() verifyPaymentDto: VerifyPaymentAndCreateBookingDto,
        @Req() req: any,
    ) {
        try {
            // Verify payment signature
            const isValidSignature = this.razorpayService.verifyPaymentSignature({
                razorpay_order_id: verifyPaymentDto.razorpay_order_id,
                razorpay_payment_id: verifyPaymentDto.razorpay_payment_id,
                razorpay_signature: verifyPaymentDto.razorpay_signature,
            });

            if (!isValidSignature) {
                throw new BadRequestException('Invalid payment signature');
            }

            // Get payment details to confirm successful payment
            const paymentDetails = await this.razorpayService.getPayment(
                verifyPaymentDto.razorpay_payment_id,
            );

            if (paymentDetails.status !== 'captured') {
                throw new BadRequestException('Payment not captured');
            }

            // TODO: Create booking in database
            // This will be implemented when we integrate with the booking service

            return {
                success: true,
                message: 'Payment verified successfully',
                paymentId: verifyPaymentDto.razorpay_payment_id,
                orderId: verifyPaymentDto.razorpay_order_id,
                status: 'verified',
            };
        } catch (error) {
            console.error('Payment verification error:', error);
            throw new BadRequestException('Payment verification failed');
        }
    }

    /**
     * Get payment details
     */
    @Get('payment/:paymentId')
    @UseGuards(JwtAuthGuard)
    async getPaymentDetails(@Param('paymentId') paymentId: string) {
        return await this.razorpayService.getPayment(paymentId);
    }

    /**
     * Get order details
     */
    @Get('order/:orderId')
    @UseGuards(JwtAuthGuard)
    async getOrderDetails(@Param('orderId') orderId: string) {
        return await this.razorpayService.getOrder(orderId);
    }

    /**
     * Create refund
     */
    @Post('refund/:paymentId')
    @UseGuards(JwtAuthGuard)
    async createRefund(
        @Param('paymentId') paymentId: string,
        @Body() refundData: { amount?: number; reason?: string },
    ) {
        const refund = await this.razorpayService.createRefund(
            paymentId,
            refundData.amount,
        );

        return {
            success: true,
            refund,
        };
    }
}
