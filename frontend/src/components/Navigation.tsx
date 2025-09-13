'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../contexts/AuthContext';
import { Menu, X, User, LogOut, Settings, Heart, Calendar } from 'lucide-react';

export default function Navigation() {
    const { user, logout } = useAuth();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

    const handleLogout = () => {
        logout();
        setIsUserMenuOpen(false);
    };

    return (
        <nav className="bg-white shadow-sm border-b">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-16">
                    {/* Logo */}
                    <Link href="/" className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                            <span className="text-white font-bold text-sm">F</span>
                        </div>
                        <span className="font-bold text-xl text-gray-900">Spaces by Fanpit</span>
                    </Link>

                    {/* Desktop Navigation */}
                    <div className="hidden md:flex items-center space-x-8">
                        <Link
                            href="/spaces"
                            className="text-gray-600 hover:text-gray-900 font-medium transition-colors"
                        >
                            Browse Spaces
                        </Link>

                        {user ? (
                            <>
                                {user.role === 'brand_owner' && (
                                    <Link
                                        href="/dashboard/brand-owner"
                                        className="text-gray-600 hover:text-gray-900 font-medium transition-colors"
                                    >
                                        Dashboard
                                    </Link>
                                )}

                                {user.role === 'consumer' && (
                                    <Link
                                        href="/bookings"
                                        className="text-gray-600 hover:text-gray-900 font-medium transition-colors"
                                    >
                                        My Bookings
                                    </Link>
                                )}

                                {/* User Menu */}
                                <div className="relative">
                                    <button
                                        onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                                        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 focus:outline-none"
                                    >
                                        <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                                            <User size={16} />
                                        </div>
                                        <span className="font-medium">{user.firstName}</span>
                                    </button>

                                    {isUserMenuOpen && (
                                        <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border z-50">
                                            <div className="py-1">
                                                <div className="px-4 py-2 text-sm text-gray-500 border-b">
                                                    {user.email}
                                                </div>

                                                <Link
                                                    href="/profile"
                                                    className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                                                    onClick={() => setIsUserMenuOpen(false)}
                                                >
                                                    <Settings size={16} />
                                                    Profile Settings
                                                </Link>

                                                {user.role === 'consumer' && (
                                                    <Link
                                                        href="/favorites"
                                                        className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                                                        onClick={() => setIsUserMenuOpen(false)}
                                                    >
                                                        <Heart size={16} />
                                                        Favorites
                                                    </Link>
                                                )}

                                                <button
                                                    onClick={handleLogout}
                                                    className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                                                >
                                                    <LogOut size={16} />
                                                    Sign Out
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            <div className="flex items-center gap-4">
                                <Link
                                    href="/auth/login"
                                    className="text-gray-600 hover:text-gray-900 font-medium transition-colors"
                                >
                                    Sign In
                                </Link>
                                <Link
                                    href="/auth/register"
                                    className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                                >
                                    Sign Up
                                </Link>
                            </div>
                        )}
                    </div>

                    {/* Mobile menu button */}
                    <div className="md:hidden">
                        <button
                            onClick={() => setIsMenuOpen(!isMenuOpen)}
                            className="text-gray-600 hover:text-gray-900 focus:outline-none"
                        >
                            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
                        </button>
                    </div>
                </div>

                {/* Mobile Navigation */}
                {isMenuOpen && (
                    <div className="md:hidden border-t bg-white">
                        <div className="py-4 space-y-4">
                            <Link
                                href="/spaces"
                                className="block text-gray-600 hover:text-gray-900 font-medium"
                                onClick={() => setIsMenuOpen(false)}
                            >
                                Browse Spaces
                            </Link>

                            {user ? (
                                <>
                                    {user.role === 'brand_owner' && (
                                        <Link
                                            href="/dashboard/brand-owner"
                                            className="block text-gray-600 hover:text-gray-900 font-medium"
                                            onClick={() => setIsMenuOpen(false)}
                                        >
                                            Dashboard
                                        </Link>
                                    )}

                                    {user.role === 'consumer' && (
                                        <>
                                            <Link
                                                href="/bookings"
                                                className="block text-gray-600 hover:text-gray-900 font-medium"
                                                onClick={() => setIsMenuOpen(false)}
                                            >
                                                My Bookings
                                            </Link>
                                            <Link
                                                href="/favorites"
                                                className="block text-gray-600 hover:text-gray-900 font-medium"
                                                onClick={() => setIsMenuOpen(false)}
                                            >
                                                Favorites
                                            </Link>
                                        </>
                                    )}

                                    <Link
                                        href="/profile"
                                        className="block text-gray-600 hover:text-gray-900 font-medium"
                                        onClick={() => setIsMenuOpen(false)}
                                    >
                                        Profile Settings
                                    </Link>

                                    <button
                                        onClick={() => { handleLogout(); setIsMenuOpen(false); }}
                                        className="block w-full text-left text-red-600 hover:text-red-700 font-medium"
                                    >
                                        Sign Out
                                    </button>
                                </>
                            ) : (
                                <>
                                    <Link
                                        href="/auth/login"
                                        className="block text-gray-600 hover:text-gray-900 font-medium"
                                        onClick={() => setIsMenuOpen(false)}
                                    >
                                        Sign In
                                    </Link>
                                    <Link
                                        href="/auth/register"
                                        className="block px-4 py-2 bg-blue-500 text-white rounded-lg text-center"
                                        onClick={() => setIsMenuOpen(false)}
                                    >
                                        Sign Up
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </nav>
    );
}
