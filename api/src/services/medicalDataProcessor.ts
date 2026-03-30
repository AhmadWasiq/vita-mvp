/**
 * Medical Data Processor Service
 * 
 * Processes and structures medical information from patient conversations.
 * This service integrates the AI output with our medical terminology utilities
 * to create standardized, structured medical data.
 */

import { createLogger } from '../utils/logger';
import * as medicalStructures from '../utils/medicalStructures';
import { analyzeSymptomRelations } from '../utils/symptomRelations';
import { matchMedicalTerms, extractPotentialSymptoms } from '../utils/medicalTerminology';
import openaiService from './openaiService';

const logger = createLogger('medicalDataProcessor');

/**
 * Types of data to extract from patient text
 */
export enum ExtractionType {
  MEDICATIONS = 'medications',
  VITAL_SIGNS = 'vital_signs',
  SYMPTOMS = 'symptoms',
  ALL = 'all'
}

/**
 * Extract structured medical information from patient text
 */
export async function extractMedicalData(
  patientText: string, 
  extractionTypes: ExtractionType[] = [ExtractionType.ALL]
): Promise<{
  medications: medicalStructures.MedicationData[];
  vitalSigns: medicalStructures.VitalSignData[];
  symptoms: medicalStructures.EnhancedSymptomData[];
  confidence: number;
}> {
  logger.info(`Extracting medical data from text (${patientText.length} chars)`);
  
  const result = {
    medications: [] as medicalStructures.MedicationData[],
    vitalSigns: [] as medicalStructures.VitalSignData[],
    symptoms: [] as medicalStructures.EnhancedSymptomData[],
    confidence: 0.5
  };
  
  try {
    // First, attempt AI-based extraction for comprehensive analysis
    const aiExtraction = await extractDataWithAI(patientText);
    
    // Add AI-extracted data to our results
    if (extractionTypes.includes(ExtractionType.ALL) || extractionTypes.includes(ExtractionType.MEDICATIONS)) {
      result.medications = [...aiExtraction.medications];
    }
    
    if (extractionTypes.includes(ExtractionType.ALL) || extractionTypes.includes(ExtractionType.VITAL_SIGNS)) {
      result.vitalSigns = [...aiExtraction.vitalSigns];
    }
    
    if (extractionTypes.includes(ExtractionType.ALL) || extractionTypes.includes(ExtractionType.SYMPTOMS)) {
      result.symptoms = [...aiExtraction.symptoms];
    }
    
    // If AI extraction returned no results, fall back to rule-based extraction methods
    // This ensures we can still provide some value even if AI extraction fails
    
    // Extract vital signs with rule-based method as backup
    if ((extractionTypes.includes(ExtractionType.ALL) || extractionTypes.includes(ExtractionType.VITAL_SIGNS)) 
        && result.vitalSigns.length === 0) {
      try {
        const extractedVitalSigns = extractVitalSigns(patientText);
        result.vitalSigns = [...extractedVitalSigns];
      } catch (error) {
        logger.error('Error in rule-based vital sign extraction:', error);
      }
    }
    
    // Extract medications with rule-based method as backup
    if ((extractionTypes.includes(ExtractionType.ALL) || extractionTypes.includes(ExtractionType.MEDICATIONS))
        && result.medications.length === 0) {
      try {
        // Get medication mentions from text
        const medicationMentions = extractMedicationMentions(patientText);
        
        // Process each medication mention
        for (const mention of medicationMentions) {
          const medication = medicalStructures.parseMedication(mention);
          if (medication) {
            result.medications.push(medication);
          }
        }
      } catch (error) {
        logger.error('Error in rule-based medication extraction:', error);
      }
    }
    
    // Extract symptoms with rule-based method as backup
    if ((extractionTypes.includes(ExtractionType.ALL) || extractionTypes.includes(ExtractionType.SYMPTOMS))
        && result.symptoms.length === 0) {
      try {
        // Extract potential symptoms from text
        const potentialSymptoms = extractPotentialSymptoms(patientText);
        
        // Map extracted symptoms to enhanced symptom data
        for (const symptom of potentialSymptoms) {
          const matchResult = matchMedicalTerms(symptom);
          
          if (matchResult && matchResult.terms.length > 0) {
            result.symptoms.push({
              reportedTerm: symptom,
              medicalTerm: matchResult.terms[0], // Use the first matched term
              confidence: 0.7 // Lower confidence for rule-based extraction
            });
          }
        }
        
        // If we have multiple symptoms, analyze the relationships between them
        if (result.symptoms.length > 1) {
          // Extract just the medical terms for analysis
          const medicalTerms = result.symptoms.map(s => s.medicalTerm);
          
          // Analyze the symptom relations
          const relationAnalysis = analyzeSymptomRelations(medicalTerms);
          
          // Enhance the symptom data with relationship information
          result.symptoms = result.symptoms.map(symptom => {
            // Check if this symptom is part of any detected cluster
            for (const cluster of relationAnalysis.detectedClusters) {
              if (cluster.symptoms.includes(symptom.medicalTerm)) {
                // Add associated symptoms from this cluster
                symptom.associatedSymptoms = cluster.symptoms.filter(s => s !== symptom.medicalTerm);
                
                // Add severity if not already set
                if (!symptom.severity && cluster.severity) {
                  // Map 'minor' from symptomRelations to 'mild' as used in EnhancedSymptomData
                  const mappedSeverity = cluster.severity === 'minor' ? 'mild' : cluster.severity;
                  symptom.severity = mappedSeverity;
                }
                
                // Add body location if not already set and we have body system info
                if (!symptom.bodyLocation && cluster.bodySystem) {
                  symptom.bodyLocation = cluster.bodySystem;
                }
              }
            }
            
            return symptom;
          });
        }
      } catch (error) {
        logger.error('Error in rule-based symptom extraction:', error);
      }
    }
    
    // Calculate overall confidence based on the amount of data extracted
    // The more data we extract, the higher our confidence
    let extractionConfidence = 0.5; // Start with neutral confidence
    
    if (result.medications.length > 0) extractionConfidence += 0.1;
    if (result.vitalSigns.length > 0) extractionConfidence += 0.1;
    if (result.symptoms.length > 0) extractionConfidence += 0.1;
    
    // Additional confidence if we have multiple items in each category
    if (result.medications.length > 2) extractionConfidence += 0.05;
    if (result.vitalSigns.length > 2) extractionConfidence += 0.05;
    if (result.symptoms.length > 2) extractionConfidence += 0.05;
    
    // Cap confidence at 0.95
    result.confidence = Math.min(0.95, extractionConfidence);
    
    logger.info(`Extraction complete: ${result.medications.length} medications, ${result.vitalSigns.length} vital signs, ${result.symptoms.length} symptoms`);
    return result;
  } catch (error) {
    logger.error('Error extracting medical data:', error);
    return result; // Return whatever we've managed to extract so far
  }
}

