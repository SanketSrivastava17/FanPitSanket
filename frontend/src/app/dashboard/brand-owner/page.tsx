'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Building, Calendar, DollarSign, Eye } from 'lucide-react';
import Link from 'next/link';

interface DashboardStats {
    totalSpaces: number;
    activeSpaces: number;
    totalBookings: number;
    monthlyRevenue: number;
}

export default function BrandOwnerDashboard() {
    const { user, getToken } = useAuth();
    const [stats, setStats] = useState<DashboardStats>({
        totalSpaces: 0,
        activeSpaces: 0,
        totalBookings: 0,
        monthlyRevenue: 0,
    });
    const [loading, setLoading] = useState(true);

    const fetchDashboardStats = async () => {
        try {
            const token = getToken();

            // Fetch spaces count
            const spacesResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/spaces/my-spaces`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });

            if (spacesResponse.ok) {
                const spaces = await spacesResponse.json();
                setStats(prev => ({
                    ...prev,
                    totalSpaces: spaces.length,
                    activeSpaces: spaces.filter((space: any) => space.isActive).length,
                }));
            }

            // TODO: Fetch bookings and revenue data when booking system is implemented
            setStats(prev => ({
                ...prev,
                totalBookings: 0, // Placeholder
                monthlyRevenue: 0, // Placeholder
            }));

        } catch (error) {
            console.error('Error fetching dashboard stats:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user && user.role === 'brand_owner') {
            fetchDashboardStats();
        }
    }, [user]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="p-8">
            {/* Welcome Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">
                    Welcome back, {user?.firstName}!
                </h1>
                <p className="text-gray-600 mt-2">
                    Here's what's happening with your spaces today.
                </p>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-600">Total Spaces</p>
                            <p className="text-3xl font-bold text-gray-900 mt-1">{stats.totalSpaces}</p>
                        </div>
                        <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center">
                            <Building className="w-6 h-6" />
                        </div>
                    </div>
                    <div className="mt-4">
                        <Link
                            href="/dashboard/brand-owner/spaces"
                            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                        >
                            View all spaces →
                        </Link>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-600">Active Spaces</p>
                            <p className="text-3xl font-bold text-gray-900 mt-1">{stats.activeSpaces}</p>
                        </div>
                        <div className="w-12 h-12 bg-green-100 text-green-600 rounded-lg flex items-center justify-center">
                            <Eye className="w-6 h-6" />
                        </div>
                    </div>
                    <div className="mt-4">
                        <span className="text-green-600 text-sm font-medium">
                            {stats.totalSpaces > 0
                                ? `${Math.round((stats.activeSpaces / stats.totalSpaces) * 100)}% active`
                                : 'No spaces yet'
                            }
                        </span>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-600">Total Bookings</p>
                            <p className="text-3xl font-bold text-gray-900 mt-1">{stats.totalBookings}</p>
                        </div>
                        <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-lg flex items-center justify-center">
                            <Calendar className="w-6 h-6" />
                        </div>
                    </div>
                    <div className="mt-4">
                        <Link
                            href="/dashboard/brand-owner/bookings"
                            className="text-purple-600 hover:text-purple-700 text-sm font-medium"
                        >
                            View bookings →
                        </Link>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-600">Monthly Revenue</p>
                            <p className="text-3xl font-bold text-gray-900 mt-1">${stats.monthlyRevenue}</p>
                        </div>
                        <div className="w-12 h-12 bg-yellow-100 text-yellow-600 rounded-lg flex items-center justify-center">
                            <DollarSign className="w-6 h-6" />
                        </div>
                    </div>
                    <div className="mt-4">
                        <Link
                            href="/dashboard/brand-owner/analytics"
                            className="text-yellow-600 hover:text-yellow-700 text-sm font-medium"
                        >
                            View analytics →
                        </Link>
                    </div>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Link
                        href="/dashboard/brand-owner/spaces/new"
                        className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-colors"
                    >
                        <Building className="w-8 h-8 text-blue-600 mb-2" />
                        <h3 className="font-semibold text-gray-900">Add New Space</h3>
                        <p className="text-sm text-gray-600 mt-1">List a new space for booking</p>
                    </Link>

                    <Link
                        href="/dashboard/brand-owner/spaces"
                        className="p-4 border border-gray-200 rounded-lg hover:border-green-300 hover:bg-green-50 transition-colors"
                    >
                        <Eye className="w-8 h-8 text-green-600 mb-2" />
                        <h3 className="font-semibold text-gray-900">Manage Spaces</h3>
                        <p className="text-sm text-gray-600 mt-1">Edit your existing spaces</p>
                    </Link>

                    <Link
                        href="/dashboard/brand-owner/bookings"
                        className="p-4 border border-gray-200 rounded-lg hover:border-purple-300 hover:bg-purple-50 transition-colors"
                    >
                        <Calendar className="w-8 h-8 text-purple-600 mb-2" />
                        <h3 className="font-semibold text-gray-900">View Bookings</h3>
                        <p className="text-sm text-gray-600 mt-1">Check upcoming bookings</p>
                    </Link>
                </div>
            </div>

            {/* Getting Started */}
            {stats.totalSpaces === 0 && (
                <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-8 text-center">
                    <div className="w-16 h-16 bg-blue-600 text-white rounded-full flex items-center justify-center mx-auto mb-4">
                        <Building className="w-8 h-8" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">Ready to get started?</h3>
                    <p className="text-gray-600 mb-6">
                        List your first space and start accepting bookings from customers.
                    </p>
                    <Link
                        href="/dashboard/brand-owner/spaces/new"
                        className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg inline-flex items-center gap-2 font-medium"
                    >
                        <Building className="w-5 h-5" />
                        Create Your First Space
                    </Link>
                </div>
            )}
        </div>
    );
}
