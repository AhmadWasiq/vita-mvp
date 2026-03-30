/**
 * Utility functions for validating appointment data
 */

/**
 * Validates if the provided date string is a valid future date
 * @param dateString - Date string in YYYY-MM-DD format
 * @returns boolean indicating if the date is valid and in the future
 */
export function isValidAppointmentDate(dateString: string): boolean {
  // Check if the string matches YYYY-MM-DD format
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return false;
  }
  
  const date = new Date(dateString);
  const today = new Date();
  
  // Reset time part of today's date for comparison
  today.setHours(0, 0, 0, 0);
  
  // Check if date is valid and not in the past
  return !isNaN(date.getTime()) && date >= today;
}

/**
 * Validates if the provided time string is in a valid format
 * @param timeString - Time string in HH:MM format (24-hour)
 * @returns boolean indicating if the time format is valid
 */
export function isValidTimeFormat(timeString: string): boolean {
  // Check if the string matches HH:MM format
  if (!/^\d{2}:\d{2}$/.test(timeString)) {
    return false;
  }
  
  const [hours, minutes] = timeString.split(':').map(Number);
  
  // Check if hours and minutes are within valid ranges
  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
}

/**
 * Checks if the provided time is within business hours (8:00 AM - 5:00 PM)
 * @param timeString - Time string in HH:MM format (24-hour)
 * @returns boolean indicating if the time is within business hours
 */
export function isWithinBusinessHours(timeString: string): boolean {
  if (!isValidTimeFormat(timeString)) {
    return false;
  }
  
  const [hours, minutes] = timeString.split(':').map(Number);
  
  // Convert to minutes since midnight for easier comparison
  const timeInMinutes = hours * 60 + minutes;
  
  // Business hours: 8:00 AM (480 minutes) to 5:00 PM (1020 minutes)
  return timeInMinutes >= 480 && timeInMinutes <= 1020;
}

/**
 * Validates a complete appointment date and time
 * @param dateString - Date string in YYYY-MM-DD format
 * @param timeString - Time string in HH:MM format (24-hour)
 * @param isUrgent - Whether the appointment is for an urgent case
 * @returns Object containing validation result and any error message
 */
export function validateAppointmentDateTime(
  dateString: string, 
  timeString: string,
  isUrgent: boolean = false
): { isValid: boolean; message?: string } {
  // Validate date
  if (!isValidAppointmentDate(dateString)) {
    return { 
      isValid: false, 
      message: 'Please select a valid date in the future.' 
    };
  }
  
  // Validate time format
  if (!isValidTimeFormat(timeString)) {
    return { 
      isValid: false, 
      message: 'Please select a valid time in HH:MM format.' 
    };
  }
  
  // Check business hours for non-urgent appointments
  if (!isUrgent && !isWithinBusinessHours(timeString)) {
    return { 
      isValid: false, 
      message: 'Regular appointments must be scheduled during business hours (8:00 AM - 5:00 PM).' 
    };
  }
  
  return { isValid: true };
} 