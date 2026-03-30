/**
 * Symptom Relations Utility
 *
 * Provides functionality to analyze relationships between symptoms:
 * - Identify common symptom clusters
 * - Detect contradictions or unlikely combinations
 * - Determine temporal relationships
 * - Suggest relevant medical specialties
 */

import { createLogger } from './logger';
import { performance, MetricType } from './performance';

const logger = createLogger('symptomRelations');

/**
 * Types of relationships between symptoms
 */
export enum RelationshipType {
  COMMONLY_OCCURS_WITH = 'commonly_occurs_with',   // Symptoms that frequently appear together
  RARELY_OCCURS_WITH = 'rarely_occurs_with',       // Symptoms that rarely appear together
  CONTRADICTS = 'contradicts',                     // Symptoms that contradict each other
  MAY_CAUSE = 'may_cause',                         // One symptom may cause another
  SYMPTOM_OF_SAME_CONDITION = 'symptom_of_same_condition'  // Symptoms often related to same conditions
}

/**
 * Relationship between two symptoms
 */
export interface SymptomRelationship {
  symptom1: string;          // First symptom's medical term
  symptom2: string;          // Second symptom's medical term
  relationshipType: RelationshipType;
  strength: number;          // 0-1 confidence score
  bodySystems?: string[];    // Affected body systems
  commonConditions?: string[]; // Conditions often associated with this pair
}

/**
 * A cluster of symptoms that commonly occur together
 */
export interface SymptomCluster {
  id: string;                // Unique identifier
  name: string;              // Descriptive name
  symptoms: string[];        // Medical terms for symptoms in cluster
  bodySystem: string;        // Primary body system affected
  possibleConditions?: string[]; // Common conditions (for doctor reference only)
  severity: 'minor' | 'moderate' | 'severe'; // Overall severity
  requiresSpecialty?: string; // Medical specialty relevant to this cluster
}

/**
 * Result of analyzing symptom relations
 */
export interface SymptomRelationAnalysis {
  detectedClusters: SymptomCluster[];
  contradictions: {
    symptom1: string;
    symptom2: string;
    explanation: string;
  }[];
  unlikelyCombinations: {
    symptoms: string[];
    explanation: string;
  }[];
  recommendedSpecialties: string[];
  bodySystems: string[];
  severity: 'minor' | 'moderate' | 'severe';
  confidence: number; // 0-1 confidence in the analysis
}

