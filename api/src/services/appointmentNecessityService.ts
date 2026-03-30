/**
 * Appointment Necessity Service
 * 
 * This service exclusively uses an LLM-based approach for determining appointment necessity,
 * specialty recommendations, and urgency assessment.
 */

import { createLogger } from '../utils/logger';
import { performance, MetricType } from '../utils/performance';
import * as openaiService from '../services/openaiService';

const logger = createLogger('appointmentNecessityService');

/**
 * Urgency levels for medical appointments, standardized across the application
 */
export enum UrgencyLevel {
  ROUTINE = 'routine',           // Non-urgent, can wait weeks
  PROMPT = 'prompt',             // Should be seen within days
  URGENT = 'urgent',             // Should be seen within 24 hours
  EMERGENCY = 'emergency'        // Should be seen immediately
}

/**
 * Map frontend-friendly severity terms to standardized urgency levels
 */
export function mapSeverityToUrgency(severity: string): UrgencyLevel {
  const normalized = severity?.toLowerCase() || '';
  
  if (normalized === 'urgent' || normalized === 'severe') {
    return UrgencyLevel.URGENT;
  } else if (normalized === 'moderate') {
    return UrgencyLevel.PROMPT;
  } else if (normalized === 'minor' || normalized === 'mild') {
    return UrgencyLevel.ROUTINE;
  }
  
  // Default to ROUTINE if unknown
  return UrgencyLevel.ROUTINE;
}

/**
 * Map urgency level to user-friendly timeframe description
 */
export function getTimeframeForUrgency(urgency: UrgencyLevel): string {
  switch (urgency) {
    case UrgencyLevel.EMERGENCY:
      return 'Immediately/Emergency Room';
    case UrgencyLevel.URGENT:
      return 'Within 24 hours';
    case UrgencyLevel.PROMPT:
      return 'Within the next few days';
    case UrgencyLevel.ROUTINE:
    default:
      return 'Within the next 1-2 weeks';
  }
}

/**
 * Options for appointment necessity assessment
 */
interface AppointmentNecessityOptions {
  includeReasoning?: boolean;
  patientAge?: number;
  patientGender?: string;
  patientPregnant?: boolean;
}

/**
 * Result of appointment necessity assessment
 */
export interface AppointmentNecessityResult {
  needsAppointment: boolean;
  certainty: number;
  urgencyLevel: UrgencyLevel;
  recommendedTimeframe: string;
  recommendedSpecialty: string;
  alternateSpecialties: string[];
  reasonForRecommendation: string;
  detectedSymptoms: any[];
}

/**
 * Create a default result for fallback
 */
function createDefaultResult(defaultSpecialty: string): AppointmentNecessityResult {
  return {
    needsAppointment: true,
    certainty: 0.6,
    urgencyLevel: UrgencyLevel.ROUTINE,
    recommendedTimeframe: 'Within the next 1-2 weeks',
    recommendedSpecialty: defaultSpecialty,
    alternateSpecialties: [],
    reasonForRecommendation: 'Based on limited information, a general consultation is recommended',
    detectedSymptoms: []
  };
}

/**
 * Assess appointment necessity using LLM and available data
 */
