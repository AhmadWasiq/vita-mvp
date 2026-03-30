/**
 * Medical Data Structures
 * 
 * Provides standardized data structures and validators for medical information:
 * - Structured medication data (dosage, frequency, route)
 * - Vital sign measurements with normal ranges
 * - Enhanced symptom representation with confidence scores
 */

import { createLogger } from './logger';

const logger = createLogger('medicalStructures');

/**
 * Medication frequency/schedule
 */
export enum MedicationFrequency {
  ONCE = 'once',
  DAILY = 'daily',
  TWICE_DAILY = 'twice_daily',
  THREE_TIMES_DAILY = 'three_times_daily',
  FOUR_TIMES_DAILY = 'four_times_daily',
  EVERY_MORNING = 'every_morning',
  EVERY_NIGHT = 'every_night',
  EVERY_HOUR = 'every_hour',
  EVERY_4_HOURS = 'every_4_hours',
  EVERY_6_HOURS = 'every_6_hours',
  EVERY_8_HOURS = 'every_8_hours',
  EVERY_12_HOURS = 'every_12_hours',
  AS_NEEDED = 'as_needed',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  OTHER = 'other'
}

/**
 * Routes of medication administration
 */
export enum MedicationRoute {
  ORAL = 'oral',
  TOPICAL = 'topical',
  INHALATION = 'inhalation',
  INJECTION = 'injection',
  INTRAVENOUS = 'intravenous',
  SUBLINGUAL = 'sublingual',
  RECTAL = 'rectal',
  OPHTHALMIC = 'ophthalmic',
  OTIC = 'otic',
  NASAL = 'nasal',
  TRANSDERMAL = 'transdermal',
  OTHER = 'other'
}

/**
 * Structured representation of a medication
 */
export interface MedicationData {
  name: string;
  dosage?: {
    value: number;
    unit: string;
  };
  frequency?: MedicationFrequency;
  route?: MedicationRoute;
  duration?: string;
  reason?: string;
  isActive: boolean;
  confidence: number; // 0-1 confidence in the extracted data
}

/**
 * Type of vital sign
 */
export enum VitalSignType {
  TEMPERATURE = 'temperature',
  HEART_RATE = 'heart_rate',
  BLOOD_PRESSURE = 'blood_pressure',
  RESPIRATORY_RATE = 'respiratory_rate',
  OXYGEN_SATURATION = 'oxygen_saturation',
  PAIN = 'pain',
  HEIGHT = 'height',
  WEIGHT = 'weight',
  BMI = 'bmi',
  BLOOD_GLUCOSE = 'blood_glucose'
}

/**
 * Structured representation of a vital sign
 */
export interface VitalSignData {
  type: VitalSignType;
  value: number | string; // String for blood pressure (e.g., "120/80")
  unit: string;
  timestamp?: Date;
  status?: 'normal' | 'low' | 'high';
  confidence: number; // 0-1 confidence in the extracted data
}

/**
 * Reference ranges for vital signs (adults)
 */
export const VITAL_SIGN_RANGES = {
  [VitalSignType.TEMPERATURE]: { 
    unit: '°C', 
    low: 36.1, 
    high: 37.8, 
    criticalLow: 35.0, 
    criticalHigh: 39.0 
  },
  [VitalSignType.HEART_RATE]: { 
    unit: 'bpm', 
    low: 60, 
    high: 100, 
    criticalLow: 40, 
    criticalHigh: 130 
  },
  [VitalSignType.RESPIRATORY_RATE]: { 
    unit: 'breaths/min', 
    low: 12, 
    high: 20, 
    criticalLow: 8, 
    criticalHigh: 30 
  },
  [VitalSignType.OXYGEN_SATURATION]: { 
    unit: '%', 
    low: 94, 
    high: 100, 
    criticalLow: 90, 
    criticalHigh: 101 
  },
  [VitalSignType.PAIN]: { 
    unit: '/10', 
    low: 0, 
    high: 3, 
    criticalLow: 0, 
    criticalHigh: 7 
  }
};

/**
 * Structured symptom data with enhanced metadata
 */
