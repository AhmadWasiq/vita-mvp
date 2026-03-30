'use client';

import React, { useState, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import { Card, Alert, Skeleton } from '@/components/ui';
import Button from '@/components/ui/Button';
import api from '@/lib/api';

// Define appointment type
interface Appointment {
  id: string;
  title: string;
  date: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  specialistType?: string;
  description?: string;
  patientName?: string;
  userId?: string;
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('upcoming');

  // Fetch appointments
  useEffect(() => {
    let isMounted = true;
    
    const fetchAppointments = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        console.log('Fetching appointments for doctor...');
        const response = await api.appointments.getAll();
        
        if (!isMounted) return;
        
        if (response && response.success && response.data && Array.isArray(response.data.appointments)) {
          console.log(`Fetched ${response.data.appointments.length} appointments`);
          
          // Process appointments to include patient names
          const processedAppointments = response.data.appointments.map((appointment: any) => {
            return {
              ...appointment,
              patientName: appointment.patientName || 'Patient'
            };
          });
          
          setAppointments(processedAppointments);
        } else {
          console.error('Invalid API response format:', response);
          setError('Failed to load appointments. Invalid response format.');
        }
      } catch (err) {
        if (!isMounted) return;
        console.error('Error fetching appointments:', err);
        const errorMessage = err instanceof Error ? err.message : 'An error occurred';
        setError(`Failed to load appointments: ${errorMessage}`);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchAppointments();
    
    return () => {
      isMounted = false;
    };
  }, []);

  // Filter appointments based on current filter
  const filteredAppointments = appointments.filter(appointment => {
    try {
      if (!appointment.date) return false;
      
      const appointmentDate = new Date(appointment.date);
      
      if (isNaN(appointmentDate.getTime())) {
        console.warn(`Invalid date format for appointment: ${appointment.id}`);
        return false;
      }
      
      if (filter === 'upcoming') {
        return appointmentDate >= new Date() && appointment.status === 'scheduled';
      } else if (filter === 'past') {
        return appointmentDate < new Date() || appointment.status === 'completed';
      } else if (filter === 'cancelled') {
        return appointment.status === 'cancelled';
      }
      
      return true;
    } catch (err) {
      console.error(`Error filtering appointment ${appointment.id}:`, err);
      return false;
    }
  });

  // Format date for display
  function formatDate(dateStr: string | Date | undefined, includeTime = false): string {
    if (!dateStr) return 'Not scheduled';
    
    try {
      const dateObj = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
      
      if (isNaN(dateObj.getTime())) {
        console.warn('Invalid date format:', dateStr);
        return 'Invalid date';
      }
      
      if (includeTime) {
        return format(dateObj, 'h:mm a');
      }
      
      return format(dateObj, 'EEEE, MMMM d, yyyy');
    } catch (err) {
      console.error('Error formatting date:', err, 'Original value:', dateStr);
      
      // Fallback approach for handling dates
      if (typeof dateStr === 'string') {
        // Try to extract date part if it's in ISO format
        const dateParts = dateStr.split('T');
        if (dateParts.length > 0) {
          try {
            const fallbackDate = new Date(dateParts[0]);
            if (!isNaN(fallbackDate.getTime())) {
              return includeTime 
                ? (dateParts.length > 1 ? dateParts[1].substring(0, 5) : '00:00')
                : format(fallbackDate, 'EEEE, MMMM d, yyyy');
            }
          } catch (e) {
            console.error('Fallback date parsing failed:', e);
          }
        }
      }
      
      return 'Error formatting date';
    }
  }

  // Handle canceling appointment
  const cancelAppointment = async (appointmentId: string) => {
    if (!appointmentId) return;
    
    if (confirm('Are you sure you want to cancel this appointment?')) {
      try {
        const response = await api.appointments.update(appointmentId, { status: 'cancelled' });
        
        if (response.success) {
          // Update local state to reflect the cancellation
          setAppointments(prevAppointments => 
            prevAppointments.map(app => 
              app.id === appointmentId ? { ...app, status: 'cancelled' } : app
            )
          );
        } else {
          throw new Error(response.error || 'Failed to cancel appointment');
        }
      } catch (error) {
        console.error('Error cancelling appointment:', error);
        alert('Failed to cancel appointment. Please try again.');
      }
    }
  };

  return (
    <div className="fade-in">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Appointments</h1>
          <p className="text-gray-600">Manage your schedule and patient appointments</p>
        </div>
      </div>

      <div className="flex gap-2 mb-6">
        <Button
          variant={filter === 'upcoming' ? 'primary' : 'outline'}
          onClick={() => setFilter('upcoming')}
          className="min-w-24"
        >
          Upcoming
        </Button>
        <Button
          variant={filter === 'past' ? 'primary' : 'outline'}
          onClick={() => setFilter('past')}
          className="min-w-24"
        >
          Past
        </Button>
        <Button
          variant={filter === 'cancelled' ? 'primary' : 'outline'}
          onClick={() => setFilter('cancelled')}
          className="min-w-24"
        >
          Cancelled
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : error ? (
        <Alert 
          type="error" 
          title="Error loading appointments" 
          message={error} 
        />
      ) : filteredAppointments.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg border border-[#e0f2fe] shadow-sm">
          <div className="w-16 h-16 mx-auto mb-4 bg-[#f0f9ff] rounded-full flex items-center justify-center">
            <svg className="h-8 w-8 text-[#0ea5e9]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-800 mb-1">No appointments found</h3>
          <p className="text-gray-600 mb-6">
            {filter === 'upcoming' 
              ? "You don't have any upcoming appointments."
              : filter === 'past'
              ? "You don't have any past appointments."
              : "You don't have any cancelled appointments."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAppointments.map(appointment => (
            <Card key={appointment.id} className="p-4">
              <div className="flex justify-between">
                <div>
                  <h3 className="text-lg font-medium">{appointment.title || 'Untitled Appointment'}</h3>
                  <p className="text-gray-600">
                    {formatDate(appointment.date)} at {formatDate(appointment.date, true)}
                  </p>
                  {appointment.patientName && (
                    <p className="text-gray-500">Patient: {appointment.patientName}</p>
                  )}
                  {appointment.userId && (
                    <p className="text-gray-500">Patient ID: {appointment.userId}</p>
                  )}
                  {appointment.specialistType && (
                    <p className="text-gray-500">Specialist: {appointment.specialistType}</p>
                  )}
                  {appointment.description && (
                    <p className="text-gray-500 mt-2">{appointment.description}</p>
                  )}
                </div>
                <div className="flex flex-col items-end">
                  <span className={`px-2 py-1 rounded-full text-sm ${
                    appointment.status === 'scheduled' ? 'bg-blue-100 text-blue-800' :
                    appointment.status === 'completed' ? 'bg-green-100 text-green-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                  </span>
                  
                  {appointment.status === 'scheduled' && (
                    <Button 
                      variant="outline" 
                      className="mt-2" 
                      size="sm"
                      onClick={() => cancelAppointment(appointment.id)}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Only show debug info in development */}
      {process.env.NODE_ENV === 'development' && (
        <div className="mt-8 p-4 bg-gray-100 rounded-lg">
          <h3 className="text-lg font-medium mb-2">Debug Information</h3>
          <p className="mb-2">Total appointments: {appointments.length}</p>
          <p className="mb-2">Filtered appointments: {filteredAppointments.length}</p>
          <p className="mb-2">Current filter: {filter}</p>
          <div className="bg-white p-4 rounded border overflow-auto max-h-96">
            <pre className="text-xs whitespace-pre-wrap">
              {JSON.stringify({ appointments: filteredAppointments }, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
} 