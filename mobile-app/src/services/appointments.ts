import AsyncStorage from '@react-native-async-storage/async-storage';
import api from './api';

/**
 * Interface for time slot
 */
export interface TimeSlot {
  id: string;
  startTime: string;
  endTime: string;
  available: boolean;
}

/**
 * Interface for available day
 */
export interface AvailableDay {
  date: string;
  day: number;
  month: string;
  weekday: string;
  slots: TimeSlot[];
}

/**
 * Interface for available slots response
 */
export interface AvailableSlotsResponse {
  availableSlots: AvailableDay[];
  recommendedTimeframe: 'immediate' | 'within_3_days' | 'within_7_days';
}

/**
 * Fetches available appointment slots based on symptom severity
 * @param severity - The severity level of symptoms (urgent, moderate, minor)
 * @param startDate - Optional start date (defaults to today)
 * @param endDate - Optional end date
 * @returns Promise with available slots data
 */
export const getAvailableAppointmentSlots = async (
  severity: 'urgent' | 'moderate' | 'minor' = 'minor',
  startDate?: string,
  endDate?: string
): Promise<AvailableSlotsResponse> => {
  try {
    // Use the API's direct method
    const response = await api.appointments.getAvailableSlots(severity, startDate, endDate);
    return response.data;
  } catch (error) {
    console.error('Error fetching available slots:', error);
    throw error;
  }
};

/**
 * Maps symptom severity from AI analysis to appointment urgency level
 * @param severity - The severity level from symptom analysis
 * @returns The corresponding appointment urgency level
 */
export const mapSeverityToUrgency = (severity: string): 'urgent' | 'moderate' | 'minor' => {
  switch (severity.toLowerCase()) {
    case 'high':
    case 'severe':
      return 'urgent';
    case 'medium':
    case 'moderate':
      return 'moderate';
    case 'low':
    case 'mild':
    case 'minor':
    default:
      return 'minor';
  }
}; 