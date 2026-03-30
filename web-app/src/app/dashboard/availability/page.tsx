'use client';

import React, { useState, useEffect } from 'react';
import { Card, Alert, Skeleton } from '@/components/ui';
import Button from '@/components/ui/Button';
import api from '@/lib/api';

// Define availability slot type
interface AvailabilitySlot {
  id: string;
  dayOfWeek: number; // 0-6 (Sunday-Saturday)
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

// Day mapping
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function AvailabilityPage() {
  const [availabilitySlots, setAvailabilitySlots] = useState<AvailabilitySlot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editingSlot, setEditingSlot] = useState<AvailabilitySlot | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Fetch doctor availability
  useEffect(() => {
    fetchAvailability();
  }, []);

  const fetchAvailability = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await api.doctor.getAvailability();
      
      if (response && response.success && response.data && Array.isArray(response.data.availability)) {
        setAvailabilitySlots(response.data.availability);
      } else {
        // If no availability data, use default time slots
        console.log('No availability data found, using default slots');
        setAvailabilitySlots(generateDefaultSlots());
      }
    } catch (err) {
      console.error('Error fetching availability:', err);
      setError('Failed to load availability data. Using default schedule.');
      // Use default slots on error
      setAvailabilitySlots(generateDefaultSlots());
    } finally {
      setIsLoading(false);
    }
  };

  // Generate default slots (Monday-Friday, 9am-5pm)
  const generateDefaultSlots = (): AvailabilitySlot[] => {
    const slots: AvailabilitySlot[] = [];
    
    // Monday to Friday (1-5)
    for (let day = 1; day <= 5; day++) {
      // Morning slot (9am-12pm)
      slots.push({
        id: `default-${day}-morning`,
        dayOfWeek: day,
        startTime: '09:00',
        endTime: '12:00',
        isAvailable: true
      });
      
      // Afternoon slot (1pm-5pm)
      slots.push({
        id: `default-${day}-afternoon`,
        dayOfWeek: day,
        startTime: '13:00',
        endTime: '17:00',
        isAvailable: true
      });
    }
    
    return slots;
  };

  // Save availability changes
  const saveAvailability = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      console.log('Saving availability changes:', availabilitySlots);
      
      const response = await api.doctor.updateAvailability(availabilitySlots);
      
      if (response && response.success) {
        setSuccess('Availability schedule updated successfully!');
        setTimeout(() => setSuccess(null), 3000);
        
        // Refresh the data to ensure we have the latest from the database
        await fetchAvailability();
      } else {
        setError('Failed to update availability schedule.');
      }
    } catch (err) {
      console.error('Error updating availability:', err);
      setError('Failed to update availability schedule. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Group slots by day
  const slotsByDay = availabilitySlots.reduce((acc, slot) => {
    if (!acc[slot.dayOfWeek]) {
      acc[slot.dayOfWeek] = [];
    }
    acc[slot.dayOfWeek].push(slot);
    return acc;
  }, {} as Record<number, AvailabilitySlot[]>);

  // Toggle availability for a slot
  const toggleAvailability = (slot: AvailabilitySlot) => {
    setAvailabilitySlots(slots => 
      slots.map(s => 
        s.id === slot.id 
          ? { ...s, isAvailable: !s.isAvailable } 
          : s
      )
    );
  };

  // Edit slot
  const openEditModal = (slot: AvailabilitySlot) => {
    setEditingSlot({ ...slot });
    setIsModalOpen(true);
  };

  // Save slot edit
  const saveSlotEdit = () => {
    if (!editingSlot) return;
    
    setAvailabilitySlots(slots => 
      slots.map(s => 
        s.id === editingSlot.id 
          ? editingSlot
          : s
      )
    );
    
    setIsModalOpen(false);
    setEditingSlot(null);
  };

  // Add new time slot
  const addTimeSlot = (dayOfWeek: number) => {
    const newSlot: AvailabilitySlot = {
      id: `new-${Date.now()}`,
      dayOfWeek,
      startTime: '09:00',
      endTime: '17:00',
      isAvailable: true
    };
    
    setEditingSlot(newSlot);
    setIsModalOpen(true);
  };

  // Save new slot
  const saveNewSlot = () => {
    if (!editingSlot) return;
    
    setAvailabilitySlots(slots => [...slots, editingSlot]);
    setIsModalOpen(false);
    setEditingSlot(null);
  };

  return (
    <div className="fade-in">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Availability</h1>
          <p className="text-gray-600">Manage your available appointment time slots</p>
        </div>
        <Button 
          variant="primary" 
          onClick={saveAvailability}
          disabled={isLoading}
        >
          Save Changes
        </Button>
      </div>

      {success && (
        <Alert 
          type="success" 
          title="Success" 
          message={success} 
          className="mb-6"
        />
      )}

      {error && (
        <Alert 
          type="error" 
          title="Error" 
          message={error} 
          className="mb-6"
        />
      )}

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Days of the week */}
          {[1, 2, 3, 4, 5].map(day => (
            <Card key={day} className="overflow-hidden">
              <div className="bg-[#f0f9ff] px-6 py-4 border-b border-[#e0f2fe]">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium text-[#0c4a6e]">
                    {DAY_NAMES[day]}
                  </h3>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => addTimeSlot(day)}
                  >
                    Add Time Slot
                  </Button>
                </div>
              </div>
              
              <div className="p-6">
                {slotsByDay[day] && slotsByDay[day].length > 0 ? (
                  <div className="space-y-4">
                    {slotsByDay[day].map(slot => (
                      <div 
                        key={slot.id} 
                        className="flex items-center justify-between py-2 px-4 border rounded-lg hover:bg-gray-50"
                      >
                        <div className="flex items-center space-x-3">
                          <div className={`w-3 h-3 rounded-full ${slot.isAvailable ? 'bg-green-500' : 'bg-red-500'}`}></div>
                          <span className="font-medium">
                            {slot.startTime} - {slot.endTime}
                          </span>
                        </div>
                        <div className="flex space-x-2">
                          <Button 
                            variant={slot.isAvailable ? "primary" : "danger"} 
                            size="sm"
                            onClick={() => toggleAvailability(slot)}
                          >
                            {slot.isAvailable ? 'Available' : 'Unavailable'}
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => openEditModal(slot)}
                          >
                            Edit
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-gray-500 py-4">
                    No time slots defined for this day. Click "Add Time Slot" to create one.
                  </p>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Edit modal */}
      {isModalOpen && editingSlot && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="px-6 py-4 border-b">
              <h3 className="text-lg font-medium">
                {editingSlot.id.startsWith('new-') ? 'Add Time Slot' : 'Edit Time Slot'}
              </h3>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={editingSlot.startTime}
                    onChange={(e) => setEditingSlot({...editingSlot, startTime: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
                  <input
                    type="time"
                    value={editingSlot.endTime}
                    onChange={(e) => setEditingSlot({...editingSlot, endTime: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="isAvailable"
                  checked={editingSlot.isAvailable}
                  onChange={(e) => setEditingSlot({...editingSlot, isAvailable: e.target.checked})}
                  className="h-4 w-4 text-[#0ea5e9] focus:ring-[#0ea5e9] border-gray-300 rounded"
                />
                <label htmlFor="isAvailable" className="ml-2 block text-sm text-gray-700">
                  Available for appointments
                </label>
              </div>
            </div>
            <div className="px-6 py-4 border-t flex justify-end space-x-3">
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsModalOpen(false);
                  setEditingSlot(null);
                }}
              >
                Cancel
              </Button>
              <Button 
                variant="primary" 
                onClick={editingSlot.id.startsWith('new-') ? saveNewSlot : saveSlotEdit}
              >
                Save
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 