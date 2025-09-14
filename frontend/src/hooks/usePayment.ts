import { useState, useCallback } from 'react';

interface PaymentConfig {
    key: string;
}

interface CreateOrderData {
    amount: number;
    spaceId: string;
    bookingDates: {
        startTime: Date;
        endTime: Date;
    }[];
    notes?: any;
}

interface PaymentOrder {
    id: string;
    amount: number;
    currency: string;
    receipt: string;
}

interface VerifyPaymentData {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    spaceId: string;
    bookingDates: {
        startTime: Date;
        endTime: Date;
    }[];
}

interface UsePaymentReturn {
    isLoading: boolean;
    error: string | null;
    paymentConfig: PaymentConfig | null;
    createPaymentOrder: (orderData: CreateOrderData) => Promise<PaymentOrder | null>;
    verifyPayment: (verifyData: VerifyPaymentData) => Promise<boolean>;
    openPaymentModal: (order: PaymentOrder, onSuccess: (response: any) => void, onFailure: (error: any) => void) => void;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4009';

export const usePayment = (): UsePaymentReturn => {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | null>(null);

    // Get payment configuration
    const getPaymentConfig = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/payments/config`);
            const config = await response.json();
            setPaymentConfig(config);
            return config;
        } catch (err) {
            console.error('Failed to get payment config:', err);
            setError('Failed to load payment configuration');
            return null;
        }
    }, []);

    // Create payment order
    const createPaymentOrder = useCallback(async (orderData: CreateOrderData): Promise<PaymentOrder | null> => {
        setIsLoading(true);
        setError(null);

        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/payments/create-order`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify(orderData),
            });

            if (!response.ok) {
                throw new Error('Failed to create payment order');
            }

            const result = await response.json();
            if (result.success) {
                return result.order;
            } else {
                throw new Error('Payment order creation failed');
            }
        } catch (err: any) {
            console.error('Create payment order error:', err);
            setError(err.message || 'Failed to create payment order');
            return null;
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Verify payment
    const verifyPayment = useCallback(async (verifyData: VerifyPaymentData): Promise<boolean> => {
        setIsLoading(true);
        setError(null);

        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/payments/verify-payment`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify(verifyData),
            });

            if (!response.ok) {
                throw new Error('Payment verification failed');
            }

            const result = await response.json();
            return result.success;
        } catch (err: any) {
            console.error('Payment verification error:', err);
            setError(err.message || 'Payment verification failed');
            return false;
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Open Razorpay payment modal
    const openPaymentModal = useCallback(async (
        order: PaymentOrder,
        onSuccess: (response: any) => void,
        onFailure: (error: any) => void
    ) => {
        try {
            // Get payment config if not already loaded
            let config = paymentConfig;
            if (!config) {
                config = await getPaymentConfig();
                if (!config) {
                    throw new Error('Payment configuration not available');
                }
            }

            // Load Razorpay script if not already loaded
            if (!window.Razorpay) {
                const script = document.createElement('script');
                script.src = 'https://checkout.razorpay.com/v1/checkout.js';
                script.async = true;
                document.body.appendChild(script);

                await new Promise((resolve, reject) => {
                    script.onload = resolve;
                    script.onerror = reject;
                });
            }

            const options = {
                key: config.key,
                amount: order.amount,
                currency: order.currency,
                name: 'FanPit Spaces',
                description: 'Space Booking Payment',
                order_id: order.id,
                handler: onSuccess,
                prefill: {
                    name: '',
                    email: '',
                    contact: '',
                },
                theme: {
                    color: '#2563eb',
                },
                modal: {
                    ondismiss: () => {
                        onFailure({ reason: 'Payment cancelled by user' });
                    },
                },
            };

            const razorpay = new window.Razorpay(options);
            razorpay.open();
        } catch (err: any) {
            console.error('Failed to open payment modal:', err);
            onFailure({ reason: err.message || 'Failed to open payment modal' });
        }
    }, [paymentConfig, getPaymentConfig]);

    return {
        isLoading,
        error,
        paymentConfig,
        createPaymentOrder,
        verifyPayment,
        openPaymentModal,
    };
};

// Extend Window interface for Razorpay
declare global {
    interface Window {
        Razorpay: any;
    }
}
