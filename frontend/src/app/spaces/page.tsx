'use client';

import { useState, useEffect } from 'react';
import { Search, Filter, MapPin, Users, Clock, Star, Heart, X, ChevronDown } from 'lucide-react';
import Link from 'next/link';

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

interface SpacesResponse {
    spaces: Space[];
    totalCount: number;
    totalPages: number;
    currentPage: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}

const SPACE_TYPES = [
    { value: '', label: 'All Types' },
    { value: 'co_working', label: 'Co-working Space' },
    { value: 'event_space', label: 'Event Space' },
    { value: 'meeting_room', label: 'Meeting Room' },
    { value: 'third_space', label: 'Third Space' }
];

const PRICE_RANGES = [
    { value: '', label: 'Any Price' },
    { value: '0-500', label: 'Under ₹500/hour' },
    { value: '500-1000', label: '₹500 - ₹1000/hour' },
    { value: '1000-2000', label: '₹1000 - ₹2000/hour' },
    { value: '2000+', label: 'Above ₹2000/hour' }
];

export default function SpacesPage() {
    const [spacesData, setSpacesData] = useState<SpacesResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedType, setSelectedType] = useState('');
    const [selectedPriceRange, setSelectedPriceRange] = useState('');
    const [selectedCity, setSelectedCity] = useState('');
    const [minCapacity, setMinCapacity] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [favorites, setFavorites] = useState<string[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [sortBy, setSortBy] = useState('createdAt');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

    // Build API query parameters
    const buildApiQuery = (page: number = currentPage) => {
        const params = new URLSearchParams();

        if (selectedType) params.append('type', selectedType);
        if (selectedCity) params.append('city', selectedCity);
        if (minCapacity) params.append('minCapacity', minCapacity);
        if (selectedPriceRange) {
            const [min, max] = selectedPriceRange.split('-');
            if (min && min !== '') params.append('minPrice', min);
            if (max && max !== '' && max !== '+') params.append('maxPrice', max);
        }

        params.append('page', page.toString());
        params.append('limit', '12');
        params.append('sortBy', sortBy);
        params.append('sortOrder', sortOrder);

        return params.toString();
    };

    // Fetch spaces with API
    const fetchSpaces = async (page: number = currentPage) => {
        try {
            setLoading(true);
            const query = buildApiQuery(page);
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4001'}/spaces?${query}`);

            if (response.ok) {
                const data = await response.json();
                setSpacesData(data);
                setCurrentPage(page);
            } else {
                console.error('Error fetching spaces:', response.statusText);
            }
        } catch (error) {
            console.error('Error fetching spaces:', error);
        } finally {
            setLoading(false);
        }
    };

    // Search spaces with API
    const searchSpaces = async (searchTerm: string) => {
        if (!searchTerm.trim()) {
            fetchSpaces(1);
            return;
        }

        try {
            setLoading(true);
            const query = buildApiQuery(1);
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4001'}/spaces/search?q=${encodeURIComponent(searchTerm)}&${query}`);

            if (response.ok) {
                const spaces = await response.json();
                setSpacesData({
                    spaces,
                    totalCount: spaces.length,
                    totalPages: 1,
                    currentPage: 1,
                    hasNextPage: false,
                    hasPrevPage: false
                });
            }
        } catch (error) {
            console.error('Error searching spaces:', error);
        } finally {
            setLoading(false);
        }
    };

    // Initial fetch
    useEffect(() => {
        fetchSpaces(1);
    }, [selectedType, selectedPriceRange, selectedCity, minCapacity, sortBy, sortOrder]);

    // Handle search with debounce
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (searchQuery) {
                searchSpaces(searchQuery);
            } else {
                fetchSpaces(1);
            }
        }, 500);

        return () => clearTimeout(timeoutId);
    }, [searchQuery]);

    // Get unique cities for filter
    const uniqueCities = spacesData?.spaces ?
        [...new Set(spacesData.spaces.map(space => space.address.city))] : [];

    // Get minimum hourly price for a space
    const getMinPrice = (space: Space): number => {
        const hourlyRules = space.pricingRules.filter(rule => rule.type === 'hourly');
        if (hourlyRules.length === 0) return 0;
        return Math.min(...hourlyRules.map(rule => rule.price));
    };

    const toggleFavorite = (spaceId: string) => {
        // TODO: Implement favorite functionality with backend
        setFavorites(prev =>
            prev.includes(spaceId)
                ? prev.filter(id => id !== spaceId)
                : [...prev, spaceId]
        );
    };

    // Format price display
    const formatPrice = (space: Space): string => {
        const hourlyRules = space.pricingRules.filter(rule => rule.type === 'hourly');
        const dailyRules = space.pricingRules.filter(rule => rule.type === 'daily');
        const freeRules = space.pricingRules.filter(rule => rule.type === 'free');

        if (freeRules.length > 0) return 'Free';
        if (hourlyRules.length > 0) {
            const minPrice = Math.min(...hourlyRules.map(rule => rule.price));
            return `₹${minPrice}/hour`;
        }
        if (dailyRules.length > 0) {
            const minPrice = Math.min(...dailyRules.map(rule => rule.price));
            return `₹${minPrice}/day`;
        }
        return 'Contact for pricing';
    };

    // Format space type for display
    const formatSpaceType = (type: string): string => {
        return type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    const spaces = spacesData?.spaces || [];
    const totalCount = spacesData?.totalCount || 0;

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <div className="bg-white shadow-sm border-b">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">Find Spaces</h1>
                            <p className="text-gray-600 mt-1">Discover the perfect space for your needs</p>
                        </div>

                        {/* Search Bar */}
                        <div className="flex-1 max-w-2xl">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                                <input
                                    type="text"
                                    placeholder="Search spaces, locations, amenities..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white placeholder-gray-500"
                                />
                            </div>
                        </div>

                        {/* Filter Toggle */}
                        <button
                            onClick={() => setShowFilters(!showFilters)}
                            className="flex items-center gap-2 px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                            <Filter size={20} />
                            Filters
                        </button>
                    </div>

                    {/* Filters Panel */}
                    {showFilters && (
                        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Space Type
                                    </label>
                                    <select
                                        value={selectedType}
                                        onChange={(e) => setSelectedType(e.target.value)}
                                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white"
                                    >
                                        {SPACE_TYPES.map(type => (
                                            <option key={type.value} value={type.value}>
                                                {type.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        City
                                    </label>
                                    <select
                                        value={selectedCity}
                                        onChange={(e) => setSelectedCity(e.target.value)}
                                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white"
                                    >
                                        <option value="">All Cities</option>
                                        {uniqueCities.map(city => (
                                            <option key={city} value={city}>
                                                {city}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Price Range
                                    </label>
                                    <select
                                        value={selectedPriceRange}
                                        onChange={(e) => setSelectedPriceRange(e.target.value)}
                                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white"
                                    >
                                        {PRICE_RANGES.map(range => (
                                            <option key={range.value} value={range.value}>
                                                {range.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Min Capacity
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        placeholder="Any"
                                        value={minCapacity}
                                        onChange={(e) => setMinCapacity(e.target.value)}
                                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white placeholder-gray-500"
                                    />
                                </div>

                                <div className="flex items-end">
                                    <button
                                        onClick={() => {
                                            setSearchQuery('');
                                            setSelectedType('');
                                            setSelectedPriceRange('');
                                            setSelectedCity('');
                                            setMinCapacity('');
                                        }}
                                        className="w-full px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                                    >
                                        Clear All
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Results Count and Sort */}
                    <div className="mt-4 flex items-center justify-between">
                        <div className="text-sm text-gray-600">
                            {totalCount} space{totalCount !== 1 ? 's' : ''} found
                        </div>
                        <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600">Sort by:</label>
                            <select
                                value={`${sortBy}-${sortOrder}`}
                                onChange={(e) => {
                                    const [newSortBy, newSortOrder] = e.target.value.split('-');
                                    setSortBy(newSortBy);
                                    setSortOrder(newSortOrder as 'asc' | 'desc');
                                }}
                                className="text-sm border border-gray-300 rounded px-2 py-1 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            >
                                <option value="createdAt-desc">Newest First</option>
                                <option value="createdAt-asc">Oldest First</option>
                                <option value="totalBookings-desc">Most Popular</option>
                                <option value="capacity-asc">Smallest First</option>
                                <option value="capacity-desc">Largest First</option>
                            </select>
                        </div>
                    </div>
                </div>
            </div>

            {/* Spaces Grid */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {spaces.length === 0 ? (
                    <div className="text-center py-12">
                        <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Search className="w-12 h-12 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-medium text-gray-900 mb-2">No spaces found</h3>
                        <p className="text-gray-600">Try adjusting your search criteria or filters</p>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                            {spaces.map((space: Space) => (
                                <Link key={space._id} href={`/spaces/${space._id}`} className="block">
                                    <div className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow cursor-pointer">
                                        {/* Image */}
                                        <div className="relative h-48 bg-gray-200 rounded-t-lg">
                                            {space.images.length > 0 && !space.images[0].startsWith('placeholder-') ? (
                                                <img
                                                    src={space.images[0]}
                                                    alt={space.name}
                                                    className="w-full h-full object-cover rounded-t-lg"
                                                    onError={(e) => {
                                                        const target = e.target as HTMLImageElement;
                                                        target.style.display = 'none';
                                                        target.nextElementSibling?.classList.remove('hidden');
                                                    }}
                                                />
                                            ) : null}
                                            <div className={`w-full h-full bg-gradient-to-br from-blue-100 to-blue-200 rounded-t-lg flex items-center justify-center ${space.images.length > 0 && !space.images[0].startsWith('placeholder-') ? 'hidden' : ''}`}>
                                                <span className="text-blue-600 font-medium text-2xl">{space.name.charAt(0)}</span>
                                            </div>

                                            {/* Favorite Button */}
                                            <button
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    toggleFavorite(space._id);
                                                }}
                                                className="absolute top-3 right-3 p-2 bg-white rounded-full shadow-sm hover:shadow-md transition-shadow"
                                            >
                                                <Heart
                                                    size={16}
                                                    className={favorites.includes(space._id) ? 'text-red-500 fill-current' : 'text-gray-400'}
                                                />
                                            </button>

                                            {/* Space Type Badge */}
                                            <div className="absolute bottom-3 left-3">
                                                <span className="px-2 py-1 bg-white bg-opacity-90 text-xs font-medium text-gray-700 rounded">
                                                    {formatSpaceType(space.type)}
                                                </span>
                                            </div>

                                            {/* Available Badge */}
                                            {space.isAvailable && (
                                                <div className="absolute top-3 left-3">
                                                    <span className="px-2 py-1 bg-green-500 text-white text-xs font-medium rounded">
                                                        Available
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Content */}
                                        <div className="p-4">
                                            <div className="mb-2 flex items-start justify-between">
                                                <h3 className="font-semibold text-gray-900 line-clamp-1">{space.name}</h3>
                                                {space.averageRating && (
                                                    <div className="flex items-center gap-1 text-sm">
                                                        <Star className="w-4 h-4 text-yellow-400 fill-current" />
                                                        <span className="text-gray-600">{space.averageRating.toFixed(1)}</span>
                                                    </div>
                                                )}
                                            </div>

                                            <p className="text-gray-600 text-sm mb-3 line-clamp-2">{space.description}</p>

                                            {/* Location */}
                                            <div className="flex items-center gap-1 text-sm text-gray-500 mb-2">
                                                <MapPin size={14} />
                                                <span>{space.address.city}, {space.address.state}</span>
                                            </div>

                                            {/* Capacity & Bookings */}
                                            <div className="flex items-center justify-between text-sm text-gray-500 mb-3">
                                                <div className="flex items-center gap-1">
                                                    <Users size={14} />
                                                    <span>Up to {space.capacity} people</span>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <span className="text-gray-400">{space.totalBookings} bookings</span>
                                                </div>
                                            </div>

                                            {/* Amenities Preview */}
                                            {space.amenities.length > 0 && (
                                                <div className="mb-3">
                                                    <div className="flex flex-wrap gap-1">
                                                        {space.amenities.slice(0, 3).map((amenity: string, index: number) => (
                                                            <span
                                                                key={index}
                                                                className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded"
                                                            >
                                                                {amenity}
                                                            </span>
                                                        ))}
                                                        {space.amenities.length > 3 && (
                                                            <span className="px-2 py-1 bg-gray-50 text-gray-500 text-xs rounded">
                                                                +{space.amenities.length - 3} more
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Price & CTA */}
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <span className="font-semibold text-gray-900">{formatPrice(space)}</span>
                                                </div>
                                                <button className="px-4 py-2 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600 transition-colors">
                                                    View Details
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>

                        {/* Pagination */}
                        {spacesData && spacesData.totalPages > 1 && (
                            <div className="mt-8 flex items-center justify-center gap-2">
                                <button
                                    onClick={() => fetchSpaces(currentPage - 1)}
                                    disabled={!spacesData.hasPrevPage}
                                    className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                                >
                                    Previous
                                </button>

                                <div className="flex items-center gap-1">
                                    {Array.from({ length: Math.min(5, spacesData.totalPages) }, (_, i) => {
                                        const page = i + 1;
                                        return (
                                            <button
                                                key={page}
                                                onClick={() => fetchSpaces(page)}
                                                className={`px-3 py-1 rounded ${currentPage === page
                                                    ? 'bg-blue-500 text-white'
                                                    : 'bg-white border border-gray-300 hover:bg-gray-50'
                                                    }`}
                                            >
                                                {page}
                                            </button>
                                        );
                                    })}
                                </div>

                                <button
                                    onClick={() => fetchSpaces(currentPage + 1)}
                                    disabled={!spacesData.hasNextPage}
                                    className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                                >
                                    Next
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
