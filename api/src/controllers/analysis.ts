/**
 * Analysis Controller
 * 
 * Handles requests related to medical data analysis:
 * - Symptom analysis
 * - Structured data extraction
 * - Patient summary generation
 */

import { Request, Response } from 'express';
import * as medicalDataProcessor from '../services/medicalDataProcessor';
import { ExtractionType } from '../services/medicalDataProcessor';

/**
 * Analyze symptoms from patient text
 * @param req Request object
 * @param res Response object
 */
export async function analyzeSymptoms(req: Request, res: Response) {
  const { text } = req.body;
  
  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return res.status(400).json({
      error: 'Patient text is required'
    });
  }
  
  try {
    // Extract only symptoms from the text
    const result = await medicalDataProcessor.extractMedicalData(
      text,
      [ExtractionType.SYMPTOMS]
    );
    
    return res.json({
      symptoms: result.symptoms,
      confidence: result.confidence
    });
  } catch (error) {
    return res.status(500).json({
      error: 'Error analyzing symptoms',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Extract structured data from patient text
 * @param req Request object
 * @param res Response object
 */
export async function extractStructuredData(req: Request, res: Response) {
  const { text, extractionTypes } = req.body;
  
  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return res.status(400).json({
      error: 'Patient text is required'
    });
  }
  
  let types: ExtractionType[] = [ExtractionType.ALL];
  
  // Convert string extraction types to enum values if provided
  if (Array.isArray(extractionTypes) && extractionTypes.length > 0) {
    types = extractionTypes
      .filter(type => Object.values(ExtractionType).includes(type as ExtractionType))
      .map(type => type as ExtractionType);
    
    // Default to ALL if no valid types provided
    if (types.length === 0) {
      types = [ExtractionType.ALL];
    }
  }
  
  try {
    const result = await medicalDataProcessor.extractMedicalData(text, types);
    
    return res.json(result);
  } catch (error) {
    return res.status(500).json({
      error: 'Error extracting structured data',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Generate a comprehensive patient summary
 * @param req Request object
 * @param res Response object
 */
export async function generatePatientSummary(req: Request, res: Response) {
  const { patientText, conversationHistory, patientInfo } = req.body;
  
  if (!patientText || typeof patientText !== 'string' || patientText.trim().length === 0) {
    return res.status(400).json({
      error: 'Patient text is required'
    });
  }
  
  try {
    // TODO: Implement comprehensive patient summary generation
    // For now, just return structured data extraction with a note
    const structuredData = await medicalDataProcessor.extractMedicalData(
      patientText,
      [ExtractionType.ALL]
    );
    
    return res.json({
      summary: "Patient summary generation not yet implemented",
      structuredData,
      patientInfo
    });
  } catch (error) {
    return res.status(500).json({
      error: 'Error generating patient summary',
      details: error instanceof Error ? error.message : String(error)
    });
  }
} 