/**
 * Utilities for calendar integration
 */
import { Platform } from 'react-native';
import * as Calendar from 'expo-calendar';

// Define the extended types to fix the TypeScript error
interface ExtendedSource extends Calendar.Source {
  isPrimary?: boolean;
}

interface ExtendedCalendar extends Calendar.Calendar {
  source: ExtendedSource;
  isPrimary?: boolean;
  accessLevel?: Calendar.CalendarAccessLevel;
}

export interface PermissionResult {
  granted: boolean;
  canAskAgain: boolean;
  shouldShowCustomUI: boolean;
}

/**
 * Request calendar permissions from the user
 * @returns Promise resolving to details about permission status
 */
export async function requestCalendarPermissions(): Promise<PermissionResult> {
  try {
    // First check the current status to see if we already have permission
    const { status: currentStatus, canAskAgain } = await Calendar.getCalendarPermissionsAsync();
    
    // If we already have permission, return immediately
    if (currentStatus === 'granted') {
      return { 
        granted: true, 
        canAskAgain: false,
        shouldShowCustomUI: false
      };
    }
    
    // If we can't ask again and don't have permission, recommend the custom UI
    if (currentStatus === 'denied' && !canAskAgain) {
      return { 
        granted: false, 
        canAskAgain: false,
        shouldShowCustomUI: true
      };
    }
    
    // Otherwise, try requesting permission
    const { status } = await Calendar.requestCalendarPermissionsAsync();
    
    return {
      granted: status === 'granted',
      canAskAgain: status !== 'denied' || canAskAgain,
      shouldShowCustomUI: status !== 'granted'
    };
  } catch (error) {
    console.error('Error requesting calendar permissions:', error);
    return { 
      granted: false, 
      canAskAgain: true,
      shouldShowCustomUI: true
    };
  }
}

/**
 * Get the default calendar for adding events
 * @returns Promise resolving to the default calendar ID
 */
export async function getDefaultCalendarId(): Promise<string | null> {
  try {
    const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
    
    // Try to find the primary calendar
    const defaultCalendar = calendars.find(calendar => {
      const cal = calendar as ExtendedCalendar;
      // On iOS, the primary calendar usually has the source.isPrimary property set to true
      return Platform.OS === 'ios' 
        ? cal.source.isPrimary 
        // On Android, we look for the default calendar
        : cal.isPrimary || cal.accessLevel === Calendar.CalendarAccessLevel.OWNER;
    });
    
    // If no default calendar found, use the first available calendar
    return defaultCalendar?.id || (calendars.length > 0 ? calendars[0].id : null);
  } catch (error) {
    console.error('Error getting default calendar:', error);
    return null;
  }
}

/**
 * Add an appointment to the device calendar
 * @param title - Title of the appointment
 * @param startDate - Start date and time of the appointment
 * @param endDate - End date and time of the appointment (typically startDate + 30 minutes)
 * @param notes - Additional notes for the appointment
 * @param addReminders - Whether to add reminders
 * @returns Promise resolving to object with created event ID or permission info
 */
export async function addAppointmentToCalendar(
  title: string,
  startDate: Date,
  endDate: Date,
  notes: string = '',
  addReminders: boolean = true
): Promise<{ eventId: string | null; permissionResult: PermissionResult }> {
  try {
    // Request permissions first
    const permissionResult = await requestCalendarPermissions();
    
    // If permission not granted, return the permission result
    if (!permissionResult.granted) {
      return { 
        eventId: null, 
        permissionResult 
      };
    }
    
    // Get the default calendar
    const calendarId = await getDefaultCalendarId();
    if (!calendarId) {
      return { 
        eventId: null, 
        permissionResult: {
          ...permissionResult,
          shouldShowCustomUI: true
        } 
      };
    }
    
    // Create the event
    const eventId = await Calendar.createEventAsync(calendarId, {
      title,
      startDate,
      endDate,
      notes,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      alarms: addReminders 
        ? [
            { relativeOffset: -60 }, // 1 hour before
            { relativeOffset: -24 * 60 } // 1 day before
          ] 
        : []
    });
    
    return { 
      eventId, 
      permissionResult 
    };
  } catch (error) {
    console.error('Error adding event to calendar:', error);
    return { 
      eventId: null, 
      permissionResult: {
        granted: false,
        canAskAgain: true,
        shouldShowCustomUI: true
      } 
    };
  }
}

/**
 * Formats a Date object into a readable appointment time string
 * @param date - Date object of the appointment
 * @returns Formatted date and time string
 */
export function formatAppointmentDateTime(date: Date): string {
  const options: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric'
  };
  
  return date.toLocaleString(undefined, options);
} 