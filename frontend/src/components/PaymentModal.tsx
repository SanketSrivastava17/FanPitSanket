'use client';

import { useState, useEffect } from 'react';
import { X, CreditCard, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { usePayment } from '../hooks/usePayment';

interface PaymentModalProps {
    isOpen: boolean;
    onClose: () => void;
    spaceId: string;
    spaceName: string;
    amount: number;
    bookingDates: {
        startTime: Date;
        endTime: Date;
    }[];
    onPaymentSuccess: (paymentDetails: any) => void;
    onPaymentFailure: (error: any) => void;
}

export default function PaymentModal({
    isOpen,
    onClose,
    spaceId,
    spaceName,
    amount,
    bookingDates,
    onPaymentSuccess,
    onPaymentFailure,
}: PaymentModalProps) {
    const [step, setStep] = useState<'confirm' | 'processing' | 'success' | 'failed'>('confirm');
    const [paymentDetails, setPaymentDetails] = useState<any>(null);

    const {
        isLoading,
        error,
        createPaymentOrder,
        verifyPayment,
        openPaymentModal,
    } = usePayment();

    // Reset state when modal opens
    useEffect(() => {
        if (isOpen) {
            setStep('confirm');
            setPaymentDetails(null);
        }
    }, [isOpen]);

    const handlePayment = async () => {
        try {
            setStep('processing');

            // Create payment order
            const order = await createPaymentOrder({
                amount,
                spaceId,
                bookingDates,
                notes: {
                    spaceName,
                    bookingCount: bookingDates.length,
                },
            });

            if (!order) {
                throw new Error('Failed to create payment order');
            }

            // Open Razorpay payment modal
            openPaymentModal(
                order,
                async (response: any) => {
                    // Payment successful, verify it
                    try {
                        setStep('processing');

                        const isVerified = await verifyPayment({
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature,
                            spaceId,
                            bookingDates,
                        });

                        if (isVerified) {
                            setStep('success');
                            setPaymentDetails(response);
                            onPaymentSuccess({
                                ...response,
                                amount,
                                orderId: order.id,
                            });
                        } else {
                            throw new Error('Payment verification failed');
                        }
                    } catch (verifyError) {
                        console.error('Payment verification error:', verifyError);
                        setStep('failed');
                        onPaymentFailure(verifyError);
                    }
                },
                (error: any) => {
                    // Payment failed or cancelled
                    console.error('Payment failed:', error);
                    setStep('failed');
                    onPaymentFailure(error);
                }
            );
        } catch (error) {
            console.error('Payment initiation error:', error);
            setStep('failed');
            onPaymentFailure(error);
        }
    };

    const formatDate = (date: Date) => {
        return new Date(date).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const formatAmount = (amount: number) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
        }).format(amount);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                    <h3 className="text-xl font-semibold text-gray-900">
                        {step === 'success' ? 'Payment Successful!' : 'Complete Payment'}
                    </h3>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                        disabled={step === 'processing'}
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6">
                    {step === 'confirm' && (
                        <div className="space-y-6">
                            {/* Booking Summary */}
                            <div>
                                <h4 className="font-medium text-gray-900 mb-3">Booking Summary</h4>
                                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Space</span>
                                        <span className="font-medium">{spaceName}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Sessions</span>
                                        <span className="font-medium">{bookingDates.length} session(s)</span>
                                    </div>
                                    <div className="border-t border-gray-200 pt-2 mt-2">
                                        <div className="flex justify-between text-lg">
                                            <span className="font-semibold">Total Amount</span>
                                            <span className="font-bold text-blue-600">{formatAmount(amount)}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Booking Dates */}
                            <div>
                                <h4 className="font-medium text-gray-900 mb-3">Booking Dates</h4>
                                <div className="space-y-2">
                                    {bookingDates.map((date, index) => (
                                        <div key={index} className="flex items-center gap-2 p-2 bg-blue-50 rounded-lg">
                                            <Clock size={16} className="text-blue-600" />
                                            <span className="text-sm">
                                                {formatDate(date.startTime)} - {formatDate(date.endTime)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Payment Button */}
                            <button
                                onClick={handlePayment}
                                disabled={isLoading}
                                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                <CreditCard size={20} />
                                {isLoading ? 'Processing...' : `Pay ${formatAmount(amount)}`}
                            </button>

                            {error && (
                                <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 rounded-lg">
                                    <AlertCircle size={16} />
                                    <span className="text-sm">{error}</span>
                                </div>
                            )}

                            {/* Security Note */}
                            <div className="text-center text-sm text-gray-500">
                                <p>🔒 Secure payment powered by Razorpay</p>
                                <p>Your payment information is encrypted and secure</p>
                            </div>
                        </div>
                    )}

                    {step === 'processing' && (
                        <div className="text-center py-8">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                            <h4 className="text-lg font-medium text-gray-900 mb-2">Processing Payment</h4>
                            <p className="text-gray-600">Please wait while we process your payment...</p>
                        </div>
                    )}

                    {step === 'success' && (
                        <div className="text-center py-8">
                            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <CheckCircle size={32} className="text-green-600" />
                            </div>
                            <h4 className="text-lg font-medium text-gray-900 mb-2">Payment Successful!</h4>
                            <p className="text-gray-600 mb-4">Your booking has been confirmed.</p>

                            {paymentDetails && (
                                <div className="bg-green-50 rounded-lg p-4 text-left">
                                    <div className="text-sm space-y-1">
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Payment ID</span>
                                            <span className="font-mono text-xs">{paymentDetails.razorpay_payment_id}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Amount</span>
                                            <span className="font-semibold">{formatAmount(amount)}</span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <button
                                onClick={onClose}
                                className="w-full bg-green-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-green-700 transition-colors mt-6"
                            >
                                Continue
                            </button>
                        </div>
                    )}

                    {step === 'failed' && (
                        <div className="text-center py-8">
                            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <AlertCircle size={32} className="text-red-600" />
                            </div>
                            <h4 className="text-lg font-medium text-gray-900 mb-2">Payment Failed</h4>
                            <p className="text-gray-600 mb-6">
                                {error || 'Your payment could not be processed. Please try again.'}
                            </p>

                            <div className="space-y-3">
                                <button
                                    onClick={() => setStep('confirm')}
                                    className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                                >
                                    Try Again
                                </button>
                                <button
                                    onClick={onClose}
                                    className="w-full bg-gray-100 text-gray-700 py-3 px-4 rounded-lg font-semibold hover:bg-gray-200 transition-colors"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
