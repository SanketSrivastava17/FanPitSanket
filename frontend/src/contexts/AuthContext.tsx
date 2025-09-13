'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Types
export interface User {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: 'consumer' | 'brand_owner' | 'staff';
    isEmailVerified: boolean;
}

export interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (userData: RegisterData) => Promise<void>;
    logout: () => void;
    getToken: () => string | null;
}

export interface RegisterData {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone: string;
    role: 'consumer' | 'brand_owner' | 'staff';
}

// API Base URL
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4004';

// Create Context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Custom hook to use auth context
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

// Auth Provider Component
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [mounted, setMounted] = useState(false);
    const router = useRouter();

    // Get token from localStorage
    const getToken = () => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('token');
        }
        return null;
    };

    // Set token in localStorage
    const setToken = (token: string) => {
        if (typeof window !== 'undefined') {
            localStorage.setItem('token', token);
        }
    };

    // Remove token from localStorage
    const removeToken = () => {
        if (typeof window !== 'undefined') {
            localStorage.removeItem('token');
        }
    };

    // Fetch user profile
    const fetchUserProfile = async (token: string) => {
        try {
            const response = await fetch(`${API_BASE}/auth/profile`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const userData = await response.json();
                setUser(userData);
            } else {
                // Token is invalid, remove it
                removeToken();
                setUser(null);
            }
        } catch (error) {
            console.error('Error fetching user profile:', error);
            removeToken();
            setUser(null);
        } finally {
            setIsLoading(false);
        }
    };

    // Login function
    const login = async (email: string, password: string) => {
        try {
            const response = await fetch(`${API_BASE}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password }),
            });

            const data = await response.json();

            if (response.ok) {
                setToken(data.access_token);
                setUser(data.user);

                // Redirect based on user role
                switch (data.user.role) {
                    case 'consumer':
                        router.push('/dashboard/consumer');
                        break;
                    case 'brand_owner':
                        router.push('/dashboard/brand-owner');
                        break;
                    case 'staff':
                        router.push('/dashboard/staff');
                        break;
                    default:
                        router.push('/dashboard');
                }
            } else {
                throw new Error(data.message || 'Login failed');
            }
        } catch (error) {
            console.error('Login error:', error);
            throw error;
        }
    };

    // Register function
    const register = async (userData: RegisterData) => {
        try {
            const response = await fetch(`${API_BASE}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(userData),
            });

            const data = await response.json();

            if (response.ok) {
                setToken(data.access_token);
                setUser(data.user);

                // Redirect based on user role
                switch (data.user.role) {
                    case 'consumer':
                        router.push('/dashboard/consumer');
                        break;
                    case 'brand_owner':
                        router.push('/dashboard/brand-owner');
                        break;
                    case 'staff':
                        router.push('/dashboard/staff');
                        break;
                    default:
                        router.push('/dashboard');
                }
            } else {
                throw new Error(data.message || 'Registration failed');
            }
        } catch (error) {
            console.error('Registration error:', error);
            throw error;
        }
    };

    // Logout function
    const logout = () => {
        removeToken();
        setUser(null);
        router.push('/auth/login');
    };

    // Check for existing token on mount
    useEffect(() => {
        setMounted(true);
        const token = getToken();
        if (token) {
            fetchUserProfile(token);
        } else {
            setIsLoading(false);
        }
    }, []);

    // Prevent hydration mismatch by not rendering until mounted
    if (!mounted) {
        return null;
    }

    const value: AuthContextType = {
        user,
        isLoading,
        login,
        register,
        logout,
        getToken,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
