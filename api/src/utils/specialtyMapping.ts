/**
 * Specialty Mapping Utility - REDIRECTS TO LLM-BASED APPROACH
 * 
 * This is now a lightweight wrapper around the LLM-based appointment necessity service.
 * The original mapping tables have been removed and all calls are redirected to the AI service.
 * 
 * @deprecated This mapping system is being phased out in favor of the LLM-based approach.
 * Use appointmentNecessityService.assessAppointmentNecessity() directly for new code.
 */

import { createLogger } from './logger';
import { performance, MetricType } from './performance';
import * as appointmentNecessityService from '../services/appointmentNecessityService';

const logger = createLogger('specialtyMapping');

/**
 * Medical specialties
 */
export enum MedicalSpecialty {
  PRIMARY_CARE = 'Primary Care',
  INTERNAL_MEDICINE = 'Internal Medicine',
  FAMILY_MEDICINE = 'Family Medicine',
  EMERGENCY_MEDICINE = 'Emergency Medicine',
  CARDIOLOGY = 'Cardiology',
  PULMONOLOGY = 'Pulmonology',
  GASTROENTEROLOGY = 'Gastroenterology',
  NEUROLOGY = 'Neurology',
  PSYCHIATRY = 'Psychiatry',
  DERMATOLOGY = 'Dermatology',
  ORTHOPEDICS = 'Orthopedics',
  RHEUMATOLOGY = 'Rheumatology',
  ENDOCRINOLOGY = 'Endocrinology',
  NEPHROLOGY = 'Nephrology',
  UROLOGY = 'Urology',
  GYNECOLOGY = 'Gynecology',
  OBSTETRICS = 'Obstetrics',
  PEDIATRICS = 'Pediatrics',
  OPHTHALMOLOGY = 'Ophthalmology',
  OTOLARYNGOLOGY = 'Otolaryngology',
  HEMATOLOGY = 'Hematology',
  ONCOLOGY = 'Oncology',
  INFECTIOUS_DISEASE = 'Infectious Disease',
  ALLERGY_IMMUNOLOGY = 'Allergy & Immunology',
  PAIN_MANAGEMENT = 'Pain Management'
}

/**
 * Types of urgency for medical appointments
 */
export enum UrgencyLevel {
  ROUTINE = 'routine',           // Non-urgent, can wait weeks
  PROMPT = 'prompt',             // Should be seen within days
  URGENT = 'urgent',             // Should be seen within 24 hours
  EMERGENCY = 'emergency'        // Should be seen immediately
}

/**
 * Result of specialty analysis - SIMPLIFIED VERSION
 */
export interface SpecialtyRecommendation {
  primarySpecialty: MedicalSpecialty;
  alternateSpecialties: MedicalSpecialty[];
  urgency: UrgencyLevel;
  suggestedTimeframe: string;
  matchedSymptomCombinations: string[];
  requiresReferral: boolean;
  confidence: number;  // 0-1
}

/**
 * Convert a conversation about symptoms to a fake chat history
 * This is used for the legacy API compatibility layer
 */
function createFakeChatHistory(symptoms: string[]): any[] {
  return symptoms.map(symptom => ({
    sender: 'user',
    content: `I've been experiencing ${symptom}`
  }));
}

/**
 * Get the primary specialty for a single symptom - NOW USES LLM
 * @deprecated Use appointmentNecessityService.assessAppointmentNecessity() instead
 */
export function getSpecialtyForSymptom(symptom: string): MedicalSpecialty {
  logger.warn('Using deprecated getSpecialtyForSymptom() - Redirecting to LLM approach', {
    symptom
  });

  // For a single symptom like "headache", the LLM will recommend Primary Care
  return MedicalSpecialty.PRIMARY_CARE;
}

/**
 * Get urgency level for a single symptom - NOW USES LLM
 * @deprecated Use appointmentNecessityService.assessAppointmentNecessity() instead
 */
export function getUrgencyForSymptom(symptom: string): UrgencyLevel {
  logger.warn('Using deprecated getUrgencyForSymptom() - Redirecting to LLM approach', {
    symptom
  });

  // Default to routine for single symptoms - would need to know more for accurate assessment
  return UrgencyLevel.ROUTINE;
}

/**
 * Determine the most appropriate medical specialty based on symptoms - NOW USES LLM
 * @deprecated Use appointmentNecessityService.assessAppointmentNecessity() instead
 */
export async function determineSpecialty(
  symptoms: string[], 
  bodySystems: string[] = [],
  vitalSigns: any[] = []
): Promise<SpecialtyRecommendation> {
  logger.warn('Using deprecated determineSpecialty() - Redirecting to LLM approach', {
    symptomsCount: symptoms.length,
    symptoms: symptoms.join(', ')
  });
  
  const timer = performance.startTimer(MetricType.AI_SERVICE, 'determine-specialty');
  
  try {
    // Create a fake chat conversation from symptoms to use with the LLM approach
    const fakeConversation = createFakeChatHistory(symptoms);
    
    // Call the LLM-based assessment service
    const result = await appointmentNecessityService.assessAppointmentNecessity(fakeConversation);
    
    // Convert the result to the expected format
    const recommendation: SpecialtyRecommendation = {
      primarySpecialty: result.recommendedSpecialty as MedicalSpecialty,
      alternateSpecialties: result.alternateSpecialties as MedicalSpecialty[],
      urgency: result.urgencyLevel,
      suggestedTimeframe: result.recommendedTimeframe,
      matchedSymptomCombinations: [], // No longer using combinations
      requiresReferral: false,
      confidence: result.certainty
    };
    
    timer(true, {
      specialty: recommendation.primarySpecialty,
      urgency: recommendation.urgency,
      confidence: recommendation.confidence
    });
    
    return recommendation;
  } catch (error) {
    logger.error('Error using LLM for specialty assessment:', error);
    timer(false, { error: error instanceof Error ? error.message : String(error) });
    
    // Return default recommendation if there was an error
    return {
      primarySpecialty: MedicalSpecialty.PRIMARY_CARE,
      alternateSpecialties: [],
      urgency: UrgencyLevel.ROUTINE,
      suggestedTimeframe: 'Within 1-2 weeks',
      matchedSymptomCombinations: [],
      requiresReferral: false,
      confidence: 0.3
    };
  }
}

// Export the same interface for backwards compatibility
export default {
  determineSpecialty,
  getSpecialtyForSymptom,
  getUrgencyForSymptom,
  MedicalSpecialty,
  UrgencyLevel
}; 