'use client';

import { useState, useEffect } from 'react';
import { Calendar, Clock, Users, CreditCard, AlertCircle, CheckCircle, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface BookingFormProps {
    space: {
        _id: string;
        name: string;
        capacity: number;
        pricing: {
            hourlyRate: number;
            dailyRate: number;
            weeklyRate: number;
            monthlyRate: number;
        };
        availableHours: {
            start: string;
            end: string;
        };
    };
    onClose: () => void;
    onBookingComplete: () => void;
}

interface BookingFormData {
    startDate: string;
    endDate: string;
    startTime: string;
    endTime: string;
    numberOfGuests: number;
    durationType: 'hourly' | 'daily' | 'weekly' | 'monthly';
    specialRequests: string;
    contactName: string;
    contactPhone: string;
    contactEmail: string;
    eventType: string;
}

export default function BookingForm({ space, onClose, onBookingComplete }: BookingFormProps) {
    const { user, getToken } = useAuth();
    const token = getToken();
    const [formData, setFormData] = useState<BookingFormData>({
        startDate: '',
        endDate: '',
        startTime: space.availableHours.start,
        endTime: space.availableHours.end,
        numberOfGuests: 1,
        durationType: 'hourly',
        specialRequests: '',
        contactName: user?.firstName + ' ' + user?.lastName || '',
        contactPhone: '',
        contactEmail: user?.email || '',
        eventType: ''
    });

    const [totalAmount, setTotalAmount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [checkingAvailability, setCheckingAvailability] = useState(false);
    const [isAvailable, setIsAvailable] = useState<boolean | null>(null);

    // Calculate total amount whenever form data changes
    useEffect(() => {
        if (formData.startDate && formData.endDate) {
            calculateTotalAmount();
        }
    }, [formData.startDate, formData.endDate, formData.startTime, formData.endTime, formData.durationType]);

    // Check availability when dates change
    useEffect(() => {
        if (formData.startDate && formData.endDate && formData.startTime && formData.endTime) {
            checkAvailability();
        }
    }, [formData.startDate, formData.endDate, formData.startTime, formData.endTime]);

    const calculateTotalAmount = () => {
        const startDateTime = new Date(`${formData.startDate}T${formData.startTime}`);
        const endDateTime = new Date(`${formData.endDate}T${formData.endTime}`);

        if (endDateTime <= startDateTime) {
            setTotalAmount(0);
            return;
        }

        const diffTime = endDateTime.getTime() - startDateTime.getTime();
        let amount = 0;

        switch (formData.durationType) {
            case 'hourly':
                const hours = Math.ceil(diffTime / (1000 * 60 * 60));
                amount = hours * space.pricing.hourlyRate;
                break;
            case 'daily':
                const days = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                amount = days * space.pricing.dailyRate;
                break;
            case 'weekly':
                const weeks = Math.ceil(diffTime / (1000 * 60 * 60 * 24 * 7));
                amount = weeks * space.pricing.weeklyRate;
                break;
            case 'monthly':
                const months = Math.ceil(diffTime / (1000 * 60 * 60 * 24 * 30));
                amount = months * space.pricing.monthlyRate;
                break;
        }

        setTotalAmount(amount);
    };

    const checkAvailability = async () => {
        setCheckingAvailability(true);
        setIsAvailable(null);

        try {
            const startDateTime = new Date(`${formData.startDate}T${formData.startTime}`);
            const endDateTime = new Date(`${formData.endDate}T${formData.endTime}`);

            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/bookings/check-availability`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    spaceId: space._id,
                    startDate: startDateTime.toISOString(),
                    endDate: endDateTime.toISOString()
                })
            });

            const data = await response.json();
            setIsAvailable(data.available);
        } catch (error) {
            console.error('Error checking availability:', error);
            setIsAvailable(false);
        } finally {
            setCheckingAvailability(false);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            // Validation
            if (!formData.startDate || !formData.endDate || !formData.startTime || !formData.endTime) {
                throw new Error('Please fill in all required fields');
            }

            if (formData.numberOfGuests > space.capacity) {
                throw new Error(`Number of guests cannot exceed space capacity of ${space.capacity}`);
            }

            if (formData.numberOfGuests < 1) {
                throw new Error('Number of guests must be at least 1');
            }

            if (isAvailable === false) {
                throw new Error('This space is not available for the selected dates and times');
            }

            const startDateTime = new Date(`${formData.startDate}T${formData.startTime}`);
            const endDateTime = new Date(`${formData.endDate}T${formData.endTime}`);

            if (endDateTime <= startDateTime) {
                throw new Error('End date and time must be after start date and time');
            }

            // Create booking
            const bookingData = {
                spaceId: space._id,
                startDate: startDateTime.toISOString(),
                endDate: endDateTime.toISOString(),
                numberOfGuests: formData.numberOfGuests,
                durationType: formData.durationType,
                totalAmount,
                specialRequests: formData.specialRequests,
                contactName: formData.contactName,
                contactPhone: formData.contactPhone,
                contactEmail: formData.contactEmail,
                eventType: formData.eventType
            };

            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/bookings`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(bookingData)
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Failed to create booking');
            }

            const booking = await response.json();
            console.log('Booking created:', booking);

            // TODO: Integrate with Razorpay for payment
            alert('Booking created successfully! Payment integration coming soon.');

            onBookingComplete();
            onClose();
        } catch (error: any) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR'
        }).format(amount);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                    {/* Header */}
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-2xl font-bold text-gray-900">Book {space.name}</h2>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {error && (
                        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
                            <AlertCircle className="w-5 h-5 text-red-500" />
                            <span className="text-red-700">{error}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Date and Time Selection */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    <Calendar className="w-4 h-4 inline mr-2" />
                                    Start Date
                                </label>
                                <input
                                    type="date"
                                    name="startDate"
                                    value={formData.startDate}
                                    onChange={handleInputChange}
                                    min={new Date().toISOString().split('T')[0]}
                                    required
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 bg-white"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    <Calendar className="w-4 h-4 inline mr-2" />
                                    End Date
                                </label>
                                <input
                                    type="date"
                                    name="endDate"
                                    value={formData.endDate}
                                    onChange={handleInputChange}
                                    min={formData.startDate || new Date().toISOString().split('T')[0]}
                                    required
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 bg-white"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    <Clock className="w-4 h-4 inline mr-2" />
                                    Start Time
                                </label>
                                <input
                                    type="time"
                                    name="startTime"
                                    value={formData.startTime}
                                    onChange={handleInputChange}
                                    required
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 bg-white"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    <Clock className="w-4 h-4 inline mr-2" />
                                    End Time
                                </label>
                                <input
                                    type="time"
                                    name="endTime"
                                    value={formData.endTime}
                                    onChange={handleInputChange}
                                    required
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 bg-white"
                                />
                            </div>
                        </div>

                        {/* Duration Type and Guests */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Duration Type
                                </label>
                                <select
                                    name="durationType"
                                    value={formData.durationType}
                                    onChange={handleInputChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 bg-white"
                                >
                                    <option value="hourly">Hourly ({formatCurrency(space.pricing.hourlyRate)}/hr)</option>
                                    <option value="daily">Daily ({formatCurrency(space.pricing.dailyRate)}/day)</option>
                                    <option value="weekly">Weekly ({formatCurrency(space.pricing.weeklyRate)}/week)</option>
                                    <option value="monthly">Monthly ({formatCurrency(space.pricing.monthlyRate)}/month)</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    <Users className="w-4 h-4 inline mr-2" />
                                    Number of Guests
                                </label>
                                <input
                                    type="number"
                                    name="numberOfGuests"
                                    value={formData.numberOfGuests}
                                    onChange={handleInputChange}
                                    min="1"
                                    max={space.capacity}
                                    required
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 bg-white"
                                />
                                <p className="text-xs text-gray-500 mt-1">Max capacity: {space.capacity}</p>
                            </div>
                        </div>

                        {/* Availability Status */}
                        {(checkingAvailability || isAvailable !== null) && (
                            <div className="p-4 rounded-lg border">
                                {checkingAvailability ? (
                                    <div className="flex items-center gap-2 text-blue-600">
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                                        <span>Checking availability...</span>
                                    </div>
                                ) : isAvailable ? (
                                    <div className="flex items-center gap-2 text-green-600">
                                        <CheckCircle className="w-4 h-4" />
                                        <span>Space is available for selected dates and times</span>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2 text-red-600">
                                        <AlertCircle className="w-4 h-4" />
                                        <span>Space is not available for selected dates and times</span>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Contact Information */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Contact Name
                                </label>
                                <input
                                    type="text"
                                    name="contactName"
                                    value={formData.contactName}
                                    onChange={handleInputChange}
                                    required
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 bg-white placeholder-gray-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Phone Number
                                </label>
                                <input
                                    type="tel"
                                    name="contactPhone"
                                    value={formData.contactPhone}
                                    onChange={handleInputChange}
                                    required
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 bg-white placeholder-gray-500"
                                />
                            </div>

                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Email Address
                                </label>
                                <input
                                    type="email"
                                    name="contactEmail"
                                    value={formData.contactEmail}
                                    onChange={handleInputChange}
                                    required
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 bg-white placeholder-gray-500"
                                />
                            </div>
                        </div>

                        {/* Event Type */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Event Type (Optional)
                            </label>
                            <input
                                type="text"
                                name="eventType"
                                value={formData.eventType}
                                onChange={handleInputChange}
                                placeholder="e.g., Corporate Meeting, Birthday Party, Workshop"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 bg-white placeholder-gray-500"
                            />
                        </div>

                        {/* Special Requests */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Special Requests (Optional)
                            </label>
                            <textarea
                                name="specialRequests"
                                value={formData.specialRequests}
                                onChange={handleInputChange}
                                rows={3}
                                placeholder="Any special requirements or requests for your booking..."
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 bg-white placeholder-gray-500"
                            />
                        </div>

                        {/* Pricing Summary */}
                        {totalAmount > 0 && (
                            <div className="bg-gray-50 p-4 rounded-lg">
                                <h3 className="font-semibold text-gray-900 mb-2">Pricing Summary</h3>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-600">Total Amount:</span>
                                    <span className="text-2xl font-bold text-green-600">
                                        {formatCurrency(totalAmount)}
                                    </span>
                                </div>
                            </div>
                        )}

                        {/* Submit Button */}
                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={loading || isAvailable === false || totalAmount === 0}
                                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                            >
                                <CreditCard className="w-5 h-5" />
                                {loading ? 'Creating Booking...' : `Book Now - ${formatCurrency(totalAmount)}`}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
