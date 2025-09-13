'use client';

import { useState, useEffect } from 'react';
import { Search, Filter, MapPin, Users, Clock, Star, Heart } from 'lucide-react';
import Link from 'next/link';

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
    rating?: number;
    reviewCount?: number;
}

const SPACE_TYPES = [
    { value: '', label: 'All Types' },
    { value: 'office', label: 'Office Space' },
    { value: 'meeting_room', label: 'Meeting Room' },
    { value: 'event_space', label: 'Event Space' },
    { value: 'coworking', label: 'Coworking Space' },
    { value: 'studio', label: 'Studio' },
    { value: 'other', label: 'Other' }
];

const PRICE_RANGES = [
    { value: '', label: 'Any Price' },
    { value: '0-500', label: 'Under ₹500/hour' },
    { value: '500-1000', label: '₹500 - ₹1000/hour' },
    { value: '1000-2000', label: '₹1000 - ₹2000/hour' },
    { value: '2000+', label: 'Above ₹2000/hour' }
];

export default function SpacesPage() {
    const [spaces, setSpaces] = useState<Space[]>([]);
    const [filteredSpaces, setFilteredSpaces] = useState<Space[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedType, setSelectedType] = useState('');
    const [selectedPriceRange, setSelectedPriceRange] = useState('');
    const [selectedCity, setSelectedCity] = useState('');
    const [minCapacity, setMinCapacity] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [favorites, setFavorites] = useState<string[]>([]);

    // Fetch all active spaces
    useEffect(() => {
        const fetchSpaces = async () => {
            try {
                const response = await fetch('http://localhost:4002/spaces');
                if (response.ok) {
                    const allSpaces = await response.json();
                    // Filter only active spaces
                    const activeSpaces = allSpaces.filter((space: Space) => space.isActive);
                    setSpaces(activeSpaces);
                    setFilteredSpaces(activeSpaces);
                }
            } catch (error) {
                console.error('Error fetching spaces:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchSpaces();
    }, []);

    // Apply filters
    useEffect(() => {
        let filtered = [...spaces];

        // Search query filter
        if (searchQuery) {
            filtered = filtered.filter(space =>
                space.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                space.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                space.location.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
                space.amenities.some(amenity =>
                    amenity.toLowerCase().includes(searchQuery.toLowerCase())
                )
            );
        }

        // Space type filter
        if (selectedType) {
            filtered = filtered.filter(space => space.spaceType === selectedType);
        }

        // City filter
        if (selectedCity) {
            filtered = filtered.filter(space =>
                space.location.city.toLowerCase() === selectedCity.toLowerCase()
            );
        }

        // Capacity filter
        if (minCapacity) {
            filtered = filtered.filter(space =>
                space.capacity >= parseInt(minCapacity)
            );
        }

        // Price range filter
        if (selectedPriceRange) {
            const [min, max] = selectedPriceRange.split('-').map(val =>
                val === '+' ? Infinity : parseInt(val) || 0
            );

            filtered = filtered.filter(space => {
                const hourlyRate = space.pricing.hourlyRate;
                if (selectedPriceRange.includes('+')) {
                    return hourlyRate >= min;
                }
                return hourlyRate >= min && hourlyRate <= max;
            });
        }

        setFilteredSpaces(filtered);
    }, [spaces, searchQuery, selectedType, selectedPriceRange, selectedCity, minCapacity]);

    // Get unique cities for filter
    const uniqueCities = [...new Set(spaces.map(space => space.location.city))];

    const toggleFavorite = (spaceId: string) => {
        setFavorites(prev =>
            prev.includes(spaceId)
                ? prev.filter(id => id !== spaceId)
                : [...prev, spaceId]
        );
    };

    const formatPrice = (space: Space) => {
        const { hourlyRate, dailyRate } = space.pricing;
        if (hourlyRate > 0) return `₹${hourlyRate}/hour`;
        if (dailyRate > 0) return `₹${dailyRate}/day`;
        return 'Contact for pricing';
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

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
                                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
                                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
                                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
                                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
                                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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

                    {/* Results Count */}
                    <div className="mt-4 text-sm text-gray-600">
                        {filteredSpaces.length} space{filteredSpaces.length !== 1 ? 's' : ''} found
                    </div>
                </div>
            </div>

            {/* Spaces Grid */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {filteredSpaces.length === 0 ? (
                    <div className="text-center py-12">
                        <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Search className="w-12 h-12 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-medium text-gray-900 mb-2">No spaces found</h3>
                        <p className="text-gray-600">Try adjusting your search criteria or filters</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {filteredSpaces.map((space) => (
                            <div key={space._id} className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
                                {/* Image */}
                                <div className="relative h-48 bg-gray-200 rounded-t-lg">
                                    {space.images.length > 0 ? (
                                        <div className="w-full h-full bg-gray-300 rounded-t-lg flex items-center justify-center">
                                            <span className="text-gray-500">Image</span>
                                        </div>
                                    ) : (
                                        <div className="w-full h-full bg-gradient-to-br from-blue-100 to-blue-200 rounded-t-lg flex items-center justify-center">
                                            <span className="text-blue-600 font-medium">{space.name.charAt(0)}</span>
                                        </div>
                                    )}

                                    {/* Favorite Button */}
                                    <button
                                        onClick={() => toggleFavorite(space._id)}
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
                                            {space.spaceType.replace('_', ' ').toUpperCase()}
                                        </span>
                                    </div>
                                </div>

                                {/* Content */}
                                <div className="p-4">
                                    <div className="mb-2 flex items-start justify-between">
                                        <h3 className="font-semibold text-gray-900 line-clamp-1">{space.name}</h3>
                                        {space.rating && (
                                            <div className="flex items-center gap-1 text-sm">
                                                <Star className="w-4 h-4 text-yellow-400 fill-current" />
                                                <span className="text-gray-600">{space.rating}</span>
                                            </div>
                                        )}
                                    </div>

                                    <p className="text-gray-600 text-sm mb-3 line-clamp-2">{space.description}</p>

                                    {/* Location */}
                                    <div className="flex items-center gap-1 text-sm text-gray-500 mb-2">
                                        <MapPin size={14} />
                                        <span>{space.location.city}, {space.location.state}</span>
                                    </div>

                                    {/* Capacity & Hours */}
                                    <div className="flex items-center justify-between text-sm text-gray-500 mb-3">
                                        <div className="flex items-center gap-1">
                                            <Users size={14} />
                                            <span>Up to {space.capacity} people</span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <Clock size={14} />
                                            <span>{space.availableHours.start}-{space.availableHours.end}</span>
                                        </div>
                                    </div>

                                    {/* Amenities Preview */}
                                    {space.amenities.length > 0 && (
                                        <div className="mb-3">
                                            <div className="flex flex-wrap gap-1">
                                                {space.amenities.slice(0, 3).map((amenity, index) => (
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
                                        <Link
                                            href={`/spaces/${space._id}`}
                                            className="px-4 py-2 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600 transition-colors"
                                        >
                                            View Details
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
