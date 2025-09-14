'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Upload, Plus, X } from 'lucide-react';
import { useAuth } from '../../../../../contexts/AuthContext';

interface SpaceFormData {
    name: string;
    description: string;
    area: number; // square feet
    location: {
        address: string;
        city: string;
        state: string;
        pincode: string;
        country: string;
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
    capacity: number;
    amenities: string[];
    spaceType: 'office' | 'meeting_room' | 'event_space' | 'coworking' | 'studio' | 'other';
    availableHours: {
        start: string;
        end: string;
    };
    images: string[];
}

const SPACE_TYPES = [
    { value: 'office', label: 'Office Space' },
    { value: 'meeting_room', label: 'Meeting Room' },
    { value: 'event_space', label: 'Event Space' },
    { value: 'coworking', label: 'Coworking Space' },
    { value: 'studio', label: 'Studio' },
    { value: 'other', label: 'Other' }
];

const COMMON_AMENITIES = [
    'WiFi', 'Parking', 'Air Conditioning', 'Projector', 'Whiteboard',
    'Kitchen Access', 'Printer', 'Security', 'Reception', 'Coffee/Tea',
    'Sound System', 'Video Conferencing', 'Natural Light', 'Elevator Access'
];

export default function AddSpacePage() {
    const router = useRouter();
    const { user, getToken } = useAuth();

    const [formData, setFormData] = useState<SpaceFormData>({
        name: '',
        description: '',
        area: 100,
        location: {
            address: '',
            city: '',
            state: '',
            pincode: '',
            country: 'India'
        },
        pricing: {
            hourlyRate: 0,
            dailyRate: 0,
            weeklyRate: 0,
            monthlyRate: 0
        },
        capacity: 1,
        amenities: [],
        spaceType: 'office',
        availableHours: {
            start: '09:00',
            end: '18:00'
        },
        images: []
    });

    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [newAmenity, setNewAmenity] = useState('');

    // Check if user is authorized to access this page
    useEffect(() => {
        if (user && user.role !== 'brand_owner') {
            alert('Access denied: Only brand owners can create spaces');
            router.push('/dashboard');
        }
    }, [user, router]);

    const handleInputChange = (field: string, value: any) => {
        if (field.includes('.')) {
            const [parent, child] = field.split('.');
            setFormData(prev => ({
                ...prev,
                [parent]: {
                    ...(prev[parent as keyof SpaceFormData] as any),
                    [child]: value
                }
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                [field]: value
            }));
        }

        // Clear error when user starts typing
        if (errors[field]) {
            setErrors(prev => ({ ...prev, [field]: '' }));
        }
    };

    const addAmenity = (amenity: string) => {
        if (amenity && !formData.amenities.includes(amenity)) {
            setFormData(prev => ({
                ...prev,
                amenities: [...prev.amenities, amenity]
            }));
        }
    };

    const removeAmenity = (amenity: string) => {
        setFormData(prev => ({
            ...prev,
            amenities: prev.amenities.filter(a => a !== amenity)
        }));
    };

    const addCustomAmenity = () => {
        if (newAmenity.trim()) {
            addAmenity(newAmenity.trim());
            setNewAmenity('');
        }
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);

        files.forEach(file => {
            // Check file size (limit to 5MB)
            if (file.size > 5 * 1024 * 1024) {
                alert(`File ${file.name} is too large. Please choose files under 5MB.`);
                return;
            }

            // Check file type
            if (!file.type.startsWith('image/')) {
                alert(`File ${file.name} is not an image. Please choose image files only.`);
                return;
            }

            const reader = new FileReader();
            reader.onload = (event) => {
                const dataUrl = event.target?.result as string;
                setFormData(prev => ({
                    ...prev,
                    images: [...prev.images, dataUrl]
                }));
            };
            reader.readAsDataURL(file);
        });

        // Clear the file input
        e.target.value = '';
    };

    const removeImage = (index: number) => {
        setFormData(prev => ({
            ...prev,
            images: prev.images.filter((_, i) => i !== index)
        }));
    };

    const validateForm = () => {
        const newErrors: Record<string, string> = {};

        if (!formData.name.trim()) newErrors.name = 'Space name is required';
        if (!formData.description.trim()) newErrors.description = 'Description is required';
        if (!formData.area || formData.area <= 0) newErrors.area = 'Area must be greater than 0';
        if (!formData.location.address.trim()) newErrors['location.address'] = 'Address is required';
        if (!formData.location.city.trim()) newErrors['location.city'] = 'City is required';
        if (!formData.location.state.trim()) newErrors['location.state'] = 'State is required';
        if (!formData.location.pincode.trim()) newErrors['location.pincode'] = 'Pincode is required';
        if (!formData.location.country.trim()) newErrors['location.country'] = 'Country is required';
        if (formData.capacity < 1) newErrors.capacity = 'Capacity must be at least 1';
        if (formData.pricing.hourlyRate < 0) newErrors['pricing.hourlyRate'] = 'Hourly rate cannot be negative';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) return;