/**
 * Extract structured medical data using AI
 */
async function extractDataWithAI(text: string): Promise<{
  medications: medicalStructures.MedicationData[];
  vitalSigns: medicalStructures.VitalSignData[];
  symptoms: medicalStructures.EnhancedSymptomData[];
}> {
  logger.info("Extracting structured medical data with AI");
  
  try {
    // Import schemas for structured output
    const { medicationSchema, vitalSignSchema, symptomSchema } = await import('../schemas/medicalDataSchema');
    
    // Construct a prompt for the AI service
    const prompt = `
Extract structured medical information from the following patient text. 
Identify medications, vital signs, and symptoms with their characteristics.
Format the output as valid JSON according to these schemas:

MEDICATION SCHEMA:
${JSON.stringify(medicationSchema, null, 2)}

VITAL SIGN SCHEMA:
${JSON.stringify(vitalSignSchema, null, 2)}

SYMPTOM SCHEMA:
${JSON.stringify(symptomSchema, null, 2)}

Patient text:
${text}

Respond with only a JSON object containing these arrays:
{
  "medications": [...],
  "vitalSigns": [...],
  "symptoms": [...]
}
`;

    // Call OpenAI API for structured extraction
    let extractedData;
    try {
      // Create a modified prompt that instructs the model to return JSON
      const jsonPrompt = `${prompt}\n\nIMPORTANT: Your response must be a valid JSON object with the structure described above.`;
      
      const response = await openaiService.generateCompletion(jsonPrompt, {
        temperature: 0.1, // Low temperature for more accurate, deterministic answers
        max_tokens: 2000, // Allow enough tokens for a detailed response
        model: 'gpt-4o' // Use the most capable model for medical extraction
      });
      
      if (response.success && response.text) {
        try {
          // Handle both raw JSON and markdown-formatted code blocks
          let jsonText = response.text;
          
          // If the response is wrapped in markdown code blocks, extract just the JSON
          const jsonMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
          if (jsonMatch && jsonMatch[1]) {
            jsonText = jsonMatch[1];
          }
          
          // Try to parse the response as JSON
          extractedData = JSON.parse(jsonText);
          logger.info(`AI extracted: ${extractedData.medications?.length || 0} medications, ${extractedData.vitalSigns?.length || 0} vital signs, ${extractedData.symptoms?.length || 0} symptoms`);
        } catch (parseError) {
          logger.error('Failed to parse AI response as JSON:', parseError);
          logger.debug('AI response:', response.text);
          
          // Return empty arrays if parsing failed
          return {
            medications: [],
            vitalSigns: [],
            symptoms: []
          };
        }
      } else {
        logger.error('Failed to get AI response for medical data extraction:', response.error);
        return {
          medications: [],
          vitalSigns: [],
          symptoms: []
        };
      }
    } catch (error) {
      logger.error('Error calling OpenAI for medical data extraction:', error);
      return {
        medications: [],
        vitalSigns: [],
        symptoms: []
      };
    }
    
    // Validate the extracted data
    const validatedData = {
      medications: [] as medicalStructures.MedicationData[],
      vitalSigns: [] as medicalStructures.VitalSignData[],
      symptoms: [] as medicalStructures.EnhancedSymptomData[]
    };
    
    // Validate medications
    if (Array.isArray(extractedData.medications)) {
      extractedData.medications.forEach(med => {
        const validMed = medicalStructures.validateMedication(med);
        if (validMed) validatedData.medications.push(validMed);
      });
    }
    
    // Validate vital signs
    if (Array.isArray(extractedData.vitalSigns)) {
      extractedData.vitalSigns.forEach(vs => {
        const validVS = medicalStructures.validateVitalSign(vs);
        if (validVS) validatedData.vitalSigns.push(validVS);
      });
    }
    
    // Validate symptoms - using simple validation as validateSymptom may not exist
    if (Array.isArray(extractedData.symptoms)) {
      extractedData.symptoms.forEach(symptom => {
        if (symptom.reportedTerm && symptom.medicalTerm && typeof symptom.confidence === 'number') {
          validatedData.symptoms.push(symptom);
        }
      });
    }
    
    return validatedData;
  } catch (error) {
    logger.error('Error during AI-based extraction:', error);
    
    // Return empty arrays in case of error
    return {
      medications: [],
      vitalSigns: [],
      symptoms: []
    };
  }
}

