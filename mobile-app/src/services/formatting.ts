/**
 * Utility functions for formatting data
 */

/**
 * Format a time string from 24-hour format (HH:MM) to 12-hour format with AM/PM
 * @param timeString Time string in format "HH:MM"
 * @returns Formatted time string (e.g., "9:30 AM")
 */
export const formatTimeString = (timeString: string): string => {
  const [hour, minute] = timeString.split(':').map(Number);
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12; // Convert 0 to 12 for 12 AM
  return `${displayHour}:${minute.toString().padStart(2, '0')} ${period}`;
}; 