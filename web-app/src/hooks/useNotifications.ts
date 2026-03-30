import { useState, useEffect, useCallback } from 'react';
import { NotificationProps } from '../components/ui/Notification';

interface UseNotificationsOptions {
  pollingInterval?: number;
  maxNotifications?: number;
  autoRefresh?: boolean;
}

interface AppointmentData {
  id: string;
  date: string;
  time: string;
  patientName: string;
  specialistType: string;
  symptoms?: string;
  symptomSummaryId?: string;
}

/**
 * Custom hook for managing notifications, especially for new appointments
 */
export function useNotifications({
  pollingInterval = 30000, // 30 seconds
  maxNotifications = 10,
  autoRefresh = true
}: UseNotificationsOptions = {}) {
  const [notifications, setNotifications] = useState<NotificationProps[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  
  /**
   * Fetch notifications from the API
   */
  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Call API endpoint for notifications
      const response = await fetch('/api/notifications');
      
      if (!response.ok) {
        throw new Error(`Failed to fetch notifications: ${response.status}`);
      }
      
      const data = await response.json();
      
      // Convert API response to NotificationProps
      const newNotifications: NotificationProps[] = data.notifications.map((notif: any) => ({
        id: notif.id,
        title: notif.title,
        message: notif.message,
        type: notif.type || 'info',
        timestamp: notif.timestamp || new Date(),
        read: notif.read || false
      }));
      
      setNotifications(prev => {
        // Merge with existing notifications, avoiding duplicates
        const existingIds = new Set(prev.map(n => n.id));
        const uniqueNew = newNotifications.filter(n => !existingIds.has(n.id));
        return [...uniqueNew, ...prev].slice(0, maxNotifications);
      });
    } catch (err) {
      console.error('Error fetching notifications:', err);
      setError(err instanceof Error ? err : new Error('Unknown error'));
    } finally {
      setLoading(false);
    }
  }, [maxNotifications]);
  
  /**
   * Create a notification for a new appointment
   */
  const createAppointmentNotification = useCallback((appointment: AppointmentData): NotificationProps => {
    const formattedDate = new Date(`${appointment.date}T${appointment.time}`).toLocaleString();
    
    return {
      id: `appointment-${appointment.id}`,
      title: 'New Appointment',
      message: `${appointment.patientName} scheduled an appointment on ${formattedDate} for ${appointment.specialistType}.`,
      type: 'appointment',
      timestamp: new Date(),
      read: false
    };
  }, []);
  
  /**
   * Add a new appointment notification
   */
  const addAppointmentNotification = useCallback((appointment: AppointmentData) => {
    const notification = createAppointmentNotification(appointment);
    
    setNotifications(prev => {
      // Check if notification already exists
      if (prev.some(n => n.id === notification.id)) {
        return prev;
      }
      
      // Add new notification at the beginning
      return [notification, ...prev].slice(0, maxNotifications);
    });
  }, [createAppointmentNotification, maxNotifications]);
  
  /**
   * Mark a notification as read
   */
  const markAsRead = useCallback((id: string) => {
    setNotifications(prev => 
      prev.map(notif => 
        notif.id === id ? { ...notif, read: true } : notif
      )
    );
  }, []);
  
  /**
   * Mark all notifications as read
   */
  const markAllAsRead = useCallback(() => {
    setNotifications(prev => 
      prev.map(notif => ({ ...notif, read: true }))
    );
  }, []);
  
  /**
   * Remove a notification
   */
  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => 
      prev.filter(notif => notif.id !== id)
    );
  }, []);
  
  /**
   * Clear all notifications
   */
  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);
  
  // Set up polling if autoRefresh is enabled
  useEffect(() => {
    if (!autoRefresh) return;
    
    // Initial fetch
    fetchNotifications();
    
    // Set up polling interval
    const intervalId = setInterval(fetchNotifications, pollingInterval);
    
    return () => {
      clearInterval(intervalId);
    };
  }, [autoRefresh, fetchNotifications, pollingInterval]);
  
  return {
    notifications,
    loading,
    error,
    fetchNotifications,
    addAppointmentNotification,
    markAsRead,
    markAllAsRead,
    removeNotification,
    clearAll
  };
} 