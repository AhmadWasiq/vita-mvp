import React, { useState, useEffect } from 'react';
import Button from './ui/Button';

interface TimeRange {
  start: string;
  end: string;
}

interface AvailabilityDay {
  date: Date;
  timeRanges: TimeRange[];
  isAvailable: boolean;
}

interface AvailabilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (availabilityData: AvailabilityDay[]) => Promise<void>;
  initialDate?: Date;
  initialView?: 'day' | 'week' | 'month';
  existingAvailability?: AvailabilityDay[];
}

const AvailabilityModal: React.FC<AvailabilityModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialDate = new Date(),
  initialView = 'day',
  existingAvailability = [],
}) => {
  // State
  const [selectedDate, setSelectedDate] = useState<Date>(initialDate);
  const [currentView, setCurrentView] = useState<'day' | 'week' | 'month'>(initialView);
  const [availabilityData, setAvailabilityData] = useState<AvailabilityDay[]>(existingAvailability);
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  // Time slot options (30-minute intervals from 8am to 6pm)
  const timeSlotOptions = generateTimeSlotOptions();

  // Reset when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedDate(new Date(initialDate));
      setCurrentView(initialView);
      setAvailabilityData(existingAvailability.length > 0 
        ? [...existingAvailability] 
        : []);
      setSelectedDay(null);
    }
  }, [isOpen, initialDate, initialView, existingAvailability.length]);

  // Generate time slot options
  function generateTimeSlotOptions(): string[] {
    const slots = [];
    for (let hour = 8; hour < 18; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const hourStr = hour.toString().padStart(2, '0');
        const minuteStr = minute.toString().padStart(2, '0');
        slots.push(`${hourStr}:${minuteStr}`);
      }
    }
    return slots;
  }

  // Get days to display based on current view
  const getDaysToDisplay = (): Date[] => {
    const days: Date[] = [];
    
    if (currentView === 'day') {
      days.push(new Date(selectedDate));
    } else if (currentView === 'week') {
      // Start from first day of week (Sunday)
      const startOfWeek = new Date(selectedDate);
      startOfWeek.setDate(selectedDate.getDate() - selectedDate.getDay());
      
      // Add 7 days
      for (let i = 0; i < 7; i++) {
        const day = new Date(startOfWeek);
        day.setDate(startOfWeek.getDate() + i);
        days.push(day);
      }
    } else if (currentView === 'month') {
      // Start from first day of month
      const firstDayOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
      
      // If month doesn't start on Sunday, include days from previous month
      const startDay = firstDayOfMonth.getDay();
      const firstDisplayDay = new Date(firstDayOfMonth);
      firstDisplayDay.setDate(firstDisplayDay.getDate() - startDay);
      
      // Add days until we fill 6 weeks (42 days) to ensure we show the full month
      for (let i = 0; i < 42; i++) {
        const day = new Date(firstDisplayDay);
        day.setDate(firstDisplayDay.getDate() + i);
        days.push(day);
      }
    }
    
    return days;
  };

  // Toggle availability for a day
  const toggleDayAvailability = (date: Date) => {
    const dateString = date.toDateString();
    
    setAvailabilityData(prevData => {
      // Check if day exists in current data
      const existingDayIndex = prevData.findIndex(day => day.date.toDateString() === dateString);
      
      if (existingDayIndex >= 0) {
        // Day exists, toggle its availability
        const newData = [...prevData];
        newData[existingDayIndex] = {
          ...newData[existingDayIndex],
          isAvailable: !newData[existingDayIndex].isAvailable,
        };
        return newData;
      } else {
        // Day doesn't exist, add it with default availability
        return [
          ...prevData,
          {
            date: new Date(date),
            timeRanges: [{ start: '09:00', end: '17:00' }],
            isAvailable: true,
          },
        ];
      }
    });
    
    // If in day view, automatically select the day for detailed editing
    if (currentView === 'day') {
      setSelectedDay(date);
    }
  };

  // Add a time range to the selected day
  const addTimeRange = () => {
    if (!selectedDay) return;
    
    setAvailabilityData(prevData => {
      const dateString = selectedDay.toDateString();
      const dayIndex = prevData.findIndex(day => day.date.toDateString() === dateString);
      
      if (dayIndex >= 0) {
        const newData = [...prevData];
        newData[dayIndex] = {
          ...newData[dayIndex],
          timeRanges: [
            ...newData[dayIndex].timeRanges,
            { start: '09:00', end: '17:00' }, // Default time range
          ],
        };
        return newData;
      }
      
      return prevData;
    });
  };

  // Remove a time range from the selected day
  const removeTimeRange = (rangeIndex: number) => {
    if (!selectedDay) return;
    
    setAvailabilityData(prevData => {
      const dateString = selectedDay.toDateString();
      const dayIndex = prevData.findIndex(day => day.date.toDateString() === dateString);
      
      if (dayIndex >= 0) {
        const newData = [...prevData];
        const newTimeRanges = [...newData[dayIndex].timeRanges];
        newTimeRanges.splice(rangeIndex, 1);
        
        newData[dayIndex] = {
          ...newData[dayIndex],
          timeRanges: newTimeRanges,
        };
        
        return newData;
      }
      
      return prevData;
    });
  };

  // Update a time range
  const updateTimeRange = (rangeIndex: number, field: 'start' | 'end', value: string) => {
    if (!selectedDay) return;
    
    setAvailabilityData(prevData => {
      const dateString = selectedDay.toDateString();
      const dayIndex = prevData.findIndex(day => day.date.toDateString() === dateString);
      
      if (dayIndex >= 0) {
        const newData = [...prevData];
        const newTimeRanges = [...newData[dayIndex].timeRanges];
        
        newTimeRanges[rangeIndex] = {
          ...newTimeRanges[rangeIndex],
          [field]: value,
        };
        
        newData[dayIndex] = {
          ...newData[dayIndex],
          timeRanges: newTimeRanges,
        };
        
        return newData;
      }
      
      return prevData;
    });
  };

  // Handle save
  const handleSave = async () => {
    try {
      setIsLoading(true);
      await onSave(availabilityData);
      onClose();
    } catch (error) {
      console.error('Error saving availability:', error);
      // Handle error
    } finally {
      setIsLoading(false);
    }
  };

  // Format date for display
  const formatDate = (date: Date): string => {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(date);
  };

  // Check if a day is available
  const isDayAvailable = (date: Date): boolean => {
    const dayData = availabilityData.find(day => day.date.toDateString() === date.toDateString());
    return dayData ? dayData.isAvailable : false;
  };

  // Get time ranges for a day
  const getTimeRangesForDay = (date: Date): TimeRange[] => {
    const dayData = availabilityData.find(day => day.date.toDateString() === date.toDateString());
    return dayData ? dayData.timeRanges : [];
  };

  // Navigate between months/weeks
  const navigateDate = (amount: number) => {
    const newDate = new Date(selectedDate);
    
    if (currentView === 'day') {
      newDate.setDate(newDate.getDate() + amount);
    } else if (currentView === 'week') {
      newDate.setDate(newDate.getDate() + amount * 7);
    } else if (currentView === 'month') {
      newDate.setMonth(newDate.getMonth() + amount);
    }
    
    setSelectedDate(newDate);
  };

  // Check if day is in current month (for month view styling)
  const isInCurrentMonth = (date: Date): boolean => {
    return date.getMonth() === selectedDate.getMonth();
  };

  // Render day cells for month/week view
  const renderDayCell = (date: Date) => {
    const isToday = date.toDateString() === new Date().toDateString();
    const isAvailable = isDayAvailable(date);
    const isSelected = selectedDay?.toDateString() === date.toDateString();
    
    return (
      <div
        key={date.toISOString()}
        className={`
          relative p-2 rounded-md cursor-pointer min-h-16
          ${isSelected ? 'ring-2 ring-[#0ea5e9]' : ''}
          ${isAvailable ? 'bg-[#f0f9ff] hover:bg-[#bae6fd]' : 'bg-white hover:bg-gray-50'}
          ${currentView === 'month' && !isInCurrentMonth(date) ? 'opacity-40' : ''}
          ${isToday ? 'font-bold' : ''}
        `}
        onClick={() => setSelectedDay(date)}
        onDoubleClick={() => toggleDayAvailability(date)}
      >
        <div className="flex justify-between items-start">
          <span className={`text-sm ${isToday ? 'text-[#0ea5e9]' : ''}`}>
            {date.getDate()}
          </span>
          {isAvailable && (
            <span 
              className="h-2 w-2 rounded-full bg-green-500"
              title="Available"
            ></span>
          )}
        </div>
        
        {isAvailable && currentView !== 'month' && (
          <div className="mt-1 text-xs text-gray-500">
            {getTimeRangesForDay(date).map((range, idx) => (
              <div key={idx}>
                {range.start} - {range.end}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // Format date range for header
  const getHeaderDateText = (): string => {
    if (currentView === 'day') {
      return formatDate(selectedDate);
    } else if (currentView === 'week') {
      const daysToDisplay = getDaysToDisplay();
      if (daysToDisplay.length >= 7) {
        return `${formatDate(daysToDisplay[0])} - ${formatDate(daysToDisplay[6])}`;
      }
      return formatDate(selectedDate);
    } else if (currentView === 'month') {
      return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(selectedDate);
    }
    
    return '';
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center"
      aria-modal="true"
      role="dialog"
    >
      {/* Semi-transparent backdrop with blur effect */}
      <div 
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      ></div>
      
      {/* Modal content */}
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden border border-[#e0f2fe]">
        {/* Modal header */}
        <div className="flex justify-between items-center p-4 border-b border-[#e0f2fe] bg-gradient-to-r from-[#f0f9ff] to-white">
          <h2 className="text-xl font-semibold text-[#0c4a6e] flex items-center">
            <svg className="w-5 h-5 mr-2 text-[#0ea5e9]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Manage Availability
          </h2>
          <button 
            className="text-[#64748b] hover:text-[#0c4a6e] transition-colors" 
            onClick={onClose}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        
        {/* Modal body */}
        <div className="p-4 flex flex-col md:flex-row gap-4 max-h-[calc(90vh-130px)] overflow-auto">
          {/* Calendar section */}
          <div className="flex-1">
            {/* View controls */}
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center">
                <button 
                  className="p-1 text-[#0369a1] hover:bg-[#f0f9ff] rounded-full"
                  onClick={() => navigateDate(-1)}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                </button>
                <span className="mx-2">{getHeaderDateText()}</span>
                <button 
                  className="p-1 text-[#0369a1] hover:bg-[#f0f9ff] rounded-full"
                  onClick={() => navigateDate(1)}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </button>
              </div>
              
              {/* View mode toggle */}
              <div className="flex border rounded-md overflow-hidden">
                <button
                  className={`px-3 py-1 text-xs ${currentView === 'day' ? 'bg-[#0ea5e9] text-white' : 'bg-white text-[#0369a1] hover:bg-[#f0f9ff]'}`}
                  onClick={() => setCurrentView('day')}
                >
                  Day
                </button>
                <button
                  className={`px-3 py-1 text-xs ${currentView === 'week' ? 'bg-[#0ea5e9] text-white' : 'bg-white text-[#0369a1] hover:bg-[#f0f9ff]'}`}
                  onClick={() => setCurrentView('week')}
                >
                  Week
                </button>
                <button
                  className={`px-3 py-1 text-xs ${currentView === 'month' ? 'bg-[#0ea5e9] text-white' : 'bg-white text-[#0369a1] hover:bg-[#f0f9ff]'}`}
                  onClick={() => setCurrentView('month')}
                >
                  Month
                </button>
              </div>
            </div>
            
            {/* Calendar grid */}
            <div className={`
              grid gap-2 
              ${currentView === 'day' ? 'grid-cols-1' : ''}
              ${currentView === 'week' ? 'grid-cols-7' : ''}
              ${currentView === 'month' ? 'grid-cols-7' : ''}
            `}>
              {/* Day headers for week/month view */}
              {(currentView === 'week' || currentView === 'month') && (
                <>
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                    <div key={day} className="text-center text-xs font-medium text-gray-500 py-1">
                      {day}
                    </div>
                  ))}
                </>
              )}
              
              {/* Calendar cells */}
              {getDaysToDisplay().map(date => renderDayCell(date))}
            </div>
            
            <div className="mt-4 text-sm text-gray-500">
              <p>Double-click a day to toggle availability</p>
            </div>
          </div>
          
          {/* Detailed time editor */}
          {selectedDay && (
            <div className="w-full md:w-72 border-t md:border-t-0 md:border-l p-4 md:pl-4">
              <h3 className="font-medium mb-2">
                {formatDate(selectedDay)}
              </h3>
              
              <div className="mb-4">
                <label className="flex items-center mb-2">
                  <input 
                    type="checkbox"
                    checked={isDayAvailable(selectedDay)}
                    onChange={() => toggleDayAvailability(selectedDay)}
                    className="mr-2 h-4 w-4 rounded border-gray-300 text-[#0ea5e9] focus:ring-[#0ea5e9]"
                  />
                  <span>Available</span>
                </label>
              </div>
              
              {isDayAvailable(selectedDay) && (
                <>
                  <h4 className="text-sm font-medium mb-2">Time Ranges:</h4>
                  
                  {getTimeRangesForDay(selectedDay).map((timeRange, index) => (
                    <div key={index} className="mb-3 p-2 bg-[#f0f9ff] rounded">
                      <div className="flex mb-2">
                        <select
                          value={timeRange.start}
                          onChange={(e) => updateTimeRange(index, 'start', e.target.value)}
                          className="flex-1 mr-2 rounded border-gray-300 text-sm focus:border-[#0ea5e9] focus:ring-[#0ea5e9]"
                        >
                          {timeSlotOptions.map(time => (
                            <option key={`start-${time}`} value={time}>{time}</option>
                          ))}
                        </select>
                        <span className="self-center mx-1">to</span>
                        <select
                          value={timeRange.end}
                          onChange={(e) => updateTimeRange(index, 'end', e.target.value)}
                          className="flex-1 ml-2 rounded border-gray-300 text-sm focus:border-[#0ea5e9] focus:ring-[#0ea5e9]"
                        >
                          {timeSlotOptions.map(time => (
                            <option key={`end-${time}`} value={time}>{time}</option>
                          ))}
                        </select>
                      </div>
                      
                      <button
                        onClick={() => removeTimeRange(index)}
                        className="text-red-500 text-xs hover:text-red-700"
                        disabled={getTimeRangesForDay(selectedDay).length <= 1}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  
                  <button
                    onClick={addTimeRange}
                    className="mt-2 text-sm text-[#0ea5e9] hover:text-[#0284c7] flex items-center"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1">
                      <line x1="12" y1="5" x2="12" y2="19"></line>
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                    </svg>
                    Add Time Range
                  </button>
                </>
              )}
            </div>
          )}
        </div>
        
        {/* Modal footer */}
        <div className="border-t border-[#e0f2fe] p-4 flex justify-end space-x-2 bg-gradient-to-r from-white to-[#f0f9ff]">
          <Button
            variant="outline"
            onClick={onClose}
            className="hover:bg-[#f0f9ff] transition-colors"
          >
            Cancel
          </Button>
          <Button
            variant="gradient"
            onClick={handleSave}
            isLoading={isLoading}
            className="transform transition-all duration-200 hover:scale-105"
          >
            Save Changes
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AvailabilityModal; 