        setLoading(true);
        try {
            // Check if user is authenticated and has brand_owner role
            if (!user) {
                alert('You must be logged in');
                router.push('/auth/login');
                return;
            }

            if (user.role !== 'brand_owner') {
                alert('Only brand owners can create spaces');
                router.push('/dashboard');
                return;
            }

            const token = getToken();
            if (!token) {
                alert('Authentication token not found. Please log in again.');
                router.push('/auth/login');
                return;
            }

            // Map frontend model to backend CreateSpaceDto
            const mapSpaceType = (t: string) => {
                switch (t) {
                    case 'meeting_room': return 'meeting_room';
                    case 'event_space': return 'event_space';
                    // Map all other custom types to co_working for now
                    default: return 'co_working';
                }
            };

            const pricingRules: any[] = [];
            if (formData.pricing.hourlyRate > 0) {
                pricingRules.push({ type: 'hourly', price: formData.pricing.hourlyRate });
            }
            if (formData.pricing.dailyRate > 0) {
                pricingRules.push({ type: 'daily', price: formData.pricing.dailyRate });
            }
            if (formData.pricing.monthlyRate > 0) {
                pricingRules.push({ type: 'monthly_pass', price: formData.pricing.monthlyRate });
            }

            const operatingHours = {
                monday: { open: formData.availableHours.start, close: formData.availableHours.end },
                tuesday: { open: formData.availableHours.start, close: formData.availableHours.end },
                wednesday: { open: formData.availableHours.start, close: formData.availableHours.end },
                thursday: { open: formData.availableHours.start, close: formData.availableHours.end },
                friday: { open: formData.availableHours.start, close: formData.availableHours.end },
                saturday: { open: formData.availableHours.start, close: formData.availableHours.end },
                sunday: { open: formData.availableHours.start, close: formData.availableHours.end },
            };

            const dto = {
                name: formData.name.trim(),
                description: formData.description.trim(),
                type: mapSpaceType(formData.spaceType),
                capacity: formData.capacity,
                area: formData.area || 50,
                address: {
                    street: formData.location.address.trim(),
                    city: formData.location.city.trim(),
                    state: formData.location.state.trim(),
                    zipCode: formData.location.pincode.trim(),
                    country: formData.location.country.trim() || 'India'
                },
                amenities: formData.amenities,
                images: formData.images,
                pricingRules: pricingRules.length ? pricingRules : [{ type: 'free', price: 0 }],
                operatingHours, // Send as object
            };

            console.log('=== FRONTEND PAYLOAD DEBUG ===');
            console.log('Full DTO being sent:', JSON.stringify(dto, null, 2));
            console.log('Form validation state:', {
                nameValid: !!formData.name.trim(),
                descriptionValid: !!formData.description.trim(),
                areaValid: formData.area > 0,
                addressValid: !!formData.location.address.trim(),
                cityValid: !!formData.location.city.trim(),
                stateValid: !!formData.location.state.trim(),
                pincodeValid: !!formData.location.pincode.trim(),
                countryValid: !!(formData.location.country.trim() || 'India'),
                amenitiesCount: formData.amenities.length,
                pricingRulesCount: dto.pricingRules.length
            });

            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/spaces`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(dto)
            });

            if (response.ok) {
                console.log('SUCCESS: Space created successfully!');
                router.push('/dashboard/brand-owner/spaces');
            } else {
                let errorBody: any = null;
                const text = await response.text();
                try { errorBody = text ? JSON.parse(text) : null; } catch { errorBody = text; }
                console.error('=== BACKEND ERROR RESPONSE ===');
                console.error('Status:', response.status);
                console.error('Response body:', errorBody);

                let errorMessage = `Failed to create space (status ${response.status})`;
                if (errorBody && errorBody.message) {
                    if (Array.isArray(errorBody.message)) {
                        errorMessage += '\n\nValidation errors:\n' + errorBody.message.join('\n');
                    } else {
                        errorMessage += '\n\nError: ' + errorBody.message;
                    }
                }
                alert(errorMessage);
            }
        } catch (error) {
            console.error('Error creating space:', error);
            alert('Unexpected error creating space');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-6">
            <div className="flex items-center gap-4 mb-6">
                <button
                    onClick={() => router.back()}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                    <ArrowLeft size={20} />
                </button>
                <h1 className="text-2xl font-bold">Add New Space</h1>
            </div>

            <form onSubmit={handleSubmit} className="max-w-4xl space-y-8">
                {/* Basic Information */}
                <div className="bg-white rounded-lg p-6 shadow-sm border">
                    <h2 className="text-lg font-semibold mb-4">Basic Information</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-900 mb-2">
                                Space Name *
                            </label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) => handleInputChange('name', e.target.value)}
                                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white placeholder-gray-600 ${errors.name ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                placeholder="Enter space name"
                            />
                            {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Space Type *
                            </label>
                            <select
                                value={formData.spaceType}
                                onChange={(e) => handleInputChange('spaceType', e.target.value)}
                                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white"
                            >
                                {SPACE_TYPES.map(type => (
                                    <option key={type.value} value={type.value}>
                                        {type.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-900 mb-2">
                                Area (sq ft) *
                            </label>
                            <input
                                type="number"
                                min="1"
                                value={formData.area}
                                onChange={(e) => handleInputChange('area', parseInt(e.target.value) || 0)}
                                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors.area ? 'border-red-500' : 'border-gray-300'}`}
                                placeholder="e.g. 500"
                            />
                            {errors.area && <p className="text-red-500 text-sm mt-1">{errors.area}</p>}
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-900 mb-2">
                                Description *
                            </label>
                            <textarea
                                value={formData.description}
                                onChange={(e) => handleInputChange('description', e.target.value)}
                                rows={4}
                                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors.description ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                placeholder="Describe your space..."
                            />
                            {errors.description && <p className="text-red-500 text-sm mt-1">{errors.description}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Capacity *
                            </label>
                            <input
                                type="number"
                                min="1"
                                value={formData.capacity}
                                onChange={(e) => handleInputChange('capacity', parseInt(e.target.value))}
                                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors.capacity ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                placeholder="Number of people"
                            />
                            {errors.capacity && <p className="text-red-500 text-sm mt-1">{errors.capacity}</p>}
                        </div>
                    </div>
                </div>

                {/* Location */}
                <div className="bg-white rounded-lg p-6 shadow-sm border">
                    <h2 className="text-lg font-semibold mb-4">Location</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Address *
                            </label>
                            <input
                                type="text"
                                value={formData.location.address}
                                onChange={(e) => handleInputChange('location.address', e.target.value)}
                                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors['location.address'] ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                placeholder="Street address"
                            />
                            {errors['location.address'] && <p className="text-red-500 text-sm mt-1">{errors['location.address']}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                City *
                            </label>
                            <input
                                type="text"
                                value={formData.location.city}
                                onChange={(e) => handleInputChange('location.city', e.target.value)}
                                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors['location.city'] ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                placeholder="City"
                            />
                            {errors['location.city'] && <p className="text-red-500 text-sm mt-1">{errors['location.city']}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                State *
                            </label>
                            <input
                                type="text"
                                value={formData.location.state}
                                onChange={(e) => handleInputChange('location.state', e.target.value)}
                                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors['location.state'] ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                placeholder="State"
                            />
                            {errors['location.state'] && <p className="text-red-500 text-sm mt-1">{errors['location.state']}</p>}
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Pincode *
                            </label>
                            <input
                                type="text"
                                value={formData.location.pincode}
                                onChange={(e) => handleInputChange('location.pincode', e.target.value)}
                                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors['location.pincode'] ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                placeholder="Pincode"
                            />
                            {errors['location.pincode'] && <p className="text-red-500 text-sm mt-1">{errors['location.pincode']}</p>}
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Country *
                            </label>
                            <input
                                type="text"
                                value={formData.location.country}
                                onChange={(e) => handleInputChange('location.country', e.target.value)}
                                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors['location.country'] ? 'border-red-500' : 'border-gray-300'}`}
                                placeholder="Country"
                            />
                            {errors['location.country'] && <p className="text-red-500 text-sm mt-1">{errors['location.country']}</p>}
                        </div>
                    </div>
                </div>

                {/* Pricing */}
                <div className="bg-white rounded-lg p-6 shadow-sm border">
                    <h2 className="text-lg font-semibold mb-4">Pricing</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Hourly Rate (₹)
                            </label>
                            <input
                                type="number"
                                min="0"
                                value={formData.pricing.hourlyRate}
                                onChange={(e) => handleInputChange('pricing.hourlyRate', parseFloat(e.target.value) || 0)}
                                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                placeholder="0"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Daily Rate (₹)
                            </label>
                            <input
                                type="number"
                                min="0"
                                value={formData.pricing.dailyRate}
                                onChange={(e) => handleInputChange('pricing.dailyRate', parseFloat(e.target.value) || 0)}
                                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                placeholder="0"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Weekly Rate (₹)
                            </label>
                            <input
                                type="number"
                                min="0"
                                value={formData.pricing.weeklyRate}
                                onChange={(e) => handleInputChange('pricing.weeklyRate', parseFloat(e.target.value) || 0)}
                                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                placeholder="0"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Monthly Rate (₹)
                            </label>
                            <input
                                type="number"
                                min="0"
                                value={formData.pricing.monthlyRate}
                                onChange={(e) => handleInputChange('pricing.monthlyRate', parseFloat(e.target.value) || 0)}
                                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                placeholder="0"
                            />
                        </div>
                    </div>
                </div>

                {/* Available Hours */}
                <div className="bg-white rounded-lg p-6 shadow-sm border">
                    <h2 className="text-lg font-semibold mb-4">Available Hours</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Opening Time
                            </label>
                            <input
                                type="time"
                                value={formData.availableHours.start}
                                onChange={(e) => handleInputChange('availableHours.start', e.target.value)}
                                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Closing Time
                            </label>
                            <input
                                type="time"
                                value={formData.availableHours.end}
                                onChange={(e) => handleInputChange('availableHours.end', e.target.value)}
                                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                        </div>
                    </div>
                </div>

                {/* Amenities */}
                <div className="bg-white rounded-lg p-6 shadow-sm border">
                    <h2 className="text-lg font-semibold mb-4">Amenities</h2>

                    {/* Common Amenities */}
                    <div className="mb-4">
                        <h3 className="text-md font-medium mb-2">Select from common amenities:</h3>
                        <div className="flex flex-wrap gap-2">
                            {COMMON_AMENITIES.map(amenity => (
                                <button
                                    key={amenity}
                                    type="button"
                                    onClick={() => formData.amenities.includes(amenity) ? removeAmenity(amenity) : addAmenity(amenity)}
                                    className={`px-3 py-1 rounded-full text-sm border transition-colors ${formData.amenities.includes(amenity)
                                        ? 'bg-blue-500 text-white border-blue-500'
                                        : 'bg-white text-gray-700 border-gray-300 hover:border-blue-500'
                                        }`}
                                >
                                    {amenity}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Custom Amenities */}
                    <div className="mb-4">
                        <h3 className="text-md font-medium mb-2">Add custom amenity:</h3>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={newAmenity}
                                onChange={(e) => setNewAmenity(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomAmenity())}
                                className="flex-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                placeholder="Enter custom amenity"
                            />
                            <button
                                type="button"
                                onClick={addCustomAmenity}
                                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                            >
                                <Plus size={16} />
                            </button>
                        </div>
                    </div>

                    {/* Selected Amenities */}
                    {formData.amenities.length > 0 && (
                        <div>
                            <h3 className="text-md font-medium mb-2">Selected amenities:</h3>
                            <div className="flex flex-wrap gap-2">
                                {formData.amenities.map(amenity => (
                                    <div
                                        key={amenity}
                                        className="flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                                    >
                                        {amenity}
                                        <button
                                            type="button"
                                            onClick={() => removeAmenity(amenity)}
                                            className="ml-1 hover:text-red-600"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Images */}
                <div className="bg-white rounded-lg p-6 shadow-sm border">
                    <h2 className="text-lg font-semibold mb-4">Images</h2>

                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Upload space images
                        </label>
                        <div className="flex items-center justify-center w-full">
                            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100">
                                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                    <Upload className="w-8 h-8 mb-4 text-gray-600" />
                                    <p className="mb-2 text-sm text-gray-600">
                                        <span className="font-semibold">Click to upload</span> or drag and drop
                                    </p>
                                    <p className="text-xs text-gray-600">PNG, JPG, GIF up to 5MB each</p>
                                </div>
                                <input
                                    type="file"
                                    multiple
                                    accept="image/*"
                                    onChange={handleImageUpload}
                                    className="hidden"
                                />
                            </label>
                        </div>
                    </div>

                    {/* Image Preview */}
                    {formData.images.length > 0 && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {formData.images.map((image, index) => (
                                <div key={index} className="relative">
                                    <div className="aspect-square bg-gray-200 rounded-lg overflow-hidden">
                                        {image.startsWith('data:image/') ? (
                                            <img
                                                src={image}
                                                alt={`Space image ${index + 1}`}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center">
                                                <span className="text-gray-800 text-sm font-medium">Image {index + 1}</span>
                                            </div>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => removeImage(index)}
                                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                                    >
                                        <X size={14} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Submit Buttons */}
                <div className="flex justify-end gap-4">
                    <button
                        type="button"
                        onClick={() => router.back()}
                        className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        {loading ? 'Creating...' : 'Create Space'}
                    </button>
                </div>
            </form>
        </div>
    );
}
