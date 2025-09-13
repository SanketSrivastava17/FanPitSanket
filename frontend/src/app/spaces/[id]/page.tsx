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
    Wifi,
    Car,
    Calendar,
    Phone,
    Mail,
    CheckCircle
} from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import BookingForm from '../../../components/BookingForm';

interface Space {
    _id: string;
    name: string;
    description: string;
    spaceType: string;
    capacity: number;
    location: {
        address: string;
        city: string;
        state: string;
        pincode: string;
        coordinates?: {
            latitude: number;
            longitude: number;
        };
    };
    pricing: {
        hourlyRate: number;
        dailyRate: number;
        weeklyRate: number;
        monthlyRate: number;
    };
    amenities: string[];
    availableHours: {
        start: string;
        end: string;
    };
    images: string[];
    isActive: boolean;
    ownerId: string;
    owner?: {
        name: string;
        email: string;
        phone?: string;
    };
    rating?: number;
    reviewCount?: number;
    createdAt: string;
}

export default function SpaceDetailPage() {
    const params = useParams();
    const router = useRouter();
    const { user } = useAuth();
    const spaceId = params.id as string;

    const [space, setSpace] = useState<Space | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [isFavorite, setIsFavorite] = useState(false);
    const [selectedImageIndex, setSelectedImageIndex] = useState(0);
    const [showBookingForm, setShowBookingForm] = useState(false);

    useEffect(() => {
        const fetchSpace = async () => {
            try {
                const response = await fetch(`http://localhost:4002/spaces/${spaceId}`);

                if (response.ok) {
                    const spaceData = await response.json();
                    setSpace(spaceData);
                } else {
                    setError('Space not found');
                }
            } catch (err) {
                setError('Failed to load space details');
                console.error('Error fetching space:', err);
            } finally {
                setLoading(false);
            }
        };

        if (spaceId) {
            fetchSpace();
        }
    }, [spaceId]);

    const handleBookNow = () => {
        if (!user) {
            router.push('/auth/login?redirect=' + encodeURIComponent(`/spaces/${spaceId}`));
            return;
        }
        setShowBookingForm(true);
    };

    const handleBookingComplete = () => {
        // Refresh space data or show success message
        // TODO: Add success notification
        console.log('Booking completed successfully');
    };

    const toggleFavorite = () => {
        setIsFavorite(!isFavorite);
        // TODO: Implement favorite functionality with backend
    };

    const handleShare = () => {
        if (navigator.share) {
            navigator.share({
                title: space?.name,
                text: space?.description,
                url: window.location.href,
            });
        } else {
            navigator.clipboard.writeText(window.location.href);
            alert('Link copied to clipboard!');
        }
    };

    const formatPricing = (pricing: Space['pricing']) => {
        const rates = [];
        if (pricing.hourlyRate > 0) rates.push(`₹${pricing.hourlyRate}/hour`);
        if (pricing.dailyRate > 0) rates.push(`₹${pricing.dailyRate}/day`);
        if (pricing.weeklyRate > 0) rates.push(`₹${pricing.weeklyRate}/week`);
        if (pricing.monthlyRate > 0) rates.push(`₹${pricing.monthlyRate}/month`);
        return rates.length > 0 ? rates : ['Contact for pricing'];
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
                    <h1 className="text-2xl font-bold text-gray-900 mb-4">Space Not Found</h1>
                    <p className="text-gray-600 mb-6">{error || 'The space you are looking for does not exist.'}</p>
                    <button
                        onClick={() => router.push('/spaces')}
                        className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                    >
                        Browse Spaces
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <div className="bg-white shadow-sm border-b">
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
                                onClick={handleShare}
                                className="p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100 transition-colors"
                            >
                                <Share2 size={20} />
                            </button>
                            <button
                                onClick={toggleFavorite}
                                className="p-2 text-gray-600 hover:text-red-500 rounded-lg hover:bg-gray-100 transition-colors"
                            >
                                <Heart
                                    size={20}
                                    className={isFavorite ? 'text-red-500 fill-current' : ''}
                                />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Main Content */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Images */}
                        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
                            <div className="aspect-video bg-gray-200 relative">
                                {space.images.length > 0 ? (
                                    <div className="w-full h-full bg-gray-300 flex items-center justify-center">
                                        <span className="text-gray-500">Image {selectedImageIndex + 1}</span>
                                    </div>
                                ) : (
                                    <div className="w-full h-full bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center">
                                        <span className="text-blue-600 font-medium text-4xl">{space.name.charAt(0)}</span>
                                    </div>
                                )}
                            </div>

                            {/* Image Thumbnails */}
                            {space.images.length > 1 && (
                                <div className="p-4 flex gap-2 overflow-x-auto">
                                    {space.images.map((_, index) => (
                                        <button
                                            key={index}
                                            onClick={() => setSelectedImageIndex(index)}
                                            className={`flex-shrink-0 w-16 h-16 bg-gray-200 rounded border-2 transition-colors ${selectedImageIndex === index ? 'border-blue-500' : 'border-transparent'
                                                }`}
                                        >
                                            <span className="text-xs text-gray-500">{index + 1}</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Basic Info */}
                        <div className="bg-white rounded-lg shadow-sm p-6">
                            <div className="flex items-start justify-between mb-4">
                                <div>
                                    <h1 className="text-3xl font-bold text-gray-900 mb-2">{space.name}</h1>
                                    <div className="flex items-center gap-2 text-gray-600 mb-2">
                                        <MapPin size={16} />
                                        <span>{space.location.address}, {space.location.city}, {space.location.state}</span>
                                    </div>
                                    <span className="inline-block px-3 py-1 bg-blue-100 text-blue-800 text-sm font-medium rounded-full">
                                        {space.spaceType.replace('_', ' ').toUpperCase()}
                                    </span>
                                </div>

                                {space.rating && (
                                    <div className="flex items-center gap-1">
                                        <Star className="w-5 h-5 text-yellow-400 fill-current" />
                                        <span className="font-semibold">{space.rating}</span>
                                        {space.reviewCount && (
                                            <span className="text-gray-500">({space.reviewCount} reviews)</span>
                                        )}
                                    </div>
                                )}
                            </div>

                            <p className="text-gray-700 leading-relaxed">{space.description}</p>
                        </div>

                        {/* Space Details */}
                        <div className="bg-white rounded-lg shadow-sm p-6">
                            <h2 className="text-xl font-semibold text-gray-900 mb-4">Space Details</h2>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="flex items-center gap-3">
                                    <Users className="w-6 h-6 text-blue-500" />
                                    <div>
                                        <div className="font-medium text-gray-900">Capacity</div>
                                        <div className="text-gray-600">Up to {space.capacity} people</div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3">
                                    <Clock className="w-6 h-6 text-green-500" />
                                    <div>
                                        <div className="font-medium text-gray-900">Available Hours</div>
                                        <div className="text-gray-600">{space.availableHours.start} - {space.availableHours.end}</div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3">
                                    <CheckCircle className="w-6 h-6 text-green-500" />
                                    <div>
                                        <div className="font-medium text-gray-900">Status</div>
                                        <div className="text-green-600">Available</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Amenities */}
                        {space.amenities.length > 0 && (
                            <div className="bg-white rounded-lg shadow-sm p-6">
                                <h2 className="text-xl font-semibold text-gray-900 mb-4">Amenities</h2>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                    {space.amenities.map((amenity, index) => (
                                        <div key={index} className="flex items-center gap-2">
                                            <CheckCircle className="w-4 h-4 text-green-500" />
                                            <span className="text-gray-700">{amenity}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Location Map Placeholder */}
                        <div className="bg-white rounded-lg shadow-sm p-6">
                            <h2 className="text-xl font-semibold text-gray-900 mb-4">Location</h2>
                            <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
                                <div className="text-center">
                                    <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                                    <p className="text-gray-500">Interactive map coming soon</p>
                                    <p className="text-sm text-gray-400 mt-1">{space.location.address}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Sidebar */}
                    <div className="lg:col-span-1">
                        <div className="sticky top-6 space-y-6">
                            {/* Pricing & Book */}
                            <div className="bg-white rounded-lg shadow-sm p-6">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4">Pricing</h3>

                                <div className="space-y-3 mb-6">
                                    {formatPricing(space.pricing).map((rate, index) => (
                                        <div key={index} className="flex justify-between items-center">
                                            <span className="text-gray-600">{rate.split('/')[1] || 'Rate'}</span>
                                            <span className="font-semibold text-gray-900">{rate}</span>
                                        </div>
                                    ))}
                                </div>

                                <button
                                    onClick={handleBookNow}
                                    className="w-full px-6 py-3 bg-blue-500 text-white font-medium rounded-lg hover:bg-blue-600 transition-colors"
                                >
                                    <Calendar className="w-5 h-5 inline mr-2" />
                                    Book Now
                                </button>

                                {!user && (
                                    <p className="text-sm text-gray-500 text-center mt-2">
                                        <a href="/auth/login" className="text-blue-500 hover:underline">Sign in</a> to book this space
                                    </p>
                                )}
                            </div>

                            {/* Host Info */}
                            {space.owner && (
                                <div className="bg-white rounded-lg shadow-sm p-6">
                                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Hosted by</h3>

                                    <div className="flex items-center gap-3 mb-4">
                                        <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                                            <span className="font-medium text-gray-600">
                                                {space.owner.name.charAt(0).toUpperCase()}
                                            </span>
                                        </div>
                                        <div>
                                            <div className="font-medium text-gray-900">{space.owner.name}</div>
                                            <div className="text-sm text-gray-500">Space Owner</div>
                                        </div>
                                    </div>

                                    <div className="space-y-2 text-sm">
                                        <div className="flex items-center gap-2">
                                            <Mail className="w-4 h-4 text-gray-400" />
                                            <span className="text-gray-600">{space.owner.email}</span>
                                        </div>
                                        {space.owner.phone && (
                                            <div className="flex items-center gap-2">
                                                <Phone className="w-4 h-4 text-gray-400" />
                                                <span className="text-gray-600">{space.owner.phone}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Quick Stats */}
                            <div className="bg-white rounded-lg shadow-sm p-6">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Info</h3>

                                <div className="space-y-4">
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Space Type</span>
                                        <span className="font-medium">{space.spaceType.replace('_', ' ')}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Max Capacity</span>
                                        <span className="font-medium">{space.capacity} people</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Availability</span>
                                        <span className="font-medium text-green-600">Available</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Listed</span>
                                        <span className="font-medium">
                                            {new Date(space.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Booking Form Modal */}
            {showBookingForm && space && (
                <BookingForm
                    space={space}
                    onClose={() => setShowBookingForm(false)}
                    onBookingComplete={handleBookingComplete}
                />
            )}
        </div>
    );
}