export interface EnhancedSymptomData {
  reportedTerm: string; // How the patient described it
  medicalTerm: string;  // Standardized medical term
  icd10Code?: string;   // ICD-10 code if available
  bodyLocation?: string;
  severity?: 'mild' | 'moderate' | 'severe';
  temporalPattern?: 'acute' | 'chronic' | 'intermittent' | 'constant' | 'worsening' | 'improving';
  duration?: string;
  aggravatingFactors?: string[];
  alleviatingFactors?: string[];
  associatedSymptoms?: string[];
  impact?: 'none' | 'minor' | 'moderate' | 'significant';
  confidence: number; // 0-1 confidence in the extraction
}

/**
 * Comprehensive medical assessment
 */
export interface MedicalAssessment {
  patientStatement: string;
  chiefComplaint: string;
  symptoms: EnhancedSymptomData[];
  medications: MedicationData[];
  vitalSigns: VitalSignData[];
  severity: 'minor' | 'moderate' | 'severe' | 'critical';
  recommendedSpecialties?: string[];
  timeframe?: string;
  suggestedFollowUp?: string;
  confidence: number; // Overall assessment confidence
}

/**
 * Normalize medication frequency from text
 * @param text Description of medication frequency
 * @returns Standardized frequency enum value
 */
export function normalizeMedicationFrequency(text: string): MedicationFrequency {
  const lowerText = text.toLowerCase().trim();
  
  if (/once daily|once a day|every day|daily|qd|od/i.test(lowerText)) return MedicationFrequency.DAILY;
  if (/twice daily|twice a day|bid|b\.i\.d\.|two times daily/i.test(lowerText)) return MedicationFrequency.TWICE_DAILY;
  if (/three times daily|thrice daily|tid|t\.i\.d\.|3 times/i.test(lowerText)) return MedicationFrequency.THREE_TIMES_DAILY;
  if (/four times daily|qid|q\.i\.d\.|4 times/i.test(lowerText)) return MedicationFrequency.FOUR_TIMES_DAILY;
  if (/every morning|in the morning|am|a\.m\./i.test(lowerText)) return MedicationFrequency.EVERY_MORNING;
  if (/every night|at night|pm|p\.m\.|bedtime|before sleep/i.test(lowerText)) return MedicationFrequency.EVERY_NIGHT;
  if (/every hour|hourly|q1h/i.test(lowerText)) return MedicationFrequency.EVERY_HOUR;
  if (/every 4 hours|q4h|q4/i.test(lowerText)) return MedicationFrequency.EVERY_4_HOURS;
  if (/every 6 hours|q6h|q6/i.test(lowerText)) return MedicationFrequency.EVERY_6_HOURS;
  if (/every 8 hours|q8h|q8/i.test(lowerText)) return MedicationFrequency.EVERY_8_HOURS;
  if (/every 12 hours|q12h|q12/i.test(lowerText)) return MedicationFrequency.EVERY_12_HOURS;
  if (/as needed|when needed|prn|p\.r\.n\./i.test(lowerText)) return MedicationFrequency.AS_NEEDED;
  if (/once a week|weekly|every week/i.test(lowerText)) return MedicationFrequency.WEEKLY;
  if (/once a month|monthly|every month/i.test(lowerText)) return MedicationFrequency.MONTHLY;
  if (/once|one time|single dose/i.test(lowerText)) return MedicationFrequency.ONCE;
  
  return MedicationFrequency.OTHER;
}

/**
 * Normalize medication route from text
 * @param text Description of medication route
 * @returns Standardized route enum value
 */
export function normalizeMedicationRoute(text: string): MedicationRoute {
  const lowerText = text.toLowerCase().trim();
  
  if (/oral|by mouth|po|p\.o\.|swallow|tablet|capsule|pill/i.test(lowerText)) return MedicationRoute.ORAL;
  if (/topical|on skin|cream|ointment|gel|applied to skin/i.test(lowerText)) return MedicationRoute.TOPICAL;
  if (/inhaled|inhalation|breathing|inhaler|nebulizer/i.test(lowerText)) return MedicationRoute.INHALATION;
  if (/inject|injection|shot|im|i\.m\.|sc|s\.c\.|subq|subcutaneous/i.test(lowerText)) return MedicationRoute.INJECTION;
  if (/iv|i\.v\.|intravenous|through vein/i.test(lowerText)) return MedicationRoute.INTRAVENOUS;
  if (/under.+tongue|sublingual|sl|s\.l\./i.test(lowerText)) return MedicationRoute.SUBLINGUAL;
  if (/rectal|rectum|pr|p\.r\.|suppository/i.test(lowerText)) return MedicationRoute.RECTAL;
  if (/eye|ophthalmic|ocular/i.test(lowerText)) return MedicationRoute.OPHTHALMIC;
  if (/ear|otic|aural/i.test(lowerText)) return MedicationRoute.OTIC;
  if (/nasal|nose|intranasal/i.test(lowerText)) return MedicationRoute.NASAL;
  if (/patch|transdermal|through skin/i.test(lowerText)) return MedicationRoute.TRANSDERMAL;
  
  return MedicationRoute.OTHER;
}