// Common symptom relationships
const SYMPTOM_RELATIONSHIPS: SymptomRelationship[] = [
  // Respiratory symptoms that commonly occur together
  {
    symptom1: 'cough',
    symptom2: 'rhinorrhea',
    relationshipType: RelationshipType.COMMONLY_OCCURS_WITH,
    strength: 0.8,
    bodySystems: ['respiratory'],
    commonConditions: ['common cold', 'upper respiratory infection']
  },
  {
    symptom1: 'cough',
    symptom2: 'wheezing',
    relationshipType: RelationshipType.COMMONLY_OCCURS_WITH,
    strength: 0.7,
    bodySystems: ['respiratory'],
    commonConditions: ['asthma', 'bronchitis']
  },
  {
    symptom1: 'cough',
    symptom2: 'dyspnea',
    relationshipType: RelationshipType.COMMONLY_OCCURS_WITH,
    strength: 0.6,
    bodySystems: ['respiratory'],
    commonConditions: ['pneumonia', 'bronchitis', 'covid-19']
  },
  {
    symptom1: 'nasal congestion',
    symptom2: 'rhinorrhea',
    relationshipType: RelationshipType.COMMONLY_OCCURS_WITH,
    strength: 0.9,
    bodySystems: ['respiratory'],
    commonConditions: ['common cold', 'allergic rhinitis']
  },
  
  // Gastrointestinal symptoms that commonly occur together
  {
    symptom1: 'vomiting',
    symptom2: 'diarrhea',
    relationshipType: RelationshipType.COMMONLY_OCCURS_WITH,
    strength: 0.8,
    bodySystems: ['gastrointestinal'],
    commonConditions: ['gastroenteritis', 'food poisoning']
  },
  {
    symptom1: 'abdominal pain',
    symptom2: 'vomiting',
    relationshipType: RelationshipType.COMMONLY_OCCURS_WITH,
    strength: 0.7,
    bodySystems: ['gastrointestinal'],
    commonConditions: ['gastroenteritis', 'appendicitis']
  },
  {
    symptom1: 'abdominal pain',
    symptom2: 'diarrhea',
    relationshipType: RelationshipType.COMMONLY_OCCURS_WITH,
    strength: 0.7,
    bodySystems: ['gastrointestinal'],
    commonConditions: ['irritable bowel syndrome', 'inflammatory bowel disease']
  },
  
  // Cardiovascular symptoms that commonly occur together
  {
    symptom1: 'chest pain',
    symptom2: 'dyspnea',
    relationshipType: RelationshipType.COMMONLY_OCCURS_WITH,
    strength: 0.8,
    bodySystems: ['cardiovascular', 'respiratory'],
    commonConditions: ['myocardial infarction', 'pulmonary embolism']
  },
  {
    symptom1: 'chest pain',
    symptom2: 'palpitations',
    relationshipType: RelationshipType.COMMONLY_OCCURS_WITH,
    strength: 0.7,
    bodySystems: ['cardiovascular'],
    commonConditions: ['anxiety', 'arrhythmia']
  },
  
  // Neurological symptoms that commonly occur together
  {
    symptom1: 'cephalgia',
    symptom2: 'vertigo/dizziness',
    relationshipType: RelationshipType.COMMONLY_OCCURS_WITH,
    strength: 0.6,
    bodySystems: ['neurological'],
    commonConditions: ['migraine', 'vestibular disorder']
  },
  {
    symptom1: 'migraine headache',
    symptom2: 'nausea',
    relationshipType: RelationshipType.COMMONLY_OCCURS_WITH,
    strength: 0.7,
    bodySystems: ['neurological', 'gastrointestinal'],
    commonConditions: ['migraine']
  },
  
  // Contradictory symptoms
  {
    symptom1: 'constipation',
    symptom2: 'diarrhea',
    relationshipType: RelationshipType.CONTRADICTS,
    strength: 0.9,
    bodySystems: ['gastrointestinal']
  },
  {
    symptom1: 'fever',
    symptom2: 'hypothermia',
    relationshipType: RelationshipType.CONTRADICTS,
    strength: 0.9,
    bodySystems: ['general']
  },
  
  // Causal relationships
  {
    symptom1: 'rhinorrhea',
    symptom2: 'cough',
    relationshipType: RelationshipType.MAY_CAUSE,
    strength: 0.6,
    bodySystems: ['respiratory'],
    commonConditions: ['post-nasal drip']
  },
  {
    symptom1: 'gastroesophageal reflux',
    symptom2: 'cough',
    relationshipType: RelationshipType.MAY_CAUSE,
    strength: 0.5,
    bodySystems: ['gastrointestinal', 'respiratory'],
    commonConditions: ['gastroesophageal reflux disease']
  }
];

// Common symptom clusters
const SYMPTOM_CLUSTERS: SymptomCluster[] = [
  {
    id: 'upper_respiratory_infection',
    name: 'Upper Respiratory Infection',
    symptoms: ['rhinorrhea', 'nasal congestion', 'cough', 'sore throat', 'fever'],
    bodySystem: 'respiratory',
    possibleConditions: ['common cold', 'influenza', 'sinusitis'],
    severity: 'minor'
  },
  {
    id: 'lower_respiratory_infection',
    name: 'Lower Respiratory Infection',
    symptoms: ['cough', 'dyspnea', 'wheezing', 'fever', 'chest pain'],
    bodySystem: 'respiratory',
    possibleConditions: ['pneumonia', 'bronchitis'],
    severity: 'moderate',
    requiresSpecialty: 'Pulmonology'
  },
  {
    id: 'gastroenteritis',
    name: 'Gastroenteritis',
    symptoms: ['vomiting', 'diarrhea', 'abdominal pain', 'nausea', 'fever'],
    bodySystem: 'gastrointestinal',
    possibleConditions: ['viral gastroenteritis', 'food poisoning'],
    severity: 'minor'
  },
  {
    id: 'acute_abdomen',
    name: 'Acute Abdomen',
    symptoms: ['severe abdominal pain', 'vomiting', 'fever', 'abdominal tenderness'],
    bodySystem: 'gastrointestinal',
    possibleConditions: ['appendicitis', 'cholecystitis', 'bowel obstruction'],
    severity: 'severe',
    requiresSpecialty: 'General Surgery'
  },
  {
    id: 'migraine',
    name: 'Migraine Syndrome',
    symptoms: ['migraine headache', 'nausea', 'photophobia', 'phonophobia'],
    bodySystem: 'neurological',
    possibleConditions: ['migraine'],
    severity: 'moderate',
    requiresSpecialty: 'Neurology'
  },
  {
    id: 'cardiac_chest_pain',
    name: 'Cardiac Chest Pain',
    symptoms: ['chest pain', 'dyspnea', 'diaphoresis', 'nausea', 'palpitations'],
    bodySystem: 'cardiovascular',
    possibleConditions: ['myocardial infarction', 'unstable angina'],
    severity: 'severe',
    requiresSpecialty: 'Cardiology'
  }
];

