'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
    ArrowLeft,
    MapPin,
    Users,
    Clock,
    Star,
    Heart,
    Share2,
    Calendar,
    Phone,
    Mail,
    CheckCircle,
    ChevronLeft,
    ChevronRight,
    X
} from 'lucide-react';
import PaymentModal from '../../../components/PaymentModal';
import AvailabilityCalendar from '../../../components/AvailabilityCalendar';

interface Space {
    _id: string;
    name: string;
    description: string;
    type: 'co_working' | 'event_space' | 'meeting_room' | 'third_space';
    capacity: number;
    address: {
        street: string;
        city: string;
        state: string;
        country: string;
        zipCode: string;
        latitude?: number;
        longitude?: number;
    };
    pricingRules: Array<{
        type: 'free' | 'hourly' | 'daily' | 'monthly_pass';
        price: number;
        peakMultiplier?: number;
        offPeakMultiplier?: number;
        peakHours?: string[];
        minimumBookingHours?: number;
        maximumBookingHours?: number;
    }>;
    amenities: string[];
    images: string[];
    isActive: boolean;
    isAvailable: boolean;
    averageRating?: number;
    totalBookings: number;
    tags?: string[];
    operatingHours?: {
        monday: { open: string; close: string };
        tuesday: { open: string; close: string };
        wednesday: { open: string; close: string };
        thursday: { open: string; close: string };
        friday: { open: string; close: string };
        saturday: { open: string; close: string };
        sunday: { open: string; close: string };
    };
    createdAt: string;
    updatedAt: string;
}

const AMENITY_ICONS: { [key: string]: string } = {
    'WiFi': '📶',
    'Coffee': '☕',
    'Projector': '📽️',
    'Whiteboard': '📋',
    'Air Conditioning': '❄️',
    'Parking': '🅿️',
    'Kitchen': '🍽️',
    'Sound System': '🔊',
    'Printer': '🖨️',
    'Reception': '🏢',
    'Security': '🔒',
    'Elevator': '🛗'
};

