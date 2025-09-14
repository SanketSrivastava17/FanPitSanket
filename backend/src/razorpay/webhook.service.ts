import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Booking, BookingDocument, BookingStatus, PaymentStatus } from '../schemas/booking.schema';
import * as crypto from 'crypto';
import { ConfigService } from '@nestjs/config';

export interface WebhookPayload {
    entity: string;
    account_id: string;
    event: string;
    contains: string[];
    payload: {
        payment?: {
            entity: any;
        };
        order?: {
            entity: any;
        };
        refund?: {
            entity: any;
        };
    };
    created_at: number;
}

@Injectable()
export class WebhookService {
    private readonly logger = new Logger(WebhookService.name);

    constructor(
        @InjectModel(Booking.name) private bookingModel: Model<BookingDocument>,
        private configService: ConfigService,
    ) { }

    /**
     * Verify webhook signature from Razorpay
     */
    verifyWebhookSignature(
        payload: string,
        signature: string,
        secret: string,
    ): boolean {
        try {
            const expectedSignature = crypto
                .createHmac('sha256', secret)
                .update(payload)
                .digest('hex');

            return crypto.timingSafeEqual(
                Buffer.from(signature),
                Buffer.from(expectedSignature),
            );
        } catch (error) {
            this.logger.error('Webhook signature verification failed', error);
            return false;
        }
    }

    /**
     * Process Razorpay webhook events
     */
    async processWebhook(payload: WebhookPayload): Promise<void> {
        this.logger.log(`Processing webhook event: ${payload.event}`);

        try {
            switch (payload.event) {
                case 'payment.captured':
                    await this.handlePaymentCaptured(payload);
                    break;

                case 'payment.failed':
                    await this.handlePaymentFailed(payload);
                    break;

                case 'payment.authorized':
                    await this.handlePaymentAuthorized(payload);
                    break;

                case 'refund.processed':
                    await this.handleRefundProcessed(payload);
                    break;

                case 'refund.failed':
                    await this.handleRefundFailed(payload);
                    break;

                default:
                    this.logger.warn(`Unhandled webhook event: ${payload.event}`);
            }
        } catch (error) {
            this.logger.error(`Error processing webhook event ${payload.event}:`, error);
            throw error;
        }
    }

    /**
     * Handle successful payment capture
     */
    private async handlePaymentCaptured(payload: WebhookPayload): Promise<void> {
        const payment = payload.payload.payment?.entity;
        if (!payment) {
            this.logger.error('Payment entity not found in webhook payload');
            return;
        }

        const orderId = payment.order_id;
        const paymentId = payment.id;
        const amount = payment.amount;

        this.logger.log(`Payment captured: ${paymentId} for order: ${orderId}`);

        // Find booking by order ID and update status
        const booking = await this.bookingModel.findOne({
            'payment.razorpayOrderId': orderId,
        });

        if (!booking) {
            this.logger.error(`Booking not found for order ID: ${orderId}`);
            return;
        }

        // Update booking with payment success
        booking.status = BookingStatus.CONFIRMED;
        booking.payment.status = PaymentStatus.PAID;
        booking.payment.razorpayPaymentId = paymentId;
        booking.payment.paidAt = new Date(payment.created_at * 1000);
        booking.updatedAt = new Date();

        await booking.save();

        this.logger.log(`Booking ${booking._id} confirmed after payment capture`);

        // TODO: Send confirmation email
        // TODO: Update space availability
        // TODO: Notify brand owner
    }

    /**
     * Handle failed payment
     */
    private async handlePaymentFailed(payload: WebhookPayload): Promise<void> {
        const payment = payload.payload.payment?.entity;
        if (!payment) {
            this.logger.error('Payment entity not found in webhook payload');
            return;
        }

        const orderId = payment.order_id;
        const paymentId = payment.id;
        const errorCode = payment.error_code;
        const errorDescription = payment.error_description;

        this.logger.log(`Payment failed: ${paymentId} for order: ${orderId}`);

        // Find booking by order ID and update status
        const booking = await this.bookingModel.findOne({
            'payment.razorpayOrderId': orderId,
        });

        if (!booking) {
            this.logger.error(`Booking not found for order ID: ${orderId}`);
            return;
        }

        // Update booking with payment failure
        booking.status = BookingStatus.CANCELLED;
        booking.payment.status = PaymentStatus.FAILED;
        booking.payment.razorpayPaymentId = paymentId;
        booking.payment.failureReason = `${errorCode}: ${errorDescription}`;
        booking.updatedAt = new Date();

        await booking.save();

        this.logger.log(`Booking ${booking._id} cancelled due to payment failure`);

        // TODO: Send failure notification email
        // TODO: Release space availability
    }

    /**
     * Handle payment authorization (before capture)
     */
    private async handlePaymentAuthorized(payload: WebhookPayload): Promise<void> {
        const payment = payload.payload.payment?.entity;
        if (!payment) return;

        const orderId = payment.order_id;
        const paymentId = payment.id;

        this.logger.log(`Payment authorized: ${paymentId} for order: ${orderId}`);

        // Update booking status to pending capture
        const booking = await this.bookingModel.findOne({
            'payment.razorpayOrderId': orderId,
        });

        if (booking) {
            booking.payment.status = PaymentStatus.PENDING; // Authorized status doesn't exist, use pending
            booking.payment.razorpayPaymentId = paymentId;
            booking.updatedAt = new Date();
            await booking.save();
        }
    }

    /**
     * Handle successful refund processing
     */
    private async handleRefundProcessed(payload: WebhookPayload): Promise<void> {
        const refund = payload.payload.refund?.entity;
        if (!refund) return;

        const paymentId = refund.payment_id;
        const refundId = refund.id;
        const refundAmount = refund.amount;

        this.logger.log(`Refund processed: ${refundId} for payment: ${paymentId}`);

        // Find booking by payment ID and update refund status
        const booking = await this.bookingModel.findOne({
            'payment.razorpayPaymentId': paymentId,
        });

        if (!booking) {
            this.logger.error(`Booking not found for payment ID: ${paymentId}`);
            return;
        }

        // Update booking with refund information
        booking.status = BookingStatus.REFUNDED;
        booking.payment.refundAmount = refundAmount;
        booking.payment.refundedAt = new Date(refund.created_at * 1000);
        booking.payment.status = PaymentStatus.REFUNDED;
        booking.updatedAt = new Date();

        await booking.save();

        this.logger.log(`Booking ${booking._id} refunded successfully`);

        // TODO: Send refund confirmation email
        // TODO: Update space availability if needed
    }

    /**
     * Handle failed refund
     */
    private async handleRefundFailed(payload: WebhookPayload): Promise<void> {
        const refund = payload.payload.refund?.entity;
        if (!refund) return;

        const paymentId = refund.payment_id;
        const refundId = refund.id;

        this.logger.log(`Refund failed: ${refundId} for payment: ${paymentId}`);

        // Find booking and log the refund failure
        const booking = await this.bookingModel.findOne({
            'payment.razorpayPaymentId': paymentId,
        });

        if (booking) {
            booking.payment.failureReason = `Refund failed: ${refund.error_description}`;
            booking.updatedAt = new Date();
            await booking.save();

            this.logger.error(`Refund failed for booking ${booking._id}: ${refund.error_description}`);
        }

        // TODO: Alert administrators about refund failure
        // TODO: Manual intervention may be required
    }
}
