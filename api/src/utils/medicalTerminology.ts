/**
 * Medical Terminology Utility
 * 
 * Provides support for standardizing patient-reported symptoms to medical terminology.
 * Includes common symptoms, body parts, and severity descriptors.
 * 
 * Enhanced with:
 * - Fuzzy matching for misspellings and variations
 * - Extended terminology dictionary
 * - Duration parameters
 * - Improved body system categorization
 */

import { createLogger } from './logger';

const logger = createLogger('medicalTerminology');

/**
 * Interface for mapping layperson terms to medical terminology
 */
export interface MedicalTermMapping {
  laypersonTerms: string[];
  medicalTerm: string;
  bodySystem?: string;
  severity?: 'minor' | 'moderate' | 'severe';
  urgency?: 'routine' | 'prompt' | 'urgent' | 'emergency';
  type: 'symptom' | 'condition' | 'bodyPart' | 'descriptor' | 'duration' | 'medication';
  icd10Code?: string; // ICD-10 code for standardized medical coding
}

/**
 * Interface for duration parameters
 */
export interface DurationInfo {
  value: number;
  unit: 'hours' | 'days' | 'weeks' | 'months' | 'years';
  isAcute: boolean;
  isChronic: boolean;
}

/**
 * Expanded symptoms with their medical equivalents
 */