/**
 * Extract medication mentions from text
 */
function extractMedicationMentions(text: string): string[] {
  const mentions: string[] = [];
  
  // Look for medication mentions using patterns
  const patterns = [
    /(?:taking|on|using|prescribed)(?:\s+a)?\s+([^,.]+?)(?:\s+for|\s+to|\s+because|,|\.)/gi,
    /(?:my medication|medication|medicines|drug|pills?)\s+(?:is|are|includes?|containing)?\s+([^,.]+?)(?:,|\.)/gi,
    /(?:I take|I use|I'm on|I am on|I'm taking|I am taking)\s+([^,.]+?)(?:\s+for|\s+to|\s+because|,|\.)/gi
  ];
  
  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      if (match[1] && match[1].trim().length > 0) {
        mentions.push(match[1].trim());
      }
    }
  }
  
  return mentions;
}

/**
 * Extract vital signs from text
 */
function extractVitalSigns(text: string): medicalStructures.VitalSignData[] {
  const vitalSigns: medicalStructures.VitalSignData[] = [];
  
  // Split text into sentences
  const sentences = text.split(/[.!?]+\s+/);
  
  for (const sentence of sentences) {
    const vs = medicalStructures.parseVitalSign(sentence);
    if (vs) {
      vitalSigns.push(vs);
    }
  }
  
  return vitalSigns;
}

/**
 * Map string to VitalSignType enum
 */
