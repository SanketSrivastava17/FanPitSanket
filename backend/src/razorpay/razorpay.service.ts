import { Injectable, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Razorpay from 'razorpay';
import * as crypto from 'crypto';

export interface CreateOrderDto {
    amount: number; // Amount in paise (₹1 = 100 paise)
    currency?: string;
    receipt?: string;
    notes?: any;
}

export interface VerifyPaymentDto {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
}

@Injectable()
export class RazorpayService {
    private razorpay: Razorpay;

    constructor(private configService: ConfigService) {
        const keyId = this.configService.get<string>('RAZORPAY_KEY_ID');
        const keySecret = this.configService.get<string>('RAZORPAY_KEY_SECRET');

        if (!keyId || !keySecret) {
            throw new Error('Razorpay credentials not configured properly');
        }

        this.razorpay = new Razorpay({
            key_id: keyId,
            key_secret: keySecret,
        });
    }

    /**
     * Create a Razorpay order
     */
    async createOrder(createOrderDto: CreateOrderDto) {
        try {
            const options = {
                amount: createOrderDto.amount, // Amount in paise
                currency: createOrderDto.currency || 'INR',
                receipt: createOrderDto.receipt || `receipt_${Date.now()}`,
                notes: createOrderDto.notes || {},
            };

            const order = await this.razorpay.orders.create(options);
            return order;
        } catch (error) {
            console.error('Razorpay order creation error:', error);
            throw new InternalServerErrorException('Failed to create payment order');
        }
    }

    /**
     * Verify payment signature
     */
    verifyPaymentSignature(verifyPaymentDto: VerifyPaymentDto): boolean {
        try {
            const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = verifyPaymentDto;

            const sign = razorpay_order_id + '|' + razorpay_payment_id;
            const secret = this.configService.get<string>('RAZORPAY_KEY_SECRET');
            if (!secret) {
                throw new Error('Razorpay key secret not configured');
            }

            const expectedSign = crypto
                .createHmac('sha256', secret)
                .update(sign.toString())
                .digest('hex');

            return expectedSign === razorpay_signature;
        } catch (error) {
            console.error('Payment signature verification error:', error);
            return false;
        }
    }

    /**
     * Get payment details
     */
    async getPayment(paymentId: string) {
        try {
            const payment = await this.razorpay.payments.fetch(paymentId);
            return payment;
        } catch (error) {
            console.error('Failed to fetch payment details:', error);
            throw new BadRequestException('Invalid payment ID');
        }
    }

    /**
     * Get order details
     */
    async getOrder(orderId: string) {
        try {
            const order = await this.razorpay.orders.fetch(orderId);
            return order;
        } catch (error) {
            console.error('Failed to fetch order details:', error);
            throw new BadRequestException('Invalid order ID');
        }
    }

    /**
     * Refund a payment
     */
    async createRefund(paymentId: string, amount?: number) {
        try {
            const refundOptions: any = {
                payment_id: paymentId,
            };

            if (amount) {
                refundOptions.amount = amount; // Amount in paise
            }

            const refund = await this.razorpay.payments.refund(paymentId, refundOptions);
            return refund;
        } catch (error) {
            console.error('Refund creation error:', error);
            throw new InternalServerErrorException('Failed to create refund');
        }
    }

    /**
     * Get Razorpay public key for frontend
     */
    getPublicKey(): string {
        const keyId = this.configService.get<string>('RAZORPAY_KEY_ID');
        if (!keyId) {
            throw new Error('Razorpay key ID not configured');
        }
        return keyId;
    }
}
