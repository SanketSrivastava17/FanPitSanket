import {
    Controller,
    Post,
    Get,
    Body,
    Param,
    UseGuards,
    Req,
    BadRequestException,
    Headers,
    HttpCode,
    HttpStatus,
    Logger,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { RazorpayService, CreateOrderDto, VerifyPaymentDto } from './razorpay.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { WebhookService } from './webhook.service';
import { ConfigService } from '@nestjs/config';
import { BookingsService } from '../bookings/bookings.service';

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
    private readonly logger = new Logger(PaymentsController.name);

    constructor(
        private readonly razorpayService: RazorpayService,
        private readonly webhookService: WebhookService,
        private readonly configService: ConfigService,
        private readonly bookingsService: BookingsService,
    ) { }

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
            console.log('💰 Payment order request received:', {
                amount: createOrderDto.amount,
                spaceId: createOrderDto.spaceId,
                bookingDates: createOrderDto.bookingDates,
                userId: req.user?.userId,
                notes: createOrderDto.notes
            });

            // Validate amount
            if (!createOrderDto.amount || createOrderDto.amount <= 0) {
                console.error('❌ Invalid amount:', createOrderDto.amount);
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
            console.log('✅ Payment order created successfully:', {
                orderId: order.id,
                amount: order.amount,
                currency: order.currency,
                receipt: order.receipt
            });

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
            console.error('❌ Create payment order error:', error);
            console.error('Error details:', error.message);
            console.error('Error stack:', error.stack);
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

            // Create booking in database after successful payment
            const booking = await this.bookingsService.createBookingFromPayment({
                userId: req.user.userId,
                spaceId: verifyPaymentDto.spaceId,
                bookingDates: verifyPaymentDto.bookingDates,
                totalAmount: Number(paymentDetails.amount), // Amount in paise from Razorpay
                paymentDetails: {
                    razorpayOrderId: verifyPaymentDto.razorpay_order_id,
                    razorpayPaymentId: verifyPaymentDto.razorpay_payment_id,
                    paymentMethod: paymentDetails.method,
                },
            });

            return {
                success: true,
                message: 'Payment verified and booking created successfully',
                booking: {
                    id: (booking as any)._id,
                    bookingCode: booking.bookingCode,
                    status: booking.status,
                    startTime: booking.startTime,
                    endTime: booking.endTime,
                },
                paymentId: verifyPaymentDto.razorpay_payment_id,
                orderId: verifyPaymentDto.razorpay_order_id,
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

    /**
     * Razorpay Webhook Handler
     * This endpoint receives webhook notifications from Razorpay
     */
    @Post('webhook')
    @HttpCode(HttpStatus.OK)
    async handleWebhook(
        @Headers('x-razorpay-signature') signature: string,
        @Req() req: RawBodyRequest<Request>,
    ) {
        try {
            // Get the raw body for signature verification
            const body = req.body;
            const rawBody = Buffer.isBuffer(body) ? body.toString() : JSON.stringify(body);

            this.logger.log('Received webhook from Razorpay');

            // Verify webhook signature
            const webhookSecret = this.configService.get<string>('RAZORPAY_WEBHOOK_SECRET');

            if (!webhookSecret) {
                this.logger.error('Webhook secret not configured');
                throw new BadRequestException('Webhook secret not configured');
            }

            const isValidSignature = this.webhookService.verifyWebhookSignature(
                rawBody,
                signature,
                webhookSecret,
            );

            if (!isValidSignature) {
                this.logger.error('Invalid webhook signature');
                throw new BadRequestException('Invalid signature');
            }

            // Parse and process the webhook payload
            const payload = typeof body === 'string' ? JSON.parse(body) : body;

            // Process the webhook event
            await this.webhookService.processWebhook(payload);

            this.logger.log(`Successfully processed webhook event: ${payload.event}`);

            return {
                success: true,
                message: 'Webhook processed successfully'
            };

        } catch (error) {
            this.logger.error('Webhook processing failed:', error);

            // Return 200 to prevent Razorpay from retrying invalid requests
            // but log the error for investigation
            if (error.message?.includes('Invalid signature')) {
                return {
                    success: false,
                    message: 'Invalid signature'
                };
            }

            throw new BadRequestException('Webhook processing failed');
        }
    }
}
