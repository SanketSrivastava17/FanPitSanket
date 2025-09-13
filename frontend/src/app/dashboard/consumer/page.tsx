'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import {
    Calendar,
    MapPin,
    Clock,
    Users,
    Star,
    TrendingUp,
    BookOpen,
    Heart,
    Search,
    Plus,
    ArrowRight,
    Activity
} from 'lucide-react';
import Link from 'next/link';

interface RecentBooking {
    _id: string;
    spaceId: {
        _id: string;
        name: string;
        location: {
            city: string;
        };
        images: string[];
    };
    startTime: string;
    endTime: string;
    status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
    pricing: {
        totalAmount: number;
    };
}

interface DashboardStats {
    totalBookings: number;
    upcomingBookings: number;
    completedBookings: number;
    totalSpent: number;
}

const STATUS_COLORS = {
    pending: 'bg-yellow-100 text-yellow-800',
    confirmed: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800',
    completed: 'bg-blue-100 text-blue-800'
};

export default function ConsumerDashboard() {
    const { user, getToken } = useAuth();
    const token = getToken();

    const [recentBookings, setRecentBookings] = useState<RecentBooking[]>([]);
    const [stats, setStats] = useState<DashboardStats>({
        totalBookings: 0,
        upcomingBookings: 0,
        completedBookings: 0,
        totalSpent: 0
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user && token) {
            fetchDashboardData();
        }
    }, [user, token]);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);

            // Fetch recent bookings
            const bookingsResponse = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/bookings/my-bookings?limit=5`,
                {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                }
            );

            if (bookingsResponse.ok) {
                const bookingsData = await bookingsResponse.json();
                setRecentBookings(bookingsData.bookings || []);

                // Calculate stats from all bookings
                const allBookingsResponse = await fetch(
                    `${process.env.NEXT_PUBLIC_API_URL}/bookings/my-bookings?limit=100`,
                    {
                        headers: {
                            'Authorization': `Bearer ${token}`
                        }
                    }
                );

                if (allBookingsResponse.ok) {
                    const allBookingsData = await allBookingsResponse.json();
                    const bookings = allBookingsData.bookings || [];

                    const now = new Date();
                    const upcomingBookings = bookings.filter((b: RecentBooking) => 
                        new Date(b.startTime) > now && b.status === 'confirmed'
                    );
                    const completedBookings = bookings.filter((b: RecentBooking) => 
                        b.status === 'completed'
                    );
                    const totalSpent = completedBookings.reduce((sum: number, b: RecentBooking) => 
                        sum + b.pricing.totalAmount, 0
                    );

                    setStats({
                        totalBookings: bookings.length,
                        upcomingBookings: upcomingBookings.length,
                        completedBookings: completedBookings.length,
                        totalSpent
                    });
                }
            }
        } catch (error) {
            console.error('Error fetching dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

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
                    <p className="text-gray-600">You need to be logged in to access your dashboard.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Welcome Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">
                        Welcome back, {user.firstName}! 👋
                    </h1>
                    <p className="text-gray-600">
                        Here's an overview of your bookings and activities on Spaces by Fanpit
                    </p>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <div className="bg-white rounded-lg shadow-sm p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600">Total Bookings</p>
                                <p className="text-2xl font-bold text-gray-900">
                                    {loading ? '...' : stats.totalBookings}
                                </p>
                            </div>
                            <div className="p-3 bg-blue-100 rounded-full">
                                <Calendar className="w-6 h-6 text-blue-600" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-sm p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600">Upcoming</p>
                                <p className="text-2xl font-bold text-gray-900">
                                    {loading ? '...' : stats.upcomingBookings}
                                </p>
                            </div>
                            <div className="p-3 bg-green-100 rounded-full">
                                <Clock className="w-6 h-6 text-green-600" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-sm p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600">Completed</p>
                                <p className="text-2xl font-bold text-gray-900">
                                    {loading ? '...' : stats.completedBookings}
                                </p>
                            </div>
                            <div className="p-3 bg-purple-100 rounded-full">
                                <Activity className="w-6 h-6 text-purple-600" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-sm p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600">Total Spent</p>
                                <p className="text-2xl font-bold text-gray-900">
                                    {loading ? '...' : formatCurrency(stats.totalSpent)}
                                </p>
                            </div>
                            <div className="p-3 bg-yellow-100 rounded-full">
                                <TrendingUp className="w-6 h-6 text-yellow-600" />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Recent Bookings */}
                    <div className="lg:col-span-2">
                        <div className="bg-white rounded-lg shadow-sm">
                            <div className="p-6 border-b border-gray-200">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-lg font-semibold text-gray-900">Recent Bookings</h2>
                                    <Link
                                        href="/dashboard/consumer/bookings"
                                        className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center gap-1"
                                    >
                                        View All
                                        <ArrowRight className="w-4 h-4" />
                                    </Link>
                                </div>
                            </div>

                            <div className="p-6">
                                {loading ? (
                                    <div className="space-y-4">
                                        {[1, 2, 3].map((i) => (
                                            <div key={i} className="animate-pulse">
                                                <div className="flex items-center space-x-4">
                                                    <div className="w-16 h-16 bg-gray-200 rounded-lg"></div>
                                                    <div className="flex-1">
                                                        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                                                        <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : recentBookings.length === 0 ? (
                                    <div className="text-center py-8">
                                        <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                                        <h3 className="text-lg font-medium text-gray-900 mb-2">No bookings yet</h3>
                                        <p className="text-gray-600 mb-4">Start exploring spaces and make your first booking!</p>
                                        <Link
                                            href="/spaces"
                                            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                                        >
                                            <Search className="w-4 h-4 mr-2" />
                                            Browse Spaces
                                        </Link>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {recentBookings.map((booking) => (
                                            <div key={booking._id} className="flex items-center gap-4 p-4 hover:bg-gray-50 rounded-lg transition-colors">
                                                <div className="w-16 h-16 bg-gray-200 rounded-lg overflow-hidden flex-shrink-0">
                                                    {booking.spaceId.images?.[0] ? (
                                                        <img
                                                            src={booking.spaceId.images[0]}
                                                            alt={booking.spaceId.name}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center">
                                                            <MapPin className="w-6 h-6 text-gray-400" />
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="flex-1 min-w-0">
                                                    <h3 className="font-medium text-gray-900 truncate">
                                                        {booking.spaceId.name}
                                                    </h3>
                                                    <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                                                        <span className="flex items-center gap-1">
                                                            <MapPin className="w-3 h-3" />
                                                            {booking.spaceId.location.city}
                                                        </span>
                                                        <span className="flex items-center gap-1">
                                                            <Calendar className="w-3 h-3" />
                                                            {formatDate(booking.startTime)}
                                                        </span>
                                                        <span className="flex items-center gap-1">
                                                            <Clock className="w-3 h-3" />
                                                            {formatTime(booking.startTime)}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-3">
                                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[booking.status]}`}>
                                                        {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                                                    </span>
                                                    <span className="font-semibold text-gray-900">
                                                        {formatCurrency(booking.pricing.totalAmount)}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="space-y-6">
                        {/* Quick Actions Card */}
                        <div className="bg-white rounded-lg shadow-sm p-6">
                            <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
                            <div className="space-y-3">
                                <Link
                                    href="/spaces"
                                    className="w-full flex items-center gap-3 p-3 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors group"
                                >
                                    <div className="p-2 bg-blue-100 group-hover:bg-blue-200 rounded-lg">
                                        <Search className="w-4 h-4 text-blue-600" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-gray-900">Browse Spaces</p>
                                        <p className="text-sm text-gray-600">Find your perfect space</p>
                                    </div>
                                </Link>

                                <Link
                                    href="/dashboard/consumer/bookings"
                                    className="w-full flex items-center gap-3 p-3 bg-green-50 hover:bg-green-100 rounded-lg transition-colors group"
                                >
                                    <div className="p-2 bg-green-100 group-hover:bg-green-200 rounded-lg">
                                        <BookOpen className="w-4 h-4 text-green-600" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-gray-900">My Bookings</p>
                                        <p className="text-sm text-gray-600">Manage your reservations</p>
                                    </div>
                                </Link>

                                <Link
                                    href="/spaces?filter=favorites"
                                    className="w-full flex items-center gap-3 p-3 bg-pink-50 hover:bg-pink-100 rounded-lg transition-colors group"
                                >
                                    <div className="p-2 bg-pink-100 group-hover:bg-pink-200 rounded-lg">
                                        <Heart className="w-4 h-4 text-pink-600" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-gray-900">Favorites</p>
                                        <p className="text-sm text-gray-600">View saved spaces</p>
                                    </div>
                                </Link>
                            </div>
                        </div>

                        {/* Account Summary */}
                        <div className="bg-white rounded-lg shadow-sm p-6">
                            <h2 className="text-lg font-semibold text-gray-900 mb-4">Account Summary</h2>
                            <div className="space-y-3">
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-600">Account Type</span>
                                    <span className="font-medium text-gray-900 capitalize">{user.role.replace('_', ' ')}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-600">Member Since</span>
                                    <span className="font-medium text-gray-900">
                                        {new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-600">Email Status</span>
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                        user.isEmailVerified ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                                    }`}>
                                        {user.isEmailVerified ? 'Verified' : 'Pending'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Tips Card */}
                        <div className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-lg p-6">
                            <div className="flex items-start gap-3">
                                <div className="p-2 bg-blue-100 rounded-lg">
                                    <Star className="w-5 h-5 text-blue-600" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-900 mb-2">Pro Tip!</h3>
                                    <p className="text-sm text-gray-700">
                                        Book in advance to get better availability and rates. Most popular spaces get booked quickly!
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