/**
 * Find all relationship types between two symptoms
 * @param symptom1 First symptom's medical term
 * @param symptom2 Second symptom's medical term
 * @returns Array of matching relationships
 */
export function findSymptomRelationships(symptom1: string, symptom2: string): SymptomRelationship[] {
  const relationships: SymptomRelationship[] = [];
  
  for (const rel of SYMPTOM_RELATIONSHIPS) {
    if (
      (rel.symptom1 === symptom1 && rel.symptom2 === symptom2) ||
      (rel.symptom1 === symptom2 && rel.symptom2 === symptom1)
    ) {
      relationships.push(rel);
    }
  }
  
  return relationships;
}

/**
 * Find contradictory symptoms within a list of symptoms
 * @param symptoms Array of symptom medical terms
 * @returns Array of contradictions
 */
export function findContradictions(symptoms: string[]): { symptom1: string; symptom2: string; explanation: string }[] {
  const contradictions: { symptom1: string; symptom2: string; explanation: string }[] = [];
  
  // Check each pair of symptoms
  for (let i = 0; i < symptoms.length; i++) {
    for (let j = i + 1; j < symptoms.length; j++) {
      const relationships = findSymptomRelationships(symptoms[i], symptoms[j]);
      
      for (const rel of relationships) {
        if (rel.relationshipType === RelationshipType.CONTRADICTS) {
          contradictions.push({
            symptom1: symptoms[i],
            symptom2: symptoms[j],
            explanation: `${symptoms[i]} and ${symptoms[j]} are contradictory symptoms`
          });
        }
      }
    }
  }
  
  return contradictions;
}

/**
 * Detect symptom clusters from a list of symptoms
 * @param symptoms Array of symptom medical terms
 * @returns Array of matching symptom clusters with match score
 */
export function detectSymptomClusters(symptoms: string[]): { cluster: SymptomCluster; matchScore: number }[] {
  const results: { cluster: SymptomCluster; matchScore: number }[] = [];
  
  for (const cluster of SYMPTOM_CLUSTERS) {
    // Count how many symptoms from the cluster are present
    const matchingSymptoms = cluster.symptoms.filter(s => symptoms.includes(s));
    const matchScore = matchingSymptoms.length / cluster.symptoms.length;
    
    // If at least 40% of symptoms match, consider it a potential match
    if (matchScore >= 0.4) {
      results.push({
        cluster,
        matchScore
      });
    }
  }
  
  // Sort by match score (highest first)
  return results.sort((a, b) => b.matchScore - a.matchScore);
}

/**
 * Get relevant medical specialties based on symptoms
 * @param symptoms Array of symptom medical terms
 * @returns Array of recommended specialties
 */
