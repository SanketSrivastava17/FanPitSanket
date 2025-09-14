'use client';

import { useState, useEffect } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock, Users, DollarSign } from 'lucide-react';

interface TimeSlot {
    time: string;
    available: boolean;
    price: number;
    bookings?: number;
}

interface CalendarDay {
    date: Date;
    day: number;
    isCurrentMonth: boolean;
    isToday: boolean;
    isPast: boolean;
    timeSlots: TimeSlot[];
}

interface AvailabilityCalendarProps {
    spaceId: string;
    spaceCapacity: number;
    onDateSelect: (date: Date) => void;
    onTimeSlotSelect: (date: Date, timeSlot: string) => void;
    selectedDate?: Date;
    selectedTimeSlot?: string;
}

export default function AvailabilityCalendar({
    spaceId,
    spaceCapacity,
    onDateSelect,
    onTimeSlotSelect,
    selectedDate,
    selectedTimeSlot
}: AvailabilityCalendarProps) {
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [calendarDays, setCalendarDays] = useState<CalendarDay[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedDay, setSelectedDay] = useState<Date | null>(selectedDate || null);

    // Fetch availability for a specific date
    const fetchAvailability = async (date: Date): Promise<TimeSlot[]> => {
        try {
            const dateString = date.toISOString().split('T')[0];
            const response = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4001'}/spaces/${spaceId}/availability?date=${dateString}`
            );

            if (response.ok) {
                const data = await response.json();
                return data.timeSlots.map((slot: any) => ({
                    time: slot.time,
                    available: slot.available,
                    price: slot.price,
                    bookings: slot.bookings
                }));
            } else {
                console.error('Failed to fetch availability');
                return [];
            }
        } catch (error) {
            console.error('Error fetching availability:', error);
            return [];
        }
    };

    // Generate calendar days
    const generateCalendarDays = () => {
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const startDate = new Date(firstDay);
        startDate.setDate(startDate.getDate() - firstDay.getDay());

        const days: CalendarDay[] = [];
        const today = new Date();

        for (let i = 0; i < 42; i++) {
            const date = new Date(startDate);
            date.setDate(startDate.getDate() + i);

            const isCurrentMonth = date.getMonth() === month;
            const isToday = date.toDateString() === today.toDateString();
            const isPast = date < today;

            days.push({
                date: new Date(date),
                day: date.getDate(),
                isCurrentMonth,
                isToday,
                isPast,
                timeSlots: [] // Will be loaded when day is selected
            });
        }

        setCalendarDays(days);
    };

    useEffect(() => {
        generateCalendarDays();
    }, [currentMonth, spaceId]);

    const navigateMonth = (direction: 'prev' | 'next') => {
        const newMonth = new Date(currentMonth);
        newMonth.setMonth(currentMonth.getMonth() + (direction === 'next' ? 1 : -1));
        setCurrentMonth(newMonth);
    };

    const handleDateClick = async (day: CalendarDay) => {
        if (day.isPast || !day.isCurrentMonth) return;

        setSelectedDay(day.date);
        onDateSelect(day.date);

        // Fetch availability for this date
        setLoading(true);
        const timeSlots = await fetchAvailability(day.date);

        // Update the calendar days with the fetched time slots
        setCalendarDays(prevDays =>
            prevDays.map(prevDay =>
                prevDay.date.toDateString() === day.date.toDateString()
                    ? { ...prevDay, timeSlots }
                    : prevDay
            )
        );
        setLoading(false);
    };

    const handleTimeSlotClick = (timeSlot: TimeSlot) => {
        if (!selectedDay || !timeSlot.available) return;

        onTimeSlotSelect(selectedDay, timeSlot.time);
    };

    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    return (
        <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-lg overflow-hidden">
            {/* Calendar Header */}
            <div className="bg-indigo-600 text-white p-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold flex items-center gap-2">
                        <Calendar className="w-5 h-5" />
                        Select Date & Time
                    </h2>
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => navigateMonth('prev')}
                            className="p-2 hover:bg-indigo-700 rounded-full transition-colors"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                        <h3 className="text-lg font-medium min-w-[200px] text-center">
                            {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                        </h3>
                        <button
                            onClick={() => navigateMonth('next')}
                            className="p-2 hover:bg-indigo-700 rounded-full transition-colors"
                        >
                            <ChevronRight className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </div>

            <div className="flex">
                {/* Calendar Grid */}
                <div className="flex-1 p-4">
                    {/* Day Headers */}
                    <div className="grid grid-cols-7 gap-1 mb-2">
                        {dayNames.map(day => (
                            <div key={day} className="p-2 text-center text-sm font-medium text-gray-500">
                                {day}
                            </div>
                        ))}
                    </div>

                    {/* Calendar Days */}
                    <div className="grid grid-cols-7 gap-1">
                        {calendarDays.map((day, index) => (
                            <button
                                key={index}
                                onClick={() => handleDateClick(day)}
                                disabled={day.isPast || !day.isCurrentMonth}
                                className={`
                                    p-2 h-12 text-sm font-medium rounded-lg transition-all duration-200
                                    ${day.isPast || !day.isCurrentMonth
                                        ? 'text-gray-300 cursor-not-allowed'
                                        : 'text-gray-700 hover:bg-indigo-50 cursor-pointer'
                                    }
                                    ${day.isToday ? 'bg-indigo-100 text-indigo-700 font-bold' : ''}
                                    ${selectedDay?.toDateString() === day.date.toDateString()
                                        ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                                        : ''
                                    }
                                `}
                            >
                                {day.day}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Time Slots Panel */}
                {selectedDay && (
                    <div className="w-80 border-l border-gray-200 p-4">
                        <h3 className="text-lg font-semibold mb-4 text-gray-800">
                            Available Times
                        </h3>
                        <p className="text-sm text-gray-600 mb-4">
                            {selectedDay.toLocaleDateString('en-US', {
                                weekday: 'long',
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                            })}
                        </p>

                        <div className="space-y-2 max-h-96 overflow-y-auto">
                            {calendarDays
                                .find(day => day.date.toDateString() === selectedDay.toDateString())
                                ?.timeSlots.map((slot, index) => (
                                    <button
                                        key={index}
                                        onClick={() => handleTimeSlotClick(slot)}
                                        disabled={!slot.available}
                                        className={`
                                        w-full p-3 rounded-lg border text-left transition-all duration-200
                                        ${!slot.available
                                                ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed'
                                                : selectedTimeSlot === slot.time
                                                    ? 'bg-indigo-600 border-indigo-600 text-white'
                                                    : 'bg-white border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 cursor-pointer'
                                            }
                                    `}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="flex items-center gap-2">
                                                <Clock className="w-4 h-4" />
                                                {slot.time}
                                            </span>
                                            <span className="flex items-center gap-1 text-sm">
                                                <DollarSign className="w-3 h-3" />
                                                ₹{slot.price}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between mt-1 text-xs">
                                            <span className={`
                                            flex items-center gap-1
                                            ${!slot.available ? 'text-gray-400' : 'text-gray-600'}
                                        `}>
                                                <Users className="w-3 h-3" />
                                                {slot.bookings}/{spaceCapacity} booked
                                            </span>
                                            <span className={`
                                            px-2 py-1 rounded-full text-xs font-medium
                                            ${slot.available
                                                    ? 'bg-green-100 text-green-800'
                                                    : 'bg-red-100 text-red-800'
                                                }
                                        `}>
                                                {slot.available ? 'Available' : 'Full'}
                                            </span>
                                        </div>
                                    </button>
                                ))}
                        </div>

                        {/* Legend */}
                        <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                            <h4 className="text-sm font-medium text-gray-700 mb-2">Legend</h4>
                            <div className="space-y-1 text-xs text-gray-600">
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 bg-indigo-600 rounded"></div>
                                    <span>Selected</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 bg-green-100 border border-green-200 rounded"></div>
                                    <span>Available</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 bg-gray-100 border border-gray-200 rounded"></div>
                                    <span>Fully booked</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {loading && (
                <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
            )}
        </div>
    );
}