/**
 * Extract dosage value and unit from text
 * @param text Description of medication dosage
 * @returns Structured dosage object
 */
export function extractMedicationDosage(text: string): { value: number; unit: string } | null {
  // Common medication units
  const units = [
    'mg', 'g', 'mcg', 'µg', 'ml', 'l', 'tsp', 'tbsp', 'drop', 'drops', 'tablet', 'tablets', 
    'capsule', 'capsules', 'pill', 'pills', 'patch', 'unit', 'units', 'spray', 'sprays', 'puff', 'puffs'
  ];
  
  // Pattern for number followed by unit
  const pattern = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(${units.join('|')})`, 'i');
  const match = text.match(pattern);
  
  if (match && match[1] && match[2]) {
    return {
      value: parseFloat(match[1]),
      unit: match[2].toLowerCase()
    };
  }
  
  return null;
}

/**
 * Parse vital sign information from text
 * @param text Description of a vital sign
 * @returns Structured vital sign data
 */
export function parseVitalSign(text: string): VitalSignData | null {
  const lowerText = text.toLowerCase();
  
  // Temperature patterns
  const tempPattern = /(\d+\.?\d*)(?:\s*(?:degrees?|°)\s*([CF]))/i;
  const tempMatch = lowerText.match(tempPattern);
  if (tempMatch) {
    const value = parseFloat(tempMatch[1]);
    const unit = tempMatch[2]?.toUpperCase() === 'F' ? '°F' : '°C';
    
    // Convert to Celsius if in Fahrenheit
    let celsiusValue = value;
    if (unit === '°F') {
      celsiusValue = (value - 32) * 5/9;
    }
    
    // Determine status
    let status: 'normal' | 'low' | 'high' = 'normal';
    const range = VITAL_SIGN_RANGES[VitalSignType.TEMPERATURE];
    if (celsiusValue < range.low) status = 'low';
    if (celsiusValue > range.high) status = 'high';
    
    return {
      type: VitalSignType.TEMPERATURE,
      value,
      unit,
      status,
      confidence: 0.9
    };
  }
  
  // Heart rate patterns
  const hrPattern = /(\d+)\s*(?:bpm|beats|pulse|heart\s*rate)/i;
  const hrMatch = lowerText.match(hrPattern);
  if (hrMatch) {
    const value = parseInt(hrMatch[1], 10);
    
    // Determine status
    let status: 'normal' | 'low' | 'high' = 'normal';
    const range = VITAL_SIGN_RANGES[VitalSignType.HEART_RATE];
    if (value < range.low) status = 'low';
    if (value > range.high) status = 'high';
    
    return {
      type: VitalSignType.HEART_RATE,
      value,
      unit: 'bpm',
      status,
      confidence: 0.9
    };
  }
  
  // Blood pressure patterns
  const bpPattern = /(\d+)[\/\\](\d+)\s*(?:mm\s*Hg|blood\s*pressure|bp)/i;
  const bpMatch = lowerText.match(bpPattern);
  if (bpMatch) {
    const systolic = parseInt(bpMatch[1], 10);
    const diastolic = parseInt(bpMatch[2], 10);
    
    // Determine status (simplified)
    let status: 'normal' | 'low' | 'high' = 'normal';
    if (systolic < 90 || diastolic < 60) status = 'low';
    if (systolic > 140 || diastolic > 90) status = 'high';
    
    return {
      type: VitalSignType.BLOOD_PRESSURE,
      value: `${systolic}/${diastolic}`,
      unit: 'mmHg',
      status,
      confidence: 0.9
    };
  }
  
  // Respiratory rate patterns
  const rrPattern = /(\d+)\s*(?:breaths|resp|respiratory\s*rate)/i;
  const rrMatch = lowerText.match(rrPattern);
  if (rrMatch) {
    const value = parseInt(rrMatch[1], 10);
    
    // Determine status
    let status: 'normal' | 'low' | 'high' = 'normal';
    const range = VITAL_SIGN_RANGES[VitalSignType.RESPIRATORY_RATE];
    if (value < range.low) status = 'low';
    if (value > range.high) status = 'high';
    
    return {
      type: VitalSignType.RESPIRATORY_RATE,
      value,
      unit: 'breaths/min',
      status,
      confidence: 0.9
    };
  }
  
  // Oxygen saturation
  const o2Pattern = /(\d+)(?:\s*%|\s*percent|\s*o2\s*sat)/i;
  const o2Match = lowerText.match(o2Pattern);
  if (o2Match && o2Match[1] && (lowerText.includes('o2') || lowerText.includes('oxygen') || lowerText.includes('sat'))) {
    const value = parseInt(o2Match[1], 10);
    
    // Determine status
    let status: 'normal' | 'low' | 'high' = 'normal';
    const range = VITAL_SIGN_RANGES[VitalSignType.OXYGEN_SATURATION];
    if (value < range.low) status = 'low';
    if (value > range.high) status = 'high';
    
    return {
      type: VitalSignType.OXYGEN_SATURATION,
      value,
      unit: '%',
      status,
      confidence: 0.9
    };
  }
  
  // Pain scale
  const painPattern = /(\d+)(?:\s*\/\s*10)?\s*(?:pain|scale)/i;
  const painMatch = lowerText.match(painPattern);
  if (painMatch && lowerText.includes('pain')) {
    const value = parseInt(painMatch[1], 10);
    
    // Determine status
    let status: 'normal' | 'low' | 'high' = 'normal';
    if (value >= 4 && value <= 6) status = 'high';
    if (value > 6) status = 'high';
    
    return {
      type: VitalSignType.PAIN,
      value,
      unit: '/10',
      status,
      confidence: 0.9
    };
  }
  
  return null;
}

/**
 * Validate a medication structure against known constraints
 * @param medication Medication data to validate
 * @returns Validated medication data
 */
export function validateMedication(medication: Partial<MedicationData>): MedicationData | null {
  if (!medication.name || medication.name.trim() === '') {
    return null;
  }
  
  // Set default values for missing fields
  const result: MedicationData = {
    name: medication.name.trim(),
    dosage: medication.dosage,
    frequency: medication.frequency,
    route: medication.route,
    duration: medication.duration,
    reason: medication.reason,
    isActive: medication.isActive !== false, // Default to true
    confidence: medication.confidence || 0.5
  };
  
  return result;
}

/**
 * Validate a vital sign against known normal ranges
 * @param vitalSign Vital sign data to validate
 * @returns Validated vital sign data
 */
export function validateVitalSign(vitalSign: Partial<VitalSignData>): VitalSignData | null {
  if (!vitalSign.type || !vitalSign.value) {
    return null;
  }
  
  // Ensure the vital sign has a status
  const result: VitalSignData = {
    type: vitalSign.type,
    value: vitalSign.value,
    unit: vitalSign.unit || getDefaultUnitForVitalSign(vitalSign.type),
    timestamp: vitalSign.timestamp || new Date(),
    status: vitalSign.status,
    confidence: vitalSign.confidence || 0.5
  };
  
  // Calculate status if not provided
  if (!result.status && typeof result.value === 'number') {
    const range = VITAL_SIGN_RANGES[result.type];
    if (range) {
      if (result.value < range.low) result.status = 'low';
      else if (result.value > range.high) result.status = 'high';
      else result.status = 'normal';
    }
  }
  
  return result;
}

/**
 * Get default unit for a vital sign type
 */
function getDefaultUnitForVitalSign(type: VitalSignType): string {
  const rangeInfo = VITAL_SIGN_RANGES[type];
  if (rangeInfo?.unit) return rangeInfo.unit;
  
  switch (type) {
    case VitalSignType.TEMPERATURE: return '°C';
    case VitalSignType.HEART_RATE: return 'bpm';
    case VitalSignType.BLOOD_PRESSURE: return 'mmHg';
    case VitalSignType.RESPIRATORY_RATE: return 'breaths/min';
    case VitalSignType.OXYGEN_SATURATION: return '%';
    case VitalSignType.PAIN: return '/10';
    case VitalSignType.HEIGHT: return 'cm';
    case VitalSignType.WEIGHT: return 'kg';
    case VitalSignType.BMI: return 'kg/m²';
    case VitalSignType.BLOOD_GLUCOSE: return 'mg/dL';
    default: return '';
  }
}

/**
 * Extract medication information from text
 * @param text Description of a medication
 * @returns Structured medication data
 */
export function parseMedication(text: string): MedicationData | null {
  if (!text || text.trim().length === 0) return null;
  
  // Common medication names
  const commonMedications = [
    'acetaminophen', 'tylenol', 'advil', 'ibuprofen', 'aspirin', 'benadryl', 'aleve', 'naproxen',
    'lisinopril', 'metformin', 'amlodipine', 'atorvastatin', 'lipitor', 'levothyroxine', 'synthroid',
    'metoprolol', 'omeprazole', 'prilosec', 'losartan', 'simvastatin', 'zocor', 'gabapentin', 
    'hydrochlorothiazide', 'sertraline', 'zoloft', 'montelukast', 'singulair', 'fluticasone', 'flonase'
  ];
  
  let medicationName = '';
  
  // Try to extract a medication name from the text
  for (const med of commonMedications) {
    if (text.toLowerCase().includes(med)) {
      medicationName = med;
      break;
    }
  }
  
  // If no common medication found, try to identify the first noun phrase
  if (!medicationName) {
    // Simple heuristic: first word or first word + second word if not a dosage/frequency term
    const words = text.split(/\s+/);
    if (words.length > 0) {
      medicationName = words[0];
      // Add second word if it doesn't look like a dose or frequency
      if (words.length > 1 && !/^(\d|mg|daily|twice|once|every|capsule|tablet)/.test(words[1].toLowerCase())) {
        medicationName += ` ${words[1]}`;
      }
    }
  }
  
  if (!medicationName) return null;
  
  // Extract dosage information
  const dosage = extractMedicationDosage(text) || undefined;
  
  // Try to determine frequency
  let frequency: MedicationFrequency | undefined;
  for (const pattern of [
    /daily|every day|once a day|qd/i,
    /twice daily|twice a day|bid|b\.i\.d\./i,
    /three times daily|tid|t\.i\.d\./i,
    /as needed|prn|p\.r\.n\./i,
    /every week|weekly/i,
    /every month|monthly/i
  ]) {
    if (pattern.test(text)) {
      frequency = normalizeMedicationFrequency(text);
      break;
    }
  }
  
  // Try to determine route
  let route: MedicationRoute | undefined;
  for (const pattern of [
    /by mouth|oral|po|p\.o\./i,
    /topical|skin|cream|ointment/i,
    /inhaled|inhaler|breathing/i,
    /injection|shot|inject/i
  ]) {
    if (pattern.test(text)) {
      route = normalizeMedicationRoute(text);
      break;
    }
  }
  
  // Extract reason for taking if mentioned
  let reason: string | undefined;
  const reasonMatch = text.match(/for\s+([^,.]+)/i);
  if (reasonMatch && reasonMatch[1]) {
    reason = reasonMatch[1].trim();
  }
  
  // Extract duration if mentioned
  let duration: string | undefined;
  const durationMatch = text.match(/(?:for|taking(?:\s+it)?\s+for)\s+(\d+\s+(?:days?|weeks?|months?|years?))/i);
  if (durationMatch && durationMatch[1]) {
    duration = durationMatch[1].trim();
  }
  
  // Create the medication data
  const medicationData: MedicationData = {
    name: medicationName,
    dosage,
    frequency,
    route,
    duration,
    reason,
    isActive: true, // Assume active if being mentioned
    confidence: 0.7  // Medium confidence since we're extracting from text
  };
  
  return validateMedication(medicationData);
}

export default {
  normalizeMedicationFrequency,
  normalizeMedicationRoute,
  extractMedicationDosage,
  parseVitalSign,
  validateMedication,
  validateVitalSign,
  parseMedication
}; 