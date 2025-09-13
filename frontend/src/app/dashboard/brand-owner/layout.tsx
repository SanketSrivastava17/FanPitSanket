'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Link from 'next/link';
import { Home, Building, Calendar, BarChart, Settings, LogOut } from 'lucide-react';

export default function BrandOwnerLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { user, logout, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!isLoading && (!user || user.role !== 'brand_owner')) {
            router.push('/auth/login');
        }
    }, [user, isLoading, router]);

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (!user || user.role !== 'brand_owner') {
        return null;
    }

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Sidebar */}
            <div className="fixed inset-y-0 left-0 w-64 bg-white shadow-lg">
                <div className="flex flex-col h-full">
                    {/* Header */}
                    <div className="flex items-center justify-center h-16 border-b border-gray-200">
                        <h1 className="text-xl font-bold text-gray-900">Spaces by Fanpit</h1>
                    </div>

                    {/* User Info */}
                    <div className="p-4 border-b border-gray-200">
                        <div className="flex items-center">
                            <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                                {user.firstName.charAt(0)}{user.lastName.charAt(0)}
                            </div>
                            <div className="ml-3">
                                <p className="text-sm font-medium text-gray-900">
                                    {user.firstName} {user.lastName}
                                </p>
                                <p className="text-xs text-gray-500">Brand Owner</p>
                            </div>
                        </div>
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1 p-4">
                        <ul className="space-y-2">
                            <li>
                                <Link
                                    href="/dashboard/brand-owner"
                                    className="flex items-center px-4 py-2 text-gray-700 rounded-lg hover:bg-gray-100"
                                >
                                    <Home className="w-5 h-5 mr-3" />
                                    Dashboard
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/dashboard/brand-owner/spaces"
                                    className="flex items-center px-4 py-2 text-gray-700 rounded-lg hover:bg-gray-100"
                                >
                                    <Building className="w-5 h-5 mr-3" />
                                    My Spaces
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/dashboard/brand-owner/bookings"
                                    className="flex items-center px-4 py-2 text-gray-700 rounded-lg hover:bg-gray-100"
                                >
                                    <Calendar className="w-5 h-5 mr-3" />
                                    Bookings
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/dashboard/brand-owner/analytics"
                                    className="flex items-center px-4 py-2 text-gray-700 rounded-lg hover:bg-gray-100"
                                >
                                    <BarChart className="w-5 h-5 mr-3" />
                                    Analytics
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/dashboard/brand-owner/settings"
                                    className="flex items-center px-4 py-2 text-gray-700 rounded-lg hover:bg-gray-100"
                                >
                                    <Settings className="w-5 h-5 mr-3" />
                                    Settings
                                </Link>
                            </li>
                        </ul>
                    </nav>

                    {/* Logout */}
                    <div className="p-4 border-t border-gray-200">
                        <button
                            onClick={logout}
                            className="flex items-center w-full px-4 py-2 text-gray-700 rounded-lg hover:bg-gray-100"
                        >
                            <LogOut className="w-5 h-5 mr-3" />
                            Logout
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="ml-64">
                {children}
            </div>
        </div>
    );
}