export async function assessAppointmentNecessity(
  conversationHistory: any[],
  extractedMedicalData: any = null,
  options: AppointmentNecessityOptions = {}
): Promise<AppointmentNecessityResult> {
  try {
    logger.info('Assessing appointment necessity based on conversation');
    const metricsLabel = 'assessAppointmentNecessity';
    const startTime = Date.now();
    
    // Start timing
    const timer = performance.startTimer(MetricType.AI_SERVICE, metricsLabel);
    
    // Standardize conversation history format
    const formattedConversation = conversationHistory.map(msg => 
      `${msg.sender === 'user' || msg.role === 'user' ? 'Patient' : 'AI'}: ${msg.content || msg.messageText || msg.text || ''}`
    ).join('\n\n');
    
    // Use the LLM for evaluation with improved prompt
    const prompt = `
      Based on the following patient conversation, determine the appropriate medical care path.
      
      CONVERSATION:
      ${formattedConversation}
      
      TASK:
      1. Assess if the patient needs to see a healthcare provider
      2. Determine the appropriate type of care (primary care vs specialist)
      3. Evaluate urgency level
      4. Only recommend specialists if there's clear evidence they're needed
      5. Default to primary care unless there's strong evidence for a specialist
      
      URGENCY LEVELS:
      - ROUTINE: Non-urgent, can wait 1-2 weeks
      - PROMPT: Should be seen within a few days
      - URGENT: Should be seen within 24 hours
      - EMERGENCY: Should seek immediate emergency care
      
      IMPORTANT GUIDELINES:
      - For common symptoms with limited details (headache, mild fever, etc.), recommend PRIMARY CARE
      - Only recommend specialists when symptoms clearly align with their expertise AND have sufficient detail
      - If minimal symptom information is provided, recommend gathering more information before suggesting specialists
      - Be conservative with urgency assessment - don't escalate without clear evidence
      
      Return a JSON response with these fields:
      - needsAppointment: boolean
      - recommendedSpecialty: string (Primary Care, Cardiology, etc.)
      - urgencyLevel: string (one of the levels described above in all caps)
      - recommendedTimeframe: string (description of when to seek care)
      - confidence: number (0-1 representing confidence in this assessment)
      - explanation: string (brief explanation of recommendation)
      - alternateSpecialties: string[] (other specialties to consider if applicable)
    `;
    
    const response = await openaiService.generateCompletion(prompt, {
      temperature: 0.3,
      max_tokens: 800
    });
    
    if (!response.success || !response.text) {
      logger.error('Failed to get AI assessment of appointment necessity');
      return createDefaultResult('Primary Care');
    }
    
    // Parse the JSON response
    try {
      // Handle both raw JSON and markdown-formatted code blocks
      let jsonText = response.text;
      
      // If the response is wrapped in markdown code blocks, extract just the JSON
      const jsonMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (jsonMatch && jsonMatch[1]) {
        jsonText = jsonMatch[1];
      }
      
      const assessment = JSON.parse(jsonText);
      
      const urgencyLevel = mapUrgencyFromString(assessment.urgencyLevel);
      
      const result: AppointmentNecessityResult = {
        needsAppointment: assessment.needsAppointment !== false, // Default to true unless explicitly false
        certainty: assessment.confidence || 0.7,
        urgencyLevel,
        recommendedTimeframe: assessment.recommendedTimeframe || getTimeframeForUrgency(urgencyLevel),
        recommendedSpecialty: assessment.recommendedSpecialty || 'Primary Care',
        alternateSpecialties: assessment.alternateSpecialties || [],
        reasonForRecommendation: assessment.explanation || 'Based on the symptoms described',
        detectedSymptoms: extractedMedicalData?.symptoms || []
      };
    
      timer(true, { 
        needsAppointment: result.needsAppointment,
        specialty: result.recommendedSpecialty,
        urgency: result.urgencyLevel,
        certainty: result.certainty
      });
      
      logger.info(`Appointment necessity assessment completed in ${Date.now() - startTime}ms`, {
        needsAppointment: result.needsAppointment,
        specialty: result.recommendedSpecialty,
        urgency: result.urgencyLevel,
        certainty: result.certainty
      });
      
      return result;
    } catch (error) {
      logger.error('Failed to parse AI appointment assessment:', error);
      return createDefaultResult('Primary Care');
    }
  } catch (error) {
    logger.error('Error assessing appointment necessity:', error);
    return createDefaultResult('Primary Care');
  }
}

/**
 * Map string urgency level to standardized enum
 */
function mapUrgencyFromString(urgencyStr: string = ''): UrgencyLevel {
  const normalized = urgencyStr?.toLowerCase() || '';
  
  if (normalized.includes('emergency')) return UrgencyLevel.EMERGENCY;
  if (normalized.includes('urgent')) return UrgencyLevel.URGENT;
  if (normalized.includes('prompt')) return UrgencyLevel.PROMPT;
  return UrgencyLevel.ROUTINE;
}

export default {
  assessAppointmentNecessity,
  mapSeverityToUrgency,
  getTimeframeForUrgency
}; 