function mapToVitalSignType(type: string): medicalStructures.VitalSignType | undefined {
  const lowerType = type.toLowerCase();
  
  if (/\btemp|\btemperature/.test(lowerType)) return medicalStructures.VitalSignType.TEMPERATURE;
  if (/\bheart\s*rate|\bpulse/.test(lowerType)) return medicalStructures.VitalSignType.HEART_RATE;
  if (/\bblood\s*pressure|\bbp/.test(lowerType)) return medicalStructures.VitalSignType.BLOOD_PRESSURE;
  if (/\bresp|\brespiratory\s*rate/.test(lowerType)) return medicalStructures.VitalSignType.RESPIRATORY_RATE;
  if (/\bo2|\boxygen/.test(lowerType)) return medicalStructures.VitalSignType.OXYGEN_SATURATION;
  if (/\bpain/.test(lowerType)) return medicalStructures.VitalSignType.PAIN;
  if (/\bheight/.test(lowerType)) return medicalStructures.VitalSignType.HEIGHT;
  if (/\bweight/.test(lowerType)) return medicalStructures.VitalSignType.WEIGHT;
  if (/\bbmi|\bbody\s*mass\s*index/.test(lowerType)) return medicalStructures.VitalSignType.BMI;
  if (/\bglucose|\bsugar/.test(lowerType)) return medicalStructures.VitalSignType.BLOOD_GLUCOSE;
  
  return undefined;
}

/**
 * Map string to severity level
 */
function mapToSeverity(severity?: string): 'mild' | 'moderate' | 'severe' | undefined {
  if (!severity) return undefined;
  const lowerSeverity = severity.toLowerCase();
  
  if (/\bmild|\bslight|\bminor/.test(lowerSeverity)) return 'mild';
  if (/\bmoderate|\bmedium/.test(lowerSeverity)) return 'moderate';
  if (/\bsevere|\bhigh|\bintense|\bextreme/.test(lowerSeverity)) return 'severe';
  
  return undefined;
}

/**
 * Map string to temporal pattern
 */
function mapToTemporalPattern(pattern?: string): 'acute' | 'chronic' | 'intermittent' | 'constant' | 'worsening' | 'improving' | undefined {
  if (!pattern) return undefined;
  const lowerPattern = pattern.toLowerCase();
  
  if (/\bacute|\bsudden|\bnew\b/.test(lowerPattern)) return 'acute';
  if (/\bchronic|\blong\s*term|\blong\s*standing/.test(lowerPattern)) return 'chronic';
  if (/\bintermittent|\boff\s*and\s*on|\bperiodic/.test(lowerPattern)) return 'intermittent';
  if (/\bconstant|\bcontinuous|\balways/.test(lowerPattern)) return 'constant';
  if (/\bworse|\bworsening|\bincreasing/.test(lowerPattern)) return 'worsening';
  if (/\bbetter|\bimproving|\bdecreasing/.test(lowerPattern)) return 'improving';
  
  return undefined;
}

/**
 * Map string to impact level
 */
function mapToImpact(impact?: string): 'none' | 'minor' | 'moderate' | 'significant' | undefined {
  if (!impact) return undefined;
  const lowerImpact = impact.toLowerCase();
  
  if (/\bnone|\bno\s*impact/.test(lowerImpact)) return 'none';
  if (/\bminor|\bslightly|\ba\s*bit/.test(lowerImpact)) return 'minor';
  if (/\bmoderate|\bmid|\bsome/.test(lowerImpact)) return 'moderate';
  if (/\bsignificant|\blarge|\bmajor|\bsevere/.test(lowerImpact)) return 'significant';
  
  return undefined;
}

/**
 * Map string to vital sign status
 */
function mapToStatus(status?: string): 'normal' | 'low' | 'high' | undefined {
  if (!status) return undefined;
  const lowerStatus = status.toLowerCase();
  
  if (/\bnormal|\baverage|\bregular/.test(lowerStatus)) return 'normal';
  if (/\blow|\bbelow/.test(lowerStatus)) return 'low';
  if (/\bhigh|\babove|\belevated/.test(lowerStatus)) return 'high';
  
  return undefined;
}

export default {
  extractMedicalData,
  ExtractionType
}; 