export function getRecommendedSpecialties(symptoms: string[]): string[] {
  const specialties = new Set<string>();
  
  // Check for specialty recommendations from symptom clusters
  const clusters = detectSymptomClusters(symptoms);
  for (const { cluster, matchScore } of clusters) {
    if (cluster.requiresSpecialty && matchScore >= 0.5) {
      specialties.add(cluster.requiresSpecialty);
    }
    
    // Add General Practice for common cold symptoms (Upper Respiratory Infection)
    if (cluster.id === 'upper_respiratory_infection' && matchScore >= 0.6) {
      specialties.add('General Practice');
    }
  }
  
  // If no specialties from clusters, use body systems
  if (specialties.size === 0) {
    // Get all related body systems
    const bodySystems = new Set<string>();
    for (const symptom of symptoms) {
      for (const rel of SYMPTOM_RELATIONSHIPS) {
        if ((rel.symptom1 === symptom || rel.symptom2 === symptom) && rel.bodySystems) {
          rel.bodySystems.forEach(system => bodySystems.add(system));
        }
      }
    }
    
    // Map body systems to specialties
    if (bodySystems.has('respiratory')) specialties.add('Pulmonology');
    if (bodySystems.has('cardiovascular')) specialties.add('Cardiology');
    if (bodySystems.has('gastrointestinal')) specialties.add('Gastroenterology');
    if (bodySystems.has('neurological')) specialties.add('Neurology');
    if (bodySystems.has('dermatological')) specialties.add('Dermatology');
    if (bodySystems.has('musculoskeletal')) specialties.add('Orthopedics');
    
    // Default to general practice if no specialty identified
    if (specialties.size === 0) {
      specialties.add('General Practice');
    }
  }
  
  return Array.from(specialties);
}

/**
 * Calculate the overall severity of a set of symptoms
 * @param symptoms Array of symptom medical terms
 * @returns Severity assessment (minor, moderate, severe)
 */
export function calculateSymptomSeverity(symptoms: string[]): 'minor' | 'moderate' | 'severe' {
  // Check for severe clusters first
  const clusters = detectSymptomClusters(symptoms);
  
  for (const { cluster, matchScore } of clusters) {
    if (cluster.severity === 'severe' && matchScore >= 0.6) {
      return 'severe';
    }
  }
  
  for (const { cluster, matchScore } of clusters) {
    if (cluster.severity === 'moderate' && matchScore >= 0.6) {
      return 'moderate';
    }
  }
  
  // If no severe or moderate clusters with high match, consider number of symptoms
  if (symptoms.length >= 5) {
    return 'moderate';
  }
  
  return 'minor';
}

/**
 * Analyze the relationships between a set of symptoms
 * @param symptoms Array of symptom medical terms
 * @returns Comprehensive analysis of symptom relationships
 */
export function analyzeSymptomRelations(symptoms: string[]): SymptomRelationAnalysis {
  try {
    // Detect symptom clusters
    const clusterResults = detectSymptomClusters(symptoms);
    const detectedClusters = clusterResults.map(r => r.cluster);
    
    // Find contradictions
    const contradictions = findContradictions(symptoms);
    
    // Find unlikely combinations (not directly contradictory but rarely seen together)
    const unlikelyCombinations = [];
    
    // Get body systems from clusters and directly from symptoms
    const bodySystems = new Set<string>();
    
    // Add body systems from clusters
    for (const cluster of detectedClusters) {
      bodySystems.add(cluster.bodySystem);
    }
    
    // Also consider body systems directly from symptom relationships
    for (const symptom of symptoms) {
      for (const rel of SYMPTOM_RELATIONSHIPS) {
        if ((rel.symptom1 === symptom || rel.symptom2 === symptom) && rel.bodySystems) {
          rel.bodySystems.forEach(system => bodySystems.add(system));
        }
      }
    }
    
    // Get recommended specialties
    const recommendedSpecialties = getRecommendedSpecialties(symptoms);
    
    // Calculate overall severity
    const severity = calculateSymptomSeverity(symptoms);
    
    // Calculate confidence based on number of detected clusters and contradictions
    let confidence = clusterResults.length > 0 
      ? Math.max(...clusterResults.map(r => r.matchScore)) 
      : 0.5;
    
    // Reduce confidence if contradictions exist
    if (contradictions.length > 0) {
      confidence = Math.max(0.3, confidence - 0.2 * contradictions.length);
    }
    
    const analysis: SymptomRelationAnalysis = {
      detectedClusters,
      contradictions,
      unlikelyCombinations,
      recommendedSpecialties,
      bodySystems: Array.from(bodySystems),
      severity,
      confidence
    };
    
    return analysis;
  } catch (error) {
    logger.error('Error analyzing symptom relations:', error);
    
    // Return a minimal analysis if an error occurs
    return {
      detectedClusters: [],
      contradictions: [],
      unlikelyCombinations: [],
      recommendedSpecialties: ['General Practice'],
      bodySystems: [],
      severity: 'minor',
      confidence: 0.3
    };
  }
}

export default {
  analyzeSymptomRelations,
  detectSymptomClusters,
  findContradictions,
  getRecommendedSpecialties
}; 