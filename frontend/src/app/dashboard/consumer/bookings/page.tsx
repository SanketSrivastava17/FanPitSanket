'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../../contexts/AuthContext';
import {
    Calendar,
    Clock,
    MapPin,
    Users,
    Filter,
    Search,
    Eye,
    X,
    CheckCircle,
    XCircle,
    AlertCircle,
    RefreshCw
} from 'lucide-react';

interface Booking {
    _id: string;
    spaceId: {
        _id: string;
        name: string;
        location: {
            address: string;
            city: string;
        };
        images: string[];
    };
    startTime: string;
    endTime: string;
    numberOfGuests: number;
    status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
    pricing: {
        totalAmount: number;
    };
    specialRequests?: string;
    createdAt: string;
}

const STATUS_COLORS = {
    pending: 'bg-yellow-100 text-yellow-800',
    confirmed: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800',
    completed: 'bg-blue-100 text-blue-800'
};

const STATUS_ICONS = {
    pending: AlertCircle,
    confirmed: CheckCircle,
    cancelled: XCircle,
    completed: CheckCircle
};

export default function ConsumerBookingsPage() {
    const { user, getToken } = useAuth();
    const token = getToken();

    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
    const [filters, setFilters] = useState({
        status: 'all',
        search: ''
    });
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    useEffect(() => {
        fetchBookings();
    }, [page, filters]);

    const fetchBookings = async () => {
        if (!token) return;

        setLoading(true);
        setError('');

        try {
            const queryParams = new URLSearchParams({
                page: page.toString(),
                limit: '10',
                ...(filters.status !== 'all' && { status: filters.status })
            });

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/bookings/my-bookings?${queryParams}`,
                {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error('Failed to fetch bookings');
            }

            const data = await response.json();
            setBookings(data.bookings);
            setTotalPages(Math.ceil(data.total / data.limit));
        } catch (error: any) {
            setError(error.message || 'Failed to load bookings');
            console.error('Error fetching bookings:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCancelBooking = async (bookingId: string) => {
        if (!token || !confirm('Are you sure you want to cancel this booking?')) {
            return;
        }

        try {
            const response = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/bookings/${bookingId}/cancel`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error('Failed to cancel booking');
            }

            // Refresh bookings
            fetchBookings();
            setSelectedBooking(null);
        } catch (error: any) {
            alert(error.message || 'Failed to cancel booking');
        }
    };

    const filteredBookings = bookings.filter(booking => {
        if (filters.search) {
            const searchLower = filters.search.toLowerCase();
            return (
                booking.spaceId.name.toLowerCase().includes(searchLower) ||
                booking.spaceId.location.city.toLowerCase().includes(searchLower)
            );
        }
        return true;
    });

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    };

    const formatTime = (dateString: string) => {
        return new Date(dateString).toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR'
        }).format(amount);
    };

    if (!user) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-gray-900 mb-4">Please log in</h1>
                    <p className="text-gray-600">You need to be logged in to view your bookings.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">My Bookings</h1>
                    <p className="text-gray-600">Manage all your space bookings in one place</p>
                </div>

                {/* Filters */}
                <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                    <div className="flex flex-col sm:flex-row gap-4">
                        {/* Search */}
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <input
                                type="text"
                                placeholder="Search by space name or city..."
                                value={filters.search}
                                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                        </div>

                        {/* Status Filter */}
                        <div className="sm:w-48">
                            <select
                                value={filters.status}
                                onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            >
                                <option value="all">All Status</option>
                                <option value="pending">Pending</option>
                                <option value="confirmed">Confirmed</option>
                                <option value="completed">Completed</option>
                                <option value="cancelled">Cancelled</option>
                            </select>
                        </div>

                        {/* Refresh Button */}
                        <button
                            onClick={fetchBookings}
                            disabled={loading}
                            className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 flex items-center gap-2"
                        >
                            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                            Refresh
                        </button>
                    </div>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                        <div className="flex items-center gap-2">
                            <AlertCircle className="w-5 h-5 text-red-500" />
                            <span className="text-red-700">{error}</span>
                        </div>
                    </div>
                )}

                {/* Loading State */}
                {loading && !bookings.length ? (
                    <div className="bg-white rounded-lg shadow-sm p-8">
                        <div className="text-center">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                            <p className="text-gray-600">Loading your bookings...</p>
                        </div>
                    </div>
                ) : filteredBookings.length === 0 ? (
                    <div className="bg-white rounded-lg shadow-sm p-8">
                        <div className="text-center">
                            <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-gray-900 mb-2">No bookings found</h3>
                            <p className="text-gray-600 mb-4">
                                {filters.status !== 'all' || filters.search ? 
                                    'Try adjusting your filters to see more results.' :
                                    'You haven\'t made any bookings yet. Start exploring spaces!'
                                }
                            </p>
                            {!filters.status && !filters.search && (
                                <a
                                    href="/spaces"
                                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                                >
                                    Browse Spaces
                                </a>
                            )}
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Bookings List */}
                        <div className="space-y-4">
                            {filteredBookings.map((booking) => {
                                const StatusIcon = STATUS_ICONS[booking.status];
                                return (
                                    <div key={booking._id} className="bg-white rounded-lg shadow-sm overflow-hidden">
                                        <div className="p-6">
                                            <div className="flex items-start gap-4">
                                                {/* Space Image */}
                                                <div className="w-20 h-20 bg-gray-200 rounded-lg overflow-hidden flex-shrink-0">
                                                    {booking.spaceId.images?.[0] ? (
                                                        <img
                                                            src={booking.spaceId.images[0]}
                                                            alt={booking.spaceId.name}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center">
                                                            <MapPin className="w-8 h-8 text-gray-400" />
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Booking Details */}
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-start justify-between mb-2">
                                                        <div>
                                                            <h3 className="text-lg font-semibold text-gray-900 truncate">
                                                                {booking.spaceId.name}
                                                            </h3>
                                                            <p className="text-sm text-gray-600 flex items-center gap-1">
                                                                <MapPin className="w-4 h-4" />
                                                                {booking.spaceId.location.address}, {booking.spaceId.location.city}
                                                            </p>
                                                        </div>
                                                        <div className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[booking.status]} flex items-center gap-1`}>
                                                            <StatusIcon className="w-3 h-3" />
                                                            {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-gray-600">
                                                        <div className="flex items-center gap-1">
                                                            <Calendar className="w-4 h-4" />
                                                            <span>{formatDate(booking.startTime)}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1">
                                                            <Clock className="w-4 h-4" />
                                                            <span>{formatTime(booking.startTime)} - {formatTime(booking.endTime)}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1">
                                                            <Users className="w-4 h-4" />
                                                            <span>{booking.numberOfGuests} guests</span>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center justify-between mt-4">
                                                        <div className="text-lg font-semibold text-gray-900">
                                                            {formatCurrency(booking.pricing.totalAmount)}
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                onClick={() => setSelectedBooking(booking)}
                                                                className="px-3 py-1 text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors flex items-center gap-1"
                                                            >
                                                                <Eye className="w-4 h-4" />
                                                                View Details
                                                            </button>
                                                            {booking.status === 'pending' && (
                                                                <button
                                                                    onClick={() => handleCancelBooking(booking._id)}
                                                                    className="px-3 py-1 text-red-600 border border-red-600 rounded-lg hover:bg-red-50 transition-colors"
                                                                >
                                                                    Cancel
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="flex justify-center mt-8">
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => setPage(Math.max(1, page - 1))}
                                        disabled={page === 1}
                                        className="px-3 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        Previous
                                    </button>
                                    <span className="px-4 py-2 text-gray-900">
                                        Page {page} of {totalPages}
                                    </span>
                                    <button
                                        onClick={() => setPage(Math.min(totalPages, page + 1))}
                                        disabled={page === totalPages}
                                        className="px-3 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}

                {/* Booking Details Modal */}
                {selectedBooking && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                            <div className="p-6">
                                <div className="flex justify-between items-center mb-6">
                                    <h2 className="text-2xl font-bold text-gray-900">Booking Details</h2>
                                    <button
                                        onClick={() => setSelectedBooking(null)}
                                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>

                                <div className="space-y-6">
                                    {/* Space Info */}
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900 mb-3">Space Information</h3>
                                        <div className="bg-gray-50 rounded-lg p-4">
                                            <h4 className="font-medium text-gray-900">{selectedBooking.spaceId.name}</h4>
                                            <p className="text-gray-600 flex items-center gap-1 mt-1">
                                                <MapPin className="w-4 h-4" />
                                                {selectedBooking.spaceId.location.address}, {selectedBooking.spaceId.location.city}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Booking Details */}
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900 mb-3">Booking Details</h3>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <p className="text-sm text-gray-600 mb-1">Date & Time</p>
                                                <p className="font-medium">{formatDate(selectedBooking.startTime)}</p>
                                                <p className="text-sm text-gray-600">
                                                    {formatTime(selectedBooking.startTime)} - {formatTime(selectedBooking.endTime)}
                                                </p>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <p className="text-sm text-gray-600 mb-1">Guests</p>
                                                <p className="font-medium">{selectedBooking.numberOfGuests} people</p>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <p className="text-sm text-gray-600 mb-1">Status</p>
                                                <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[selectedBooking.status]}`}>
                                                    {React.createElement(STATUS_ICONS[selectedBooking.status], { className: "w-3 h-3" })}
                                                    {selectedBooking.status.charAt(0).toUpperCase() + selectedBooking.status.slice(1)}
                                                </div>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <p className="text-sm text-gray-600 mb-1">Total Amount</p>
                                                <p className="font-medium text-lg">{formatCurrency(selectedBooking.pricing.totalAmount)}</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Special Requests */}
                                    {selectedBooking.specialRequests && (
                                        <div>
                                            <h3 className="text-lg font-semibold text-gray-900 mb-3">Special Requests</h3>
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <p className="text-gray-700">{selectedBooking.specialRequests}</p>
                                            </div>
                                        </div>
                                    )}

                                    {/* Actions */}
                                    <div className="flex gap-3 pt-4 border-t">
                                        {selectedBooking.status === 'pending' && (
                                            <button
                                                onClick={() => handleCancelBooking(selectedBooking._id)}
                                                className="px-4 py-2 text-red-600 border border-red-600 rounded-lg hover:bg-red-50 transition-colors"
                                            >
                                                Cancel Booking
                                            </button>
                                        )}
                                        <button
                                            onClick={() => setSelectedBooking(null)}
                                            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                                        >
                                            Close
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