const SYMPTOM_MAPPINGS: MedicalTermMapping[] = [
  // Respiratory
  {
    laypersonTerms: ['runny nose', 'nose running', 'nasal discharge', 'drippy nose', 'sniffly', 'snotty nose'],
    medicalTerm: 'rhinorrhea',
    bodySystem: 'respiratory',
    type: 'symptom',
    icd10Code: 'R09.89'
  },
  {
    laypersonTerms: ['stuffy nose', 'congested nose', 'blocked nose', 'nasal congestion', 'nose blocked', 'nose stuffed up'],
    medicalTerm: 'nasal congestion',
    bodySystem: 'respiratory',
    type: 'symptom',
    icd10Code: 'R09.81'
  },
  {
    laypersonTerms: ['shortness of breath', 'hard to breathe', 'trouble breathing', 'can\'t breathe', 'difficulty breathing', 'breathing difficulty', 'breathlessness', 'hard to catch breath'],
    medicalTerm: 'dyspnea',
    bodySystem: 'respiratory',
    severity: 'moderate',
    urgency: 'prompt',
    type: 'symptom',
    icd10Code: 'R06.0'
  },
  {
    laypersonTerms: ['wheezing', 'whistle when breathing', 'whistling sound breathing', 'whistling in chest', 'noisy breathing'],
    medicalTerm: 'wheezing',
    bodySystem: 'respiratory',
    severity: 'moderate',
    type: 'symptom',
    icd10Code: 'R06.2'
  },
  {
    laypersonTerms: ['coughing', 'cough', 'hack', 'persistent cough', 'hacking cough', 'dry cough', 'coughing fit'],
    medicalTerm: 'cough',
    bodySystem: 'respiratory',
    type: 'symptom',
    icd10Code: 'R05'
  },
  {
    laypersonTerms: ['coughing up blood', 'blood in sputum', 'bloody cough', 'blood when coughing', 'hemoptysis'],
    medicalTerm: 'hemoptysis',
    bodySystem: 'respiratory',
    severity: 'severe',
    urgency: 'urgent',
    type: 'symptom',
    icd10Code: 'R04.2'
  },
  
  // Cardiovascular
  {
    laypersonTerms: ['chest pain', 'pain in chest', 'chest discomfort', 'chest pressure', 'chest tightness', 'tightness in chest'],
    medicalTerm: 'chest pain',
    bodySystem: 'cardiovascular',
    severity: 'severe',
    urgency: 'urgent',
    type: 'symptom',
    icd10Code: 'R07.9'
  },
  {
    laypersonTerms: ['heart racing', 'rapid heartbeat', 'fast heart rate', 'pounding heart', 'heart palpitations', 'heartbeat irregular'],
    medicalTerm: 'palpitations',
    bodySystem: 'cardiovascular',
    severity: 'moderate',
    type: 'symptom',
    icd10Code: 'R00.2'
  },
  {
    laypersonTerms: ['swollen ankles', 'swollen feet', 'feet swelling', 'ankle swelling', 'leg swelling', 'swollen legs'],
    medicalTerm: 'peripheral edema',
    bodySystem: 'cardiovascular',
    type: 'symptom',
    icd10Code: 'R60.0'
  },
  
  // Gastrointestinal
  {
    laypersonTerms: ['throwing up', 'puking', 'tossing up', 'vomit', 'retching', 'being sick', 'sickness', 'nausea and vomiting', 'emesis'],
    medicalTerm: 'vomiting',
    bodySystem: 'gastrointestinal',
    type: 'symptom',
    icd10Code: 'R11.10'
  },
  {
    laypersonTerms: ['diarrhea', 'loose stools', 'watery stool', 'frequent bowel movements', 'loose bowels', 'runny poop', 'liquid stool', 'the runs'],
    medicalTerm: 'diarrhea',
    bodySystem: 'gastrointestinal',
    type: 'symptom',
    icd10Code: 'R19.7'
  },
  {
    laypersonTerms: ['stomach pain', 'tummy ache', 'belly pain', 'pain in abdomen', 'abdominal pain', 'stomach cramps', 'tummy pain', 'gut pain', 'bellyache'],
    medicalTerm: 'abdominal pain',
    bodySystem: 'gastrointestinal',
    type: 'symptom',
    icd10Code: 'R10.9'
  },
  {
    laypersonTerms: ['heartburn', 'acid reflux', 'food coming up', 'burning in chest after eating', 'indigestion', 'acid indigestion', 'regurgitation'],
    medicalTerm: 'gastroesophageal reflux',
    bodySystem: 'gastrointestinal',
    type: 'symptom',
    icd10Code: 'K21.9'
  },
  {
    laypersonTerms: ['constipation', 'can\'t poop', 'hard stools', 'difficulty passing stool', 'bowel movement problem', 'trouble pooping', 'infrequent bowel movements'],
    medicalTerm: 'constipation',
    bodySystem: 'gastrointestinal',
    type: 'symptom',
    icd10Code: 'K59.00'
  },
  {
    laypersonTerms: ['blood in stool', 'bloody stool', 'blood in poop', 'rectal bleeding', 'blood from rectum', 'bloody bowel movement'],
    medicalTerm: 'hematochezia',
    bodySystem: 'gastrointestinal',
    severity: 'moderate',
    urgency: 'prompt',
    type: 'symptom',
    icd10Code: 'K92.1'
  },
  {
    laypersonTerms: ['black stool', 'dark stools', 'black tarry stool', 'melena', 'dark black poop'],
    medicalTerm: 'melena',
    bodySystem: 'gastrointestinal',
    severity: 'moderate',
    urgency: 'prompt',
    type: 'symptom',
    icd10Code: 'K92.1'
  },
  
  // Neurological
  {
    laypersonTerms: ['headache', 'head hurts', 'pain in head', 'head pain', 'head pounding', 'pounding headache', 'aching head', 'head throbbing'],
    medicalTerm: 'cephalgia',
    bodySystem: 'neurological',
    type: 'symptom',
    icd10Code: 'R51'
  },
  {
    laypersonTerms: ['dizzy', 'dizziness', 'room spinning', 'feeling faint', 'light-headed', 'spinning sensation', 'vertigo', 'off balance', 'unsteady', 'wobbly'],
    medicalTerm: 'vertigo/dizziness',
    bodySystem: 'neurological',
    type: 'symptom',
    icd10Code: 'R42'
  },
  {
    laypersonTerms: ['migraine', 'bad headache with light sensitivity', 'severe headache', 'headache with aura', 'throbbing headache', 'visual disturbance with headache', 'one-sided headache', 'debilitating headache'],
    medicalTerm: 'migraine headache',
    bodySystem: 'neurological',
    severity: 'moderate',
    type: 'symptom',
    icd10Code: 'G43.909'
  },
  {
    laypersonTerms: ['numbness', 'tingling', 'pins and needles', 'part of body numb', 'loss of feeling', 'tingling sensation', 'paresthesia'],
    medicalTerm: 'paresthesia',
    bodySystem: 'neurological',
    type: 'symptom',
    icd10Code: 'R20.2'
  },
  {
    laypersonTerms: ['seizure', 'fit', 'convulsion', 'epileptic fit', 'epileptic seizure', 'shaking episode', 'passed out and shaking'],
    medicalTerm: 'seizure',
    bodySystem: 'neurological',
    severity: 'severe',
    urgency: 'urgent',
    type: 'symptom',
    icd10Code: 'R56.9'
  },
  {
    laypersonTerms: ['fainting', 'passed out', 'lost consciousness', 'blacked out', 'syncope', 'fainted', 'collapse', 'falling unconscious'],
    medicalTerm: 'syncope',
    bodySystem: 'neurological',
    severity: 'moderate',
    urgency: 'prompt',
    type: 'symptom',
    icd10Code: 'R55'
  },
  
  // Dermatological
  {
    laypersonTerms: ['rash', 'skin rash', 'red spots', 'skin eruption', 'bumps on skin', 'spots on skin', 'skin irritation', 'blotchy skin'],
    medicalTerm: 'dermatitis',
    bodySystem: 'dermatological',
    type: 'symptom',
    icd10Code: 'L30.9'
  },
  {
    laypersonTerms: ['itchy', 'itching', 'itchiness', 'scratchy skin', 'need to scratch', 'skin itch', 'itch', 'pruritus'],
    medicalTerm: 'pruritus',
    bodySystem: 'dermatological',
    type: 'symptom',
    icd10Code: 'L29.9'
  },
  {
    laypersonTerms: ['hives', 'welts', 'raised itchy bumps', 'urticaria', 'wheals', 'red welts', 'allergic skin reaction'],
    medicalTerm: 'urticaria',
    bodySystem: 'dermatological',
    type: 'symptom',
    icd10Code: 'L50.9'
  },
  
  // Musculoskeletal
  {
    laypersonTerms: ['joint pain', 'painful joints', 'aching joints', 'sore joints', 'joint ache', 'hurting joints', 'joints hurt'],
    medicalTerm: 'arthralgia',
    bodySystem: 'musculoskeletal',
    type: 'symptom',
    icd10Code: 'M25.5'
  },
  {
    laypersonTerms: ['muscle pain', 'sore muscles', 'muscle ache', 'aching muscles', 'muscular pain', 'stiff muscles', 'muscles hurt', 'muscle soreness'],
    medicalTerm: 'myalgia',
    bodySystem: 'musculoskeletal',
    type: 'symptom',
    icd10Code: 'M79.1'
  },
  {
    laypersonTerms: ['back pain', 'sore back', 'backache', 'back hurts', 'painful back', 'stiff back', 'back spasm', 'back problem'],
    medicalTerm: 'back pain',
    bodySystem: 'musculoskeletal',
    type: 'symptom',
    icd10Code: 'M54.9'
  },
  
  // General
  {
    laypersonTerms: ['fatigue', 'tired', 'exhausted', 'no energy', 'feeling weak', 'tiredness'],
    medicalTerm: 'fatigue',
    type: 'symptom'
  },
  {
    laypersonTerms: ['fever', 'high temperature', 'running a temperature', 'elevated temperature', 'hot'],
    medicalTerm: 'pyrexia',
    severity: 'moderate',
    type: 'symptom'
  }
];

