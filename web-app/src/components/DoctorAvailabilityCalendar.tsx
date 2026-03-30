import React, { useState, useEffect, useMemo } from 'react';
import Card from './ui/Card';
import Button from './ui/Button';
import { saveDoctorAvailability, getDoctorAvailability } from '../lib/api';
import { format } from 'date-fns';

// Time slot types
type TimeSlotStatus = 'available' | 'booked' | 'unavailable';
type ViewMode = 'day' | 'week' | 'month';

interface TimeSlot {
  id: string;
  date: Date;
  startTime: string; // format: "HH:MM"
  endTime: string; // format: "HH:MM"
  status: TimeSlotStatus;
  appointmentCount?: number;
}

// Day data structure
interface DayData {
  date: Date;
  slots: TimeSlot[];
  appointmentCount: number;
}

interface DoctorAvailabilityCalendarProps {
  initialDate?: Date;
  onTimeSlotClick?: (slot: TimeSlot) => void;
  onSetAvailability?: (slots: TimeSlot[]) => Promise<void>;
  showSetAvailabilityButton?: boolean;
}

const DoctorAvailabilityCalendar: React.FC<DoctorAvailabilityCalendarProps> = ({
  initialDate = new Date(),
  onTimeSlotClick,
  onSetAvailability,
  showSetAvailabilityButton = true,
}) => {
  // State
  const [selectedDate, setSelectedDate] = useState<Date>(initialDate);
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [previousViewMode, setPreviousViewMode] = useState<ViewMode | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [clickedDayPosition, setClickedDayPosition] = useState({ top: 0, left: 0 });
  const [isSettingAvailability, setIsSettingAvailability] = useState(false);
  const [selectedTimeSlots, setSelectedTimeSlots] = useState<TimeSlot[]>([]);
  const [availabilityData, setAvailabilityData] = useState<DayData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Generate time slots from 8am to 6pm with 30-minute intervals
  const generateTimeSlots = (date: Date, existingSlots: TimeSlot[] = []): TimeSlot[] => {
    const slots: TimeSlot[] = [];
    const startHour = 8;
    const endHour = 18;
    const intervalMinutes = 30;

    // Map of existing slots for quick lookup
    const existingSlotMap = new Map<string, TimeSlot>();
    existingSlots.forEach(slot => {
      const key = `${slot.date.toDateString()}-${slot.startTime}`;
      existingSlotMap.set(key, slot);
    });

    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute = 0; minute < 60; minute += intervalMinutes) {
        const startHourStr = hour.toString().padStart(2, '0');
        const startMinuteStr = minute.toString().padStart(2, '0');
        const startTimeStr = `${startHourStr}:${startMinuteStr}`;

        const endMinute = (minute + intervalMinutes) % 60;
        const endHour = hour + (minute + intervalMinutes >= 60 ? 1 : 0);
        const endHourStr = endHour.toString().padStart(2, '0');
        const endMinuteStr = endMinute.toString().padStart(2, '0');
        const endTimeStr = `${endHourStr}:${endMinuteStr}`;

        const slotDate = new Date(date);
        slotDate.setHours(hour, minute, 0, 0);

        const slotKey = `${slotDate.toDateString()}-${startTimeStr}`;
        const existingSlot = existingSlotMap.get(slotKey);

        if (existingSlot) {
          slots.push(existingSlot);
        } else {
          slots.push({
            id: `slot-${slotDate.getTime()}-${startTimeStr}`,
            date: slotDate,
            startTime: startTimeStr,
            endTime: endTimeStr,
            status: 'available',
          });
        }
      }
    }

    return slots;
  };

  // Fetch availability data from API
  const fetchAvailabilityData = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Get the date in YYYY-MM-DD format for API
      const formattedDate = format(selectedDate, 'yyyy-MM-dd');
      
      // Call API to get doctor availability
      const response = await getDoctorAvailability(formattedDate);
      
      // Transform the API response to our DayData format
      let days: DayData[] = [];
      
      if (viewMode === 'day') {
        days = [createDayData(selectedDate, response.slots || [])];
      } else if (viewMode === 'week') {
        const weekStart = new Date(selectedDate);
        weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // Start from Sunday
        
        for (let i = 0; i < 7; i++) {
          const date = new Date(weekStart);
          date.setDate(date.getDate() + i);
          
          // Format date for API
          const dayFormatted = format(date, 'yyyy-MM-dd');
          
          // Fetch data for this specific day
          try {
            const dayResponse = await getDoctorAvailability(dayFormatted);
            days.push(createDayData(date, dayResponse.slots || []));
          } catch (err) {
            // If we fail to get specific day data, create empty day
            days.push(createDayData(date, []));
          }
        }
      } else if (viewMode === 'month') {
        // ... similar to week view but for entire month
        // For simplicity in this implementation, we'll use empty slots
        const monthStart = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
        const monthEnd = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0);
        
        // Include previous month days to start from Sunday
        const startDay = monthStart.getDay();
        const firstDay = new Date(monthStart);
        firstDay.setDate(firstDay.getDate() - startDay);
        
        // Generate days until we reach the end of the month plus enough days to end on Saturday
        const currentDay = new Date(firstDay);
        while (
          currentDay <= monthEnd || 
          currentDay.getDay() !== 0 // Continue until we reach Sunday
        ) {
          days.push(createDayData(currentDay, []));
          const nextDay = new Date(currentDay);
          nextDay.setDate(nextDay.getDate() + 1);
          currentDay.setTime(nextDay.getTime());
        }
      }

      setAvailabilityData(days);
    } catch (error) {
      console.error('Error fetching availability data:', error);
      setError('Failed to load availability data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Create day data using API response
  const createDayData = (date: Date, apiSlots: any[] = []): DayData => {
    // Generate base slots for the day
    const generatedSlots = generateTimeSlots(date);
    
    // Map API slots to our format
    if (apiSlots.length > 0) {
      apiSlots.forEach(apiSlot => {
        // Find matching generated slot by time
        const matchingSlot = generatedSlots.find(
          slot => slot.startTime === apiSlot.startTime && slot.endTime === apiSlot.endTime
        );
        
        if (matchingSlot) {
          // Update the slot with API data
          matchingSlot.status = apiSlot.isAvailable ? 'available' : 'unavailable';
        }
      });
    }
    
    return {
      date: new Date(date),
      slots: generatedSlots,
      appointmentCount: apiSlots.filter(s => s.isAvailable).length || 0,
    };
  };

  // Effect to fetch data when view mode or selected date changes
  useEffect(() => {
    fetchAvailabilityData();
  }, [viewMode, selectedDate]);

  // Handle time slot click
  const handleTimeSlotClick = (slot: TimeSlot) => {
    if (isSettingAvailability) {
      // When setting availability, toggle the selected status
      setSelectedTimeSlots(prev => {
        const isSelected = prev.some(s => s.id === slot.id);
        if (isSelected) {
          return prev.filter(s => s.id !== slot.id);
        } else {
          return [...prev, slot];
        }
      });
    } else if (onTimeSlotClick) {
      // Normal mode, trigger the callback
      onTimeSlotClick(slot);
    }
  };

  // Handle save availability
  const handleSaveAvailability = async () => {
    try {
      // Format the selected slots for the API
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      const apiSlots = selectedTimeSlots.map(slot => ({
        startTime: slot.startTime,
        endTime: slot.endTime,
        isAvailable: true
      }));
      
      // Save to API
      await saveDoctorAvailability(dateStr, apiSlots);
      
      // If there's a custom handler, call it as well
      if (onSetAvailability) {
        await onSetAvailability(selectedTimeSlots);
      }
      
      // Reset state
      setIsSettingAvailability(false);
      setSelectedTimeSlots([]);
      
      // Refresh data
      fetchAvailabilityData();
    } catch (error) {
      console.error('Error saving availability:', error);
      setError('Failed to save availability. Please try again.');
    }
  };

  // Handle cancel setting availability
  const handleCancelAvailability = () => {
    setIsSettingAvailability(false);
    setSelectedTimeSlots([]);
  };

  // Render time slot grid for a single day
  const renderDayGrid = (day: DayData) => {
    return (
      <div className="grid grid-cols-1 gap-2 mt-2">
        {day.slots.map(slot => {
          // Determine the slot style based on status
          let slotClassName = "p-2 rounded flex justify-between items-center cursor-pointer transition-all duration-200 shadow-sm border";
          
          if (isSettingAvailability) {
            const isSelected = selectedTimeSlots.some(s => s.id === slot.id);
            if (isSelected) {
              slotClassName += " bg-[#0ea5e9] text-white border-[#0284c7] transform scale-102 shadow-md";
            } else {
              slotClassName += " bg-[#f0f9ff] hover:bg-[#bae6fd] border-[#e0f2fe] hover:shadow-md hover:-translate-y-0.5";
            }
          } else {
            switch (slot.status) {
              case 'available':
                slotClassName += " bg-[#f0f9ff] hover:bg-[#bae6fd] text-[#0369a1] border-[#e0f2fe] hover:shadow-md hover:-translate-y-0.5";
                break;
              case 'booked':
                slotClassName += " bg-[#fee2e2] hover:bg-[#fecaca] text-[#b91c1c] border-[#fca5a5] hover:shadow-md hover:-translate-y-0.5";
                break;
              case 'unavailable':
                slotClassName += " bg-[#e5e7eb] text-[#6b7280] cursor-not-allowed opacity-70 border-[#d1d5db]";
                break;
              default:
                slotClassName += " bg-[#f0f9ff] hover:bg-[#bae6fd] border-[#e0f2fe]";
            }
          }
          
          return (
            <div 
              key={slot.id} 
              className={slotClassName}
              onClick={() => slot.status !== 'unavailable' && handleTimeSlotClick(slot)}
            >
              <span className="text-sm font-medium">
                {slot.startTime} - {slot.endTime}
              </span>
              {slot.status === 'booked' && slot.appointmentCount && (
                <span className="text-xs px-2 py-1 bg-white rounded-full">
                  {slot.appointmentCount} {slot.appointmentCount === 1 ? 'appt' : 'appts'}
                </span>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // Render week view
  const renderWeekView = () => {
    if (availabilityData.length < 7) return null;
    
    return (
      <div className="grid grid-cols-7 gap-4">
        {availabilityData.map((day, index) => {
          const isToday = new Date().toDateString() === day.date.toDateString();
          const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
          const dayName = dayNames[day.date.getDay()];
          const dayOfMonth = day.date.getDate();
          
          return (
            <div key={index} className="min-w-0">
              <div className={`text-center p-2 rounded-t font-medium ${isToday ? 'bg-[#0ea5e9] text-white' : 'bg-[#f0f9ff] text-[#0369a1]'}`}>
                <div>{dayName}</div>
                <div className={`rounded-full w-7 h-7 flex items-center justify-center mx-auto ${isToday ? 'bg-white text-[#0ea5e9]' : ''}`}>
                  {dayOfMonth}
                </div>
              </div>
              <div className="mt-2 space-y-1">
                {day.slots
                  .filter((_, idx) => idx % 4 === 0) // Show fewer slots in week view
                  .map(slot => {
                    let bgColor = '';
                    let textColor = '';
                    
                    switch (slot.status) {
                      case 'available':
                        bgColor = 'bg-[#f0f9ff]';
                        textColor = 'text-[#0369a1]';
                        break;
                      case 'booked':
                        bgColor = 'bg-[#fee2e2]';
                        textColor = 'text-[#b91c1c]';
                        break;
                      case 'unavailable':
                        bgColor = 'bg-[#e5e7eb]';
                        textColor = 'text-[#6b7280]';
                        break;
                    }
                    
                    return (
                      <div
                        key={slot.id}
                        className={`p-1 text-xs rounded ${bgColor} ${textColor}`}
                      >
                        {slot.startTime}
                      </div>
                    );
                  })}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // Render month view
  const renderMonthView = () => {
    // Calculate number of weeks
    const weeks = Math.ceil(availabilityData.length / 7);
    
    return (
      <div className="grid grid-cols-7 gap-2">
        {/* Day name headers */}
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="text-center py-2 text-[#0369a1] font-medium text-sm">
            {day}
          </div>
        ))}
        
        {/* Calendar days */}
        {availabilityData.map((day, index) => {
          const isToday = new Date().toDateString() === day.date.toDateString();
          const isCurrentMonth = day.date.getMonth() === selectedDate.getMonth();
          
          // Density indicator based on appointment count
          const getDensityIndicator = () => {
            if (day.appointmentCount === 0) return null;
            
            let indicatorColor = '';
            if (day.appointmentCount < 5) {
              indicatorColor = 'bg-green-400';
            } else if (day.appointmentCount < 10) {
              indicatorColor = 'bg-yellow-400';
            } else {
              indicatorColor = 'bg-red-400';
            }
            
            return (
              <div className="flex justify-center mt-1">
                <div className={`w-2 h-2 rounded-full ${indicatorColor}`}></div>
              </div>
            );
          };
          
          return (
            <div 
              key={index}
              className={`
                aspect-square p-1 rounded flex flex-col text-center
                ${isToday ? 'ring-2 ring-[#0ea5e9]' : ''}
                ${!isCurrentMonth ? 'opacity-40' : ''}
                cursor-pointer hover:bg-[#f0f9ff] transition-all duration-300
              `}
              onClick={(e) => {
                // Get the position of the clicked day for transition animation
                const rect = e.currentTarget.getBoundingClientRect();
                setClickedDayPosition({ 
                  top: rect.top, 
                  left: rect.left
                });
                
                // Set previous view mode before changing
                setPreviousViewMode('month');
                setIsTransitioning(true);
                
                // Set the selected date and change view mode
                setSelectedDate(new Date(day.date));
                
                // Use setTimeout to create a slight delay for better animation effect
                setTimeout(() => {
                  setViewMode('day');
                  setTimeout(() => {
                    setIsTransitioning(false);
                  }, 300);
                }, 50);
              }}
            >
              <div 
                className={`
                  rounded-full w-6 h-6 flex items-center justify-center mx-auto
                  ${isToday ? 'bg-[#0ea5e9] text-white' : ''}
                `}
              >
                {day.date.getDate()}
              </div>
              
              {getDensityIndicator()}
              
              <div className="mt-auto text-xs">
                {day.appointmentCount > 0 && (
                  <span>{day.appointmentCount} appt{day.appointmentCount !== 1 ? 's' : ''}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // Render view based on current mode
  const renderView = () => {
    if (isLoading) {
      return (
        <div className="flex justify-center items-center h-64">
          <div className="loading-api"></div>
        </div>
      );
    }

    switch (viewMode) {
      case 'day':
        return renderDayGrid(availabilityData[0] || { date: selectedDate, slots: [], appointmentCount: 0 });
      case 'week':
        return renderWeekView();
      case 'month':
        return renderMonthView();
      default:
        return null;
    }
  };

  // Date navigation
  const navigateDate = (amount: number) => {
    const newDate = new Date(selectedDate);
    
    switch (viewMode) {
      case 'day':
        newDate.setDate(newDate.getDate() + amount);
        break;
      case 'week':
        newDate.setDate(newDate.getDate() + amount * 7);
        break;
      case 'month':
        newDate.setMonth(newDate.getMonth() + amount);
        break;
    }
    
    setSelectedDate(newDate);
  };

  // Format date for display
  const formatDateRange = () => {
    const formatter = new Intl.DateTimeFormat('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
    
    if (viewMode === 'day') {
      return formatter.format(selectedDate);
    } else if (viewMode === 'week' && availabilityData.length >= 7) {
      return `${formatter.format(availabilityData[0].date)} - ${formatter.format(availabilityData[6].date)}`;
    } else if (viewMode === 'month') {
      return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(selectedDate);
    }
    
    return formatter.format(selectedDate);
  };

  // Handle view mode change
  const handleViewModeChange = (newMode: ViewMode) => {
    if (newMode === viewMode) return;
    
    setPreviousViewMode(viewMode);
    setIsTransitioning(true);
    
    // Slight delay before changing view mode for animation
    setTimeout(() => {
      setViewMode(newMode);
      setTimeout(() => {
        setIsTransitioning(false);
      }, 300);
    }, 50);
  };

  return (
    <Card
      variant="gradient"
      title="Doctor Availability Calendar"
      titleAction={
        isSettingAvailability ? (
          <div className="flex space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCancelAvailability}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSaveAvailability}
            >
              Save
            </Button>
          </div>
        ) : (
          showSetAvailabilityButton && (
            <Button
              variant="gradient"
              size="sm"
              onClick={() => setIsSettingAvailability(true)}
              className="transform transition-all duration-200 hover:scale-105"
            >
              Set Availability
            </Button>
          )
        )
      }
      padding="md"
      className="shadow-md hover:shadow-lg transition-shadow duration-300 border border-[#e0f2fe]"
    >
      <div className="mb-6">
        {/* Calendar Controls */}
        <div className="flex justify-between items-center mb-4 bg-white p-3 rounded-lg shadow-sm border border-[#e0f2fe]">
          <div className="flex items-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateDate(-1)}
              className="flex items-center hover:bg-[#f0f9ff] border-[#e0f2fe] transition-all"
              icon={
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              }
            >
              Previous
            </Button>
            <span className="mx-4 font-medium text-[#0c4a6e]">{formatDateRange()}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateDate(1)}
              className="flex items-center hover:bg-[#f0f9ff] border-[#e0f2fe] transition-all"
              rightIcon={
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              }
            >
              Next
            </Button>
          </div>
          <div className="flex border rounded-md overflow-hidden shadow-sm border-[#e0f2fe]">
            <button
              className={`px-3 py-1 text-sm ${viewMode === 'day' ? 'bg-[#0ea5e9] text-white' : 'bg-white text-[#0369a1] hover:bg-[#f0f9ff]'} transition-colors`}
              onClick={() => handleViewModeChange('day')}
            >
              Day
            </button>
            <button
              className={`px-3 py-1 text-sm ${viewMode === 'week' ? 'bg-[#0ea5e9] text-white' : 'bg-white text-[#0369a1] hover:bg-[#f0f9ff]'} transition-colors`}
              onClick={() => handleViewModeChange('week')}
            >
              Week
            </button>
            <button
              className={`px-3 py-1 text-sm ${viewMode === 'month' ? 'bg-[#0ea5e9] text-white' : 'bg-white text-[#0369a1] hover:bg-[#f0f9ff]'} transition-colors`}
              onClick={() => handleViewModeChange('month')}
            >
              Month
            </button>
          </div>
        </div>

        {/* Calendar View */}
        <div className="bg-white p-4 rounded-lg shadow-sm border border-[#e0f2fe] overflow-hidden relative">
          <div className={`transition-all duration-300 transform ${isTransitioning ? 'scale-90 opacity-0' : 'scale-100 opacity-100'}`}>
            {renderView()}
          </div>

          {/* Back button for day view */}
          {viewMode === 'day' && previousViewMode === 'month' && (
            <button 
              className="absolute top-2 left-2 p-1 bg-[#f0f9ff] rounded-full hover:bg-[#bae6fd] transition-colors"
              onClick={() => handleViewModeChange('month')}
            >
              <svg className="w-5 h-5 text-[#0369a1]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center space-x-4 space-y-2 md:space-y-0 bg-[#f0f9ff] p-3 rounded-lg text-sm border border-[#e0f2fe]">
        <div className="flex items-center px-2">
          <div className="w-4 h-4 bg-[#f0f9ff] border border-[#e0f2fe] rounded mr-2"></div>
          <span className="text-[#0369a1]">Available</span>
        </div>
        <div className="flex items-center px-2">
          <div className="w-4 h-4 bg-[#fee2e2] border border-[#fca5a5] rounded mr-2"></div>
          <span className="text-[#b91c1c]">Booked</span>
        </div>
        <div className="flex items-center px-2">
          <div className="w-4 h-4 bg-[#e5e7eb] border border-[#d1d5db] rounded mr-2"></div>
          <span className="text-[#6b7280]">Unavailable</span>
        </div>
        {viewMode === 'month' && (
          <>
            <div className="flex items-center px-2">
              <div className="w-4 h-4 flex items-center justify-center">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
              </div>
              <span className="ml-2 text-green-700">Light</span>
            </div>
            <div className="flex items-center px-2">
              <div className="w-4 h-4 flex items-center justify-center">
                <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
              </div>
              <span className="ml-2 text-yellow-700">Medium</span>
            </div>
            <div className="flex items-center px-2">
              <div className="w-4 h-4 flex items-center justify-center">
                <div className="w-2 h-2 bg-red-400 rounded-full"></div>
              </div>
              <span className="ml-2 text-red-700">Heavy</span>
            </div>
          </>
        )}
      </div>
    </Card>
  );
};

export default DoctorAvailabilityCalendar; 