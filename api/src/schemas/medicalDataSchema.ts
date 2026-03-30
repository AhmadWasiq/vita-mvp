/**
 * Medical Data JSON Schema
 * 
 * Defines standardized JSON schemas for medical data extraction:
 * - Medications with dosage, frequency, and route information
 * - Vital signs with measurements, units, and normal ranges
 * - Symptoms with severity assessments and confidence scores
 */

import { 
  MedicationFrequency, 
  MedicationRoute,
  VitalSignType 
} from '../utils/medicalStructures';

/**
 * JSON Schema for medication data
 */
export const medicationSchema = {
  type: 'object',
  required: ['name', 'isActive', 'confidence'],
  properties: {
    name: {
      type: 'string',
      description: 'Name of the medication'
    },
    dosage: {
      type: 'object',
      properties: {
        value: {
          type: 'number',
          description: 'Numeric value of dosage'
        },
        unit: {
          type: 'string',
          description: 'Unit of measurement (e.g., mg, mcg, mL)'
        }
      },
      required: ['value', 'unit'],
      description: 'Dosage information for the medication'
    },
    frequency: {
      type: 'string',
      enum: Object.values(MedicationFrequency),
      description: 'How often the medication is taken'
    },
    route: {
      type: 'string',
      enum: Object.values(MedicationRoute),
      description: 'Route of administration'
    },
    duration: {
      type: 'string',
      description: 'Duration of medication usage (e.g., "for 10 days", "ongoing")'
    },
    reason: {
      type: 'string',
      description: 'Reason for taking the medication'
    },
    isActive: {
      type: 'boolean',
      description: 'Whether the patient is currently taking this medication'
    },
    confidence: {
      type: 'number',
      minimum: 0,
      maximum: 1,
      description: 'Confidence score for the extraction (0-1)'
    }
  }
};

/**
 * JSON Schema for vital sign data
 */
export const vitalSignSchema = {
  type: 'object',
  required: ['type', 'value', 'unit', 'confidence'],
  properties: {
    type: {
      type: 'string',
      enum: Object.values(VitalSignType),
      description: 'Type of vital sign measurement'
    },
    value: {
      type: ['number', 'string'],
      description: 'Measured value (string for blood pressure "120/80")'
    },
    unit: {
      type: 'string',
      description: 'Unit of measurement (e.g., "mmHg", "bpm", "°C")'
    },
    timestamp: {
      type: 'string',
      format: 'date-time',
      description: 'When the vital sign was measured'
    },
    status: {
      type: 'string',
      enum: ['normal', 'low', 'high'],
      description: 'Status relative to normal range'
    },
    confidence: {
      type: 'number',
      minimum: 0,
      maximum: 1,
      description: 'Confidence score for the extraction (0-1)'
    }
  }
};

/**
 * JSON Schema for enhanced symptom data
 */
export const symptomSchema = {
  type: 'object',
  required: ['reportedTerm', 'medicalTerm', 'confidence'],
  properties: {
    reportedTerm: {
      type: 'string',
      description: 'How the patient described the symptom'
    },
    medicalTerm: {
      type: 'string',
      description: 'Standardized medical term for the symptom'
    },
    icd10Code: {
      type: 'string',
      description: 'ICD-10 code for the symptom if available'
    },
    bodyLocation: {
      type: 'string',
      description: 'Where on the body the symptom is experienced'
    },
    severity: {
      type: 'string',
      enum: ['mild', 'moderate', 'severe'],
      description: 'Severity of the symptom'
    },
    temporalPattern: {
      type: 'string',
      enum: ['acute', 'chronic', 'intermittent', 'constant', 'worsening', 'improving'],
      description: 'Pattern over time'
    },
    duration: {
      type: 'string',
      description: 'How long the symptom has been present'
    },
    aggravatingFactors: {
      type: 'array',
      items: {
        type: 'string'
      },
      description: 'Factors that make the symptom worse'
    },
    alleviatingFactors: {
      type: 'array',
      items: {
        type: 'string'
      },
      description: 'Factors that make the symptom better'
    },
    associatedSymptoms: {
      type: 'array',
      items: {
        type: 'string'
      },
      description: 'Other symptoms that occur alongside this one'
    },
    impact: {
      type: 'string',
      enum: ['none', 'minor', 'moderate', 'significant'],
      description: 'Impact on daily activities'
    },
    confidence: {
      type: 'number',
      minimum: 0,
      maximum: 1,
      description: 'Confidence score for the extraction (0-1)'
    }
  }
};

/**
 * JSON Schema for the complete medical assessment
 */
export const medicalAssessmentSchema = {
  type: 'object',
  required: ['patientStatement', 'chiefComplaint', 'symptoms', 'confidence'],
  properties: {
    patientStatement: {
      type: 'string',
      description: 'Original patient statement or conversation'
    },
    chiefComplaint: {
      type: 'string',
      description: 'Primary reason for seeking medical attention'
    },
    symptoms: {
      type: 'array',
      items: symptomSchema,
      description: 'Extracted symptoms'
    },
    medications: {
      type: 'array',
      items: medicationSchema,
      description: 'Extracted medications'
    },
    vitalSigns: {
      type: 'array',
      items: vitalSignSchema,
      description: 'Extracted vital signs'
    },
    severity: {
      type: 'string',
      enum: ['minor', 'moderate', 'severe', 'critical'],
      description: 'Overall assessment severity'
    },
    recommendedSpecialties: {
      type: 'array',
      items: {
        type: 'string'
      },
      description: 'Medical specialties that may be appropriate'
    },
    timeframe: {
      type: 'string',
      description: 'Recommended timeframe for seeing a doctor'
    },
    suggestedFollowUp: {
      type: 'string',
      description: 'Suggested follow-up actions'
    },
    confidence: {
      type: 'number',
      minimum: 0,
      maximum: 1,
      description: 'Overall confidence in the assessment'
    }
  }
};

/**
 * Export default object containing all schemas
 */
export default {
  medicationSchema,
  vitalSignSchema,
  symptomSchema,
  medicalAssessmentSchema
}; 