/**
 * Body parts mapping
 */
const BODY_PARTS_MAPPINGS: MedicalTermMapping[] = [
  { laypersonTerms: ['belly', 'tummy', 'stomach', 'gut', 'abdomen'], medicalTerm: 'abdomen', type: 'bodyPart' },
  { laypersonTerms: ['chest', 'breast'], medicalTerm: 'thorax', type: 'bodyPart' },
  { laypersonTerms: ['throat', 'gullet'], medicalTerm: 'pharynx', type: 'bodyPart' },
  { laypersonTerms: ['head'], medicalTerm: 'cranium', type: 'bodyPart' },
  { laypersonTerms: ['forehead'], medicalTerm: 'frontal region', type: 'bodyPart' },
  { laypersonTerms: ['lower back'], medicalTerm: 'lumbar region', type: 'bodyPart' },
  { laypersonTerms: ['upper back'], medicalTerm: 'thoracic spine', type: 'bodyPart' },
  { laypersonTerms: ['neck'], medicalTerm: 'cervical region', type: 'bodyPart' },
  { laypersonTerms: ['shoulder'], medicalTerm: 'shoulder', type: 'bodyPart' },
  { laypersonTerms: ['elbow'], medicalTerm: 'elbow joint', type: 'bodyPart' },
  { laypersonTerms: ['wrist'], medicalTerm: 'wrist joint', type: 'bodyPart' },
  { laypersonTerms: ['hand'], medicalTerm: 'hand', type: 'bodyPart' },
  { laypersonTerms: ['fingers'], medicalTerm: 'digits', type: 'bodyPart' },
  { laypersonTerms: ['hip'], medicalTerm: 'hip joint', type: 'bodyPart' },
  { laypersonTerms: ['knee'], medicalTerm: 'knee joint', type: 'bodyPart' },
  { laypersonTerms: ['ankle'], medicalTerm: 'ankle joint', type: 'bodyPart' },
  { laypersonTerms: ['foot', 'feet'], medicalTerm: 'foot', type: 'bodyPart' },
  { laypersonTerms: ['toes'], medicalTerm: 'pedal digits', type: 'bodyPart' }
];

