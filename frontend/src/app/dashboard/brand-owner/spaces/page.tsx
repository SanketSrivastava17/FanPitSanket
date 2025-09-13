'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../../../contexts/AuthContext';
import { Plus, Edit, Eye, Trash2, ToggleLeft, ToggleRight } from 'lucide-react';
import Link from 'next/link';

interface Space {
    _id: string;
    name: string;
    description: string;
    type: string;
    capacity: number;
    area: number;
    address: {
        street: string;
        city: string;
        state: string;
        zipCode: string;
        country: string;
    };
    amenities: string[];
    images: string[];
    pricingRules: {
        type: string;
        basePrice: number;
        minDuration: number;
        maxDuration?: number;
    }[];
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export default function MySpacesPage() {
    const { user, getToken } = useAuth();
    const [spaces, setSpaces] = useState<Space[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchMySpaces = async () => {
        try {
            const token = getToken();
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/spaces/my-spaces`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setSpaces(data);
            } else {
                const errorData = await response.json();
                setError(errorData.message || 'Failed to fetch spaces');
            }
        } catch (err: any) {
            setError('Network error: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    const toggleSpaceAvailability = async (spaceId: string) => {
        try {
            const token = getToken();
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/spaces/${spaceId}/toggle-availability`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                // Refresh spaces list
                fetchMySpaces();
            } else {
                const errorData = await response.json();
                setError(errorData.message || 'Failed to toggle availability');
            }
        } catch (err: any) {
            setError('Network error: ' + err.message);
        }
    };

    const deleteSpace = async (spaceId: string) => {
        if (!confirm('Are you sure you want to delete this space? This action cannot be undone.')) {
            return;
        }

        try {
            const token = getToken();
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/spaces/${spaceId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                // Refresh spaces list
                fetchMySpaces();
            } else {
                const errorData = await response.json();
                setError(errorData.message || 'Failed to delete space');
            }
        } catch (err: any) {
            setError('Network error: ' + err.message);
        }
    };

    useEffect(() => {
        if (user && user.role === 'brand_owner') {
            fetchMySpaces();
        }
    }, [user]);

    if (user?.role !== 'brand_owner') {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
                    <p className="text-gray-600">Only brand owners can access this page.</p>
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">My Spaces</h1>
                        <p className="text-gray-600 mt-2">Manage your listed spaces</p>
                    </div>
                    <Link
                        href="/dashboard/brand-owner/spaces/add"
                        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg flex items-center gap-2"
                    >
                        <Plus className="w-5 h-5" />
                        Add New Space
                    </Link>
                </div>

                {/* Error Display */}
                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg mb-6">
                        {error}
                    </div>
                )}

                {/* Spaces Grid */}
                {spaces.length === 0 ? (
                    <div className="text-center py-12">
                        <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Plus className="w-12 h-12 text-gray-400" />
                        </div>
                        <h3 className="text-xl font-semibold text-gray-900 mb-2">No spaces yet</h3>
                        <p className="text-gray-600 mb-6">Create your first space to start accepting bookings</p>
                        <Link
                            href="/dashboard/brand-owner/spaces/new"
                            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg inline-flex items-center gap-2"
                        >
                            <Plus className="w-5 h-5" />
                            Add Your First Space
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {spaces.map((space) => (
                            <div key={space._id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                                {/* Space Image */}
                                <div className="h-48 bg-gradient-to-r from-blue-500 to-purple-600 relative">
                                    {space.images && space.images.length > 0 ? (
                                        <img
                                            src={space.images[0]}
                                            alt={space.name}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-white text-lg font-semibold">
                                            {space.name.charAt(0).toUpperCase()}
                                        </div>
                                    )}

                                    {/* Status Badge */}
                                    <div className="absolute top-4 right-4">
                                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${space.isActive
                                                ? 'bg-green-100 text-green-800'
                                                : 'bg-red-100 text-red-800'
                                            }`}>
                                            {space.isActive ? 'Active' : 'Inactive'}
                                        </span>
                                    </div>
                                </div>

                                {/* Space Details */}
                                <div className="p-6">
                                    <h3 className="text-xl font-semibold text-gray-900 mb-2">{space.name}</h3>
                                    <p className="text-gray-600 text-sm mb-3 line-clamp-2">{space.description}</p>

                                    <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                                        <span>{space.type.replace('_', ' ')}</span>
                                        <span>Capacity: {space.capacity}</span>
                                    </div>

                                    <div className="text-sm text-gray-600 mb-4">
                                        <p>{space.address.city}, {space.address.state}</p>
                                        <p className="font-semibold text-blue-600">
                                            From ${space.pricingRules[0]?.basePrice || 0}/{space.pricingRules[0]?.type || 'hour'}
                                        </p>
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Link
                                                href={`/spaces/${space._id}`}
                                                className="p-2 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50"
                                                title="View Space"
                                            >
                                                <Eye className="w-4 h-4" />
                                            </Link>
                                            <Link
                                                href={`/dashboard/brand-owner/spaces/edit/${space._id}`}
                                                className="p-2 text-gray-400 hover:text-green-600 rounded-lg hover:bg-green-50"
                                                title="Edit Space"
                                            >
                                                <Edit className="w-4 h-4" />
                                            </Link>
                                            <button
                                                onClick={() => deleteSpace(space._id)}
                                                className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                                                title="Delete Space"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>

                                        <button
                                            onClick={() => toggleSpaceAvailability(space._id)}
                                            className={`p-2 rounded-lg ${space.isActive
                                                    ? 'text-green-600 hover:bg-green-50'
                                                    : 'text-gray-400 hover:bg-gray-50'
                                                }`}
                                            title={space.isActive ? 'Deactivate' : 'Activate'}
                                        >
                                            {space.isActive ? (
                                                <ToggleRight className="w-5 h-5" />
                                            ) : (
                                                <ToggleLeft className="w-5 h-5" />
                                            )}
                                        </button>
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