export default function SpaceDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const [space, setSpace] = useState<Space | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedImageIndex, setSelectedImageIndex] = useState(0);
    const [showImageModal, setShowImageModal] = useState(false);
    const [isFavorite, setIsFavorite] = useState(false);
    const [selectedDuration, setSelectedDuration] = useState<'hourly' | 'daily' | 'monthly'>('hourly');
    const [bookingHours, setBookingHours] = useState(1);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [bookingDates, setBookingDates] = useState<{ startTime: Date; endTime: Date }[]>([]);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [selectedTimeSlot, setSelectedTimeSlot] = useState<string | null>(null);

    useEffect(() => {
        if (params.id) {
            fetchSpace(params.id as string);
        }
        // Check authentication status
        const token = localStorage.getItem('token');
        setIsAuthenticated(!!token);
    }, [params.id]);

    const fetchSpace = async (id: string) => {
        try {
            setLoading(true);
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4001'}/spaces/${id}`);

            if (response.ok) {
                const data = await response.json();
                setSpace(data);
            } else {
                setError('Space not found');
            }
        } catch (error) {
            console.error('Error fetching space:', error);
            setError('Failed to load space details');
        } finally {
            setLoading(false);
        }
    };

    const handleBookNow = () => {
        if (!isAuthenticated) {
            router.push('/auth/login');
            return;
        }

        if (!space) return;

        if (!selectedDate || !selectedTimeSlot) {
            alert('Please select a date and time slot');
            return;
        }

        // Create booking dates based on selected date and time slot
        const [startTime, endTime] = selectedTimeSlot.split(' - ');
        const [startHour, startMinute] = startTime.split(':').map(Number);
        const [endHour, endMinute] = endTime.split(':').map(Number);

        const bookingStart = new Date(selectedDate);
        bookingStart.setHours(startHour, startMinute, 0, 0);

        const bookingEnd = new Date(selectedDate);
        bookingEnd.setHours(endHour, endMinute, 0, 0);

        setBookingDates([{ startTime: bookingStart, endTime: bookingEnd }]);
        setShowPaymentModal(true);
    };

    const handlePaymentSuccess = (paymentDetails: any) => {
        console.log('Payment successful:', paymentDetails);
        setShowPaymentModal(false);

        // Show success message
        alert('Booking confirmed! Your payment was successful.');

        // Reset selected date and time slot
        setSelectedDate(null);
        setSelectedTimeSlot(null);

        // Refresh the space data to update availability
        if (params.id) {
            fetchSpace(params.id as string);
        }
    };

    const handlePaymentFailure = (error: any) => {
        console.error('Payment failed:', error);
        // Payment modal will handle the error display
    };

    const formatSpaceType = (type: string): string => {
        return type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
    };

    const calculatePrice = (space: Space): { price: number; unit: string; info: string } => {
        const rules = space.pricingRules || [];

        // Check for free spaces
        const freeRule = rules.find(rule => rule.type === 'free');
        if (freeRule) return { price: 0, unit: '', info: 'Free to use' };

        let rule;
        let multiplier = 1;

        if (selectedDuration === 'hourly') {
            rule = rules.find(r => r.type === 'hourly');
            multiplier = bookingHours;
        } else if (selectedDuration === 'daily') {
            rule = rules.find(r => r.type === 'daily');
        } else if (selectedDuration === 'monthly') {
            rule = rules.find(r => r.type === 'monthly_pass');
        }

        if (rule) {
            return {
                price: rule.price * multiplier,
                unit: selectedDuration === 'hourly' ? `/hr` : selectedDuration === 'daily' ? `/day` : `/month`,
                info: selectedDuration === 'hourly' ? `for ${bookingHours} hour${bookingHours > 1 ? 's' : ''}` : ''
            };
        }

        return { price: 0, unit: '', info: 'Contact for pricing' };
    };

    const toggleFavorite = () => {
        // TODO: Implement favorite functionality with backend
        setIsFavorite(!isFavorite);
    };

    const shareSpace = async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: space?.name,
                    text: space?.description,
                    url: window.location.href,
                });
            } catch (error) {
                console.log('Error sharing:', error);
            }
        } else {
            // Fallback: Copy to clipboard
            navigator.clipboard.writeText(window.location.href);
            alert('Link copied to clipboard!');
        }
    };

    const nextImage = () => {
        if (space && space.images.length > 0) {
            setSelectedImageIndex((prev) => (prev + 1) % space.images.length);
        }
    };

    const prevImage = () => {
        if (space && space.images.length > 0) {
            setSelectedImageIndex((prev) => (prev - 1 + space.images.length) % space.images.length);
        }
    };

    const formatOperatingHours = (hours: any) => {
        if (!hours) return 'Contact for hours';

        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
        const displayDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

        const formattedHours = days.map((day, index) => {
            const dayHours = hours[day];
            if (dayHours && dayHours.open && dayHours.close) {
                return `${displayDays[index]}: ${dayHours.open} - ${dayHours.close}`;
            }
            return `${displayDays[index]}: Closed`;
        });

        return formattedHours;
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (error || !space) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Space Not Found</h2>
                    <p className="text-gray-600 mb-6">{error || 'The space you are looking for does not exist.'}</p>
                    <button
                        onClick={() => router.push('/spaces')}
                        className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                        Back to Spaces
                    </button>
                </div>
            </div>
        );
    }

    const priceInfo = calculatePrice(space);

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <div className="bg-white shadow-sm sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <div className="flex items-center justify-between">
                        <button
                            onClick={() => router.back()}
                            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
                        >
                            <ArrowLeft size={20} />
                            Back
                        </button>

                        <div className="flex items-center gap-3">
                            <button
                                onClick={toggleFavorite}
                                className="p-2 rounded-full hover:bg-gray-100 transition-colors"
                            >
                                <Heart
                                    size={20}
                                    className={isFavorite ? 'text-red-500 fill-current' : 'text-gray-400'}
                                />
                            </button>
                            <button
                                onClick={shareSpace}
                                className="p-2 rounded-full hover:bg-gray-100 transition-colors"
                            >
                                <Share2 size={20} className="text-gray-400" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                    {/* Left Column - Details */}
                    <div className="lg:col-span-2 space-y-8">

                        {/* Image Gallery */}
                        <div className="relative">
                            {space.images.length > 0 ? (
                                <div className="relative h-96 bg-gray-200 rounded-xl overflow-hidden">
                                    <img
                                        src={space.images[selectedImageIndex]}
                                        alt={space.name}
                                        className="w-full h-full object-cover cursor-pointer"
                                        onClick={() => setShowImageModal(true)}
                                    />

                                    {space.images.length > 1 && (
                                        <>
                                            <button
                                                onClick={prevImage}
                                                className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white bg-opacity-80 p-2 rounded-full hover:bg-opacity-100 transition-all"
                                            >
                                                <ChevronLeft size={20} />
                                            </button>
                                            <button
                                                onClick={nextImage}
                                                className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white bg-opacity-80 p-2 rounded-full hover:bg-opacity-100 transition-all"
                                            >
                                                <ChevronRight size={20} />
                                            </button>

                                            {/* Image Indicators */}
                                            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-2">
                                                {space.images.map((_, index) => (
                                                    <button
                                                        key={index}
                                                        onClick={() => setSelectedImageIndex(index)}
                                                        className={`w-2 h-2 rounded-full transition-all ${index === selectedImageIndex
                                                            ? 'bg-white'
                                                            : 'bg-white bg-opacity-50'
                                                            }`}
                                                    />
                                                ))}
                                            </div>
                                        </>
                                    )}

                                    {/* Availability Badge */}
                                    <div className="absolute top-4 left-4">
                                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${space.isAvailable
                                            ? 'bg-green-500 text-white'
                                            : 'bg-red-500 text-white'
                                            }`}>
                                            {space.isAvailable ? 'Available' : 'Not Available'}
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <div className="h-96 bg-gradient-to-br from-blue-100 to-blue-200 rounded-xl flex items-center justify-center">
                                    <span className="text-blue-600 font-medium text-4xl">{space.name.charAt(0)}</span>
                                </div>
                            )}

                            {/* Thumbnail Strip */}
                            {space.images.length > 1 && (
                                <div className="flex gap-2 mt-4 overflow-x-auto">
                                    {space.images.map((image, index) => (
                                        <button
                                            key={index}
                                            onClick={() => setSelectedImageIndex(index)}
                                            className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${index === selectedImageIndex
                                                ? 'border-blue-500'
                                                : 'border-gray-200 hover:border-gray-300'
                                                }`}
                                        >
                                            <img
                                                src={image}
                                                alt={`${space.name} ${index + 1}`}
                                                className="w-full h-full object-cover"
                                            />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Space Info */}
                        <div className="bg-white rounded-xl p-6 shadow-sm">
                            <div className="flex items-start justify-between mb-4">
                                <div>
                                    <span className="inline-block px-3 py-1 bg-blue-100 text-blue-700 text-sm rounded-full mb-2">
                                        {formatSpaceType(space.type)}
                                    </span>
                                    <h1 className="text-3xl font-bold text-gray-900 mb-2">{space.name}</h1>
                                    <div className="flex items-center gap-4 text-gray-600">
                                        <div className="flex items-center gap-1">
                                            <MapPin size={16} />
                                            <span>{space.address.city}, {space.address.state}</span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <Users size={16} />
                                            <span>Up to {space.capacity} people</span>
                                        </div>
                                        {space.averageRating && (
                                            <div className="flex items-center gap-1">
                                                <Star className="text-yellow-400 fill-current" size={16} />
                                                <span>{space.averageRating.toFixed(1)}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <p className="text-gray-700 leading-relaxed">{space.description}</p>

                            {/* Stats */}
                            <div className="flex items-center gap-6 mt-6 pt-6 border-t border-gray-100">
                                <div className="text-center">
                                    <div className="text-2xl font-bold text-gray-900">{space.totalBookings}</div>
                                    <div className="text-sm text-gray-600">Total Bookings</div>
                                </div>
                                {space.averageRating && (
                                    <div className="text-center">
                                        <div className="text-2xl font-bold text-gray-900">{space.averageRating.toFixed(1)}</div>
                                        <div className="text-sm text-gray-600">Rating</div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Amenities */}
                        {space.amenities.length > 0 && (
                            <div className="bg-white rounded-xl p-6 shadow-sm">
                                <h2 className="text-xl font-semibold text-gray-900 mb-4">Amenities</h2>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                    {space.amenities.map((amenity, index) => (
                                        <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                            <span className="text-xl">{AMENITY_ICONS[amenity] || '✓'}</span>
                                            <span className="text-gray-700">{amenity}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Operating Hours */}
                        {space.operatingHours && (
                            <div className="bg-white rounded-xl p-6 shadow-sm">
                                <h2 className="text-xl font-semibold text-gray-900 mb-4">Operating Hours</h2>
                                <div className="space-y-2">
                                    {Object.entries(space.operatingHours).map(([day, hours]) => (
                                        <div key={day} className="flex justify-between items-center">
                                            <span className="text-gray-700 capitalize">{day}</span>
                                            <span className="text-gray-900">
                                                {hours.open && hours.close
                                                    ? `${hours.open} - ${hours.close}`
                                                    : 'Closed'
                                                }
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Location */}
                        <div className="bg-white rounded-xl p-6 shadow-sm">
                            <h2 className="text-xl font-semibold text-gray-900 mb-4">Location</h2>
                            <div className="space-y-2">
                                <p className="text-gray-700">{space.address.street}</p>
                                <p className="text-gray-700">
                                    {space.address.city}, {space.address.state} {space.address.zipCode}
                                </p>
                                <p className="text-gray-700">{space.address.country}</p>
                            </div>

                            {/* Map placeholder */}
                            <div className="mt-4 h-48 bg-gray-100 rounded-lg flex items-center justify-center">
                                <div className="text-center text-gray-500">
                                    <MapPin size={32} className="mx-auto mb-2" />
                                    <p>Map integration coming soon</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column - Booking Card */}
                    <div className="lg:col-span-1">
                        <div className="bg-white rounded-xl p-6 shadow-sm sticky top-24">
                            <div className="mb-6">
                                <div className="text-3xl font-bold text-gray-900">
                                    {priceInfo.price > 0 ? `₹${priceInfo.price}` : priceInfo.info}
                                    {priceInfo.unit && <span className="text-lg text-gray-600">{priceInfo.unit}</span>}
                                </div>
                                {priceInfo.info && priceInfo.price > 0 && (
                                    <p className="text-sm text-gray-600">{priceInfo.info}</p>
                                )}
                            </div>

                            {/* Pricing Calculator */}
                            {space.pricingRules.some(rule => rule.type !== 'free') && (
                                <div className="mb-6">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Duration
                                    </label>
                                    <div className="grid grid-cols-3 gap-2 mb-4">
                                        {['hourly', 'daily', 'monthly'].map((duration) => (
                                            <button
                                                key={duration}
                                                onClick={() => setSelectedDuration(duration as any)}
                                                className={`px-3 py-2 text-sm rounded-lg transition-colors ${selectedDuration === duration
                                                    ? 'bg-blue-600 text-white'
                                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                                    }`}
                                            >
                                                {duration.charAt(0).toUpperCase() + duration.slice(1)}
                                            </button>
                                        ))}
                                    </div>

                                    {selectedDuration === 'hourly' && (
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Hours
                                            </label>
                                            <div className="flex items-center gap-3">
                                                <button
                                                    onClick={() => setBookingHours(Math.max(1, bookingHours - 1))}
                                                    className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                                                >
                                                    -
                                                </button>
                                                <span className="font-medium">{bookingHours}</span>
                                                <button
                                                    onClick={() => setBookingHours(bookingHours + 1)}
                                                    className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Availability Calendar */}
                            <div className="mb-6">
                                <h3 className="text-lg font-medium text-gray-900 mb-4">Select Date & Time</h3>
                                <AvailabilityCalendar
                                    spaceId={space._id}
                                    spaceCapacity={space.capacity}
                                    onDateSelect={setSelectedDate}
                                    onTimeSlotSelect={(date: Date, timeSlot: string) => {
                                        setSelectedDate(date);
                                        setSelectedTimeSlot(timeSlot);
                                    }}
                                    selectedDate={selectedDate || undefined}
                                    selectedTimeSlot={selectedTimeSlot || undefined}
                                />
                            </div>

                            {/* Book Now Button */}
                            <button
                                onClick={handleBookNow}
                                disabled={!space.isAvailable || !selectedDate || !selectedTimeSlot}
                                className={`w-full py-3 px-4 rounded-lg text-white font-semibold transition-colors ${space.isAvailable && selectedDate && selectedTimeSlot
                                    ? 'bg-blue-600 hover:bg-blue-700'
                                    : 'bg-gray-400 cursor-not-allowed'
                                    }`}
                            >
                                {!selectedDate || !selectedTimeSlot
                                    ? 'Select Date & Time'
                                    : space.isAvailable
                                        ? 'Book Now'
                                        : 'Not Available'
                                }
                            </button>

                            {!isAuthenticated && (
                                <p className="text-sm text-gray-500 text-center mt-2">
                                    <button
                                        onClick={() => router.push('/auth/login')}
                                        className="text-blue-600 hover:underline"
                                    >
                                        Sign in
                                    </button> to book this space
                                </p>
                            )}

                            <div className="mt-4 pt-4 border-t border-gray-100">
                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                    <CheckCircle size={16} className="text-green-500" />
                                    <span>Free cancellation up to 24 hours</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-gray-600 mt-2">
                                    <CheckCircle size={16} className="text-green-500" />
                                    <span>Instant booking confirmation</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Image Modal */}
            {showImageModal && space.images.length > 0 && (
                <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center">
                    <div className="relative max-w-4xl max-h-full p-4">
                        <button
                            onClick={() => setShowImageModal(false)}
                            className="absolute top-4 right-4 text-white p-2 hover:bg-white hover:bg-opacity-20 rounded-full transition-colors z-10"
                        >
                            <X size={24} />
                        </button>

                        <img
                            src={space.images[selectedImageIndex]}
                            alt={space.name}
                            className="max-w-full max-h-full object-contain"
                        />

                        {space.images.length > 1 && (
                            <>
                                <button
                                    onClick={prevImage}
                                    className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white p-2 hover:bg-white hover:bg-opacity-20 rounded-full transition-colors"
                                >
                                    <ChevronLeft size={32} />
                                </button>
                                <button
                                    onClick={nextImage}
                                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-white p-2 hover:bg-white hover:bg-opacity-20 rounded-full transition-colors"
                                >
                                    <ChevronRight size={32} />
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Payment Modal */}
            {showPaymentModal && space && (
                <PaymentModal
                    isOpen={showPaymentModal}
                    onClose={() => setShowPaymentModal(false)}
                    spaceId={space._id}
                    spaceName={space.name}
                    amount={calculatePrice(space).price * bookingHours}
                    bookingDates={bookingDates}
                    onPaymentSuccess={handlePaymentSuccess}
                    onPaymentFailure={handlePaymentFailure}
                />
            )}
        </div>
    );
}