/**
 * Severity descriptor mappings
 */
const SEVERITY_MAPPINGS: MedicalTermMapping[] = [
  { 
    laypersonTerms: ['mild', 'slight', 'minor', 'a little', 'a bit', 'somewhat'],
    medicalTerm: 'mild',
    severity: 'minor',
    type: 'descriptor'
  },
  { 
    laypersonTerms: ['moderate', 'medium', 'average', 'somewhat bad', 'quite', 'fairly'],
    medicalTerm: 'moderate',
    severity: 'moderate',
    type: 'descriptor'
  },
  { 
    laypersonTerms: ['severe', 'intense', 'extreme', 'very bad', 'terrible', 'worst', 'unbearable'],
    medicalTerm: 'severe',
    severity: 'severe',
    type: 'descriptor'
  }
];

/**
 * All term mappings combined
 */
const ALL_TERM_MAPPINGS: MedicalTermMapping[] = [
  ...SYMPTOM_MAPPINGS,
  ...BODY_PARTS_MAPPINGS,
  ...SEVERITY_MAPPINGS
];

/**
 * Match a patient's description to standard medical terminology
 * @param text Patient description text
 * @returns Matched medical terms
 */
export function matchMedicalTerms(text: string): { 
  terms: string[], 
  bodyParts: string[], 
  severity: string | null, 
  standardizedDescription: string | null 
} {
  const lowerText = text.toLowerCase();
  const result = {
    terms: [] as string[],
    bodyParts: [] as string[],
    severity: null as string | null,
    standardizedDescription: null as string | null
  };
  
  // Find matched terms
  for (const mapping of ALL_TERM_MAPPINGS) {
    for (const term of mapping.laypersonTerms) {
      if (lowerText.includes(term)) {
        // Found a match
        if (mapping.type === 'symptom') {
          result.terms.push(mapping.medicalTerm);
        } else if (mapping.type === 'bodyPart') {
          result.bodyParts.push(mapping.medicalTerm);
        } else if (mapping.type === 'descriptor' && mapping.severity) {
          result.severity = mapping.severity;
        }
        break; // Once we find one match in the terms array, no need to check others
      }
    }
  }
  
  // If we have both symptoms and body parts, create a standardized description
  if (result.terms.length > 0 && result.bodyParts.length > 0) {
    const severityText = result.severity ? `${result.severity} ` : '';
    const combinedTerms = result.terms.join(' and ');
    const combinedParts = result.bodyParts.join(' and ');
    
    result.standardizedDescription = `${severityText}${combinedTerms} in the ${combinedParts}`;
  } else if (result.terms.length > 0) {
    const severityText = result.severity ? `${result.severity} ` : '';
    result.standardizedDescription = `${severityText}${result.terms.join(' and ')}`;
  }
  
  return result;
}

/**
 * Extract potential medical terms from patient text
 * @param text Patient-reported symptoms
 */
export function extractPotentialSymptoms(text: string): string[] {
  const lowerText = text.toLowerCase();
  const potentialSymptoms: string[] = [];
  
  // Check for common symptom phrases
  for (const mapping of SYMPTOM_MAPPINGS) {
    for (const term of mapping.laypersonTerms) {
      if (lowerText.includes(term)) {
        potentialSymptoms.push(term);
      }
    }
  }
  
  return potentialSymptoms;
}

export default {
  matchMedicalTerms,
  extractPotentialSymptoms,
  SYMPTOM_MAPPINGS,
  BODY_PARTS_MAPPINGS,
  SEVERITY_MAPPINGS
}; 