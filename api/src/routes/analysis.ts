import express from 'express';
import * as analysisController from '../controllers/analysis';
import appointmentNecessityService from '../services/appointmentNecessityService';
import { asyncHandler } from '../middleware/asyncHandler';
import * as openaiService from '../services/openaiService';

const router = express.Router();

// Analyze symptoms from text
router.post('/symptoms', asyncHandler(analysisController.analyzeSymptoms));

// Extract structured data from text
router.post('/extract-structured-data', asyncHandler(analysisController.extractStructuredData));

// Generate a patient summary
router.post('/generate-summary', asyncHandler(analysisController.generatePatientSummary));

/**
 * @api {post} /analysis/extract-structured-symptoms Extract structured symptom data
 * @apiName ExtractStructuredSymptoms
 * @apiGroup Analysis
 * @apiDescription Extracts structured symptom data from a conversation using the enhanced GPT-4 model.
 * 
 * @apiParam {Array} conversationHistory Array of conversation messages
 * @apiParam {String} conversationHistory[].content Message content
 * @apiParam {String} conversationHistory[].role Role of sender (user or assistant)
 * 
 * @apiSuccess {Boolean} success Whether the operation was successful
 * @apiSuccess {Object} data Structured symptom data
 * @apiSuccess {String} data.chiefComplaint Primary symptom or concern
 * @apiSuccess {String} data.severity Overall severity (minor, moderate, urgent)
 * @apiSuccess {Array} data.symptoms Array of detailed symptom objects
 * @apiSuccess {Array} data.medicalHistory Medical history items
 * @apiSuccess {Array} data.medications Medications mentioned
 * @apiSuccess {Array} data.vitalConcerns Any urgent medical concerns
 * @apiSuccess {String} data.assessmentSummary Summary assessment of the situation
 * @apiSuccess {Array} data.recommendedActions Recommended next steps
 * 
 * @apiError (400) BadRequest Missing or invalid conversationHistory
 * @apiError (500) ServerError Error extracting structured data
 */
router.post('/extract-structured-symptoms', asyncHandler(async (req, res) => {
  const { conversationHistory } = req.body;
  
  if (!conversationHistory || !Array.isArray(conversationHistory)) {
    return res.status(400).json({
      success: false,
      error: 'Conversation history is required and must be an array'
    });
  }
  
  try {
    // Use the enhanced OpenAI service
    const result = await openaiService.extractStructuredSymptomData(conversationHistory);
    
    if (!result.success) {
      return res.status(500).json({
        success: false,
        error: result.error || 'Error extracting structured symptom data'
      });
    }
    
    return res.json({
      success: true,
      data: result.data
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : String(error)
    });
  }
}));

/**
 * @api {post} /analysis/appointment-necessity Assess appointment necessity
 * @apiName AssessAppointmentNecessity
 * @apiGroup Analysis
 * @apiDescription Determines if an appointment is necessary based on patient text,
 *                 and provides specialty recommendations using an LLM-based approach.
 * 
 * @apiParam {String} patientText Patient's description of symptoms and health context
 * @apiParam {Object} [patientInfo] Additional patient information
 * @apiParam {Number} [patientInfo.age] Patient's age
 * @apiParam {String} [patientInfo.gender] Patient's gender ('male', 'female', 'other')
 * @apiParam {Boolean} [patientInfo.isPregnant] Whether the patient is pregnant
 * @apiParam {Boolean} [includeReasoning] Whether to include detailed reasoning in the response
 * 
 * @apiSuccess {Boolean} needsAppointment Whether an appointment is recommended
 * @apiSuccess {String} urgencyLevel Urgency level (routine, prompt, urgent, emergency)
 * @apiSuccess {String} recommendedTimeframe Human-readable timeframe (e.g., "within 1-2 weeks")
 * @apiSuccess {String} recommendedSpecialty Recommended medical specialty
 * @apiSuccess {String[]} alternateSpecialties Alternative specialties that may be appropriate
 * @apiSuccess {Number} certainty Confidence in the recommendation (0-1)
 * @apiSuccess {String} reasonForRecommendation Explanation for the recommendation
 * @apiSuccess {Object[]} detectedSymptoms Symptoms detected in the conversation
 * 
 * @apiError (400) BadRequest Invalid or missing patient text
 * @apiError (500) ServerError Error assessing appointment necessity
 */
router.post('/appointment-necessity', asyncHandler(async (req, res) => {
  const { patientText, patientInfo, includeReasoning } = req.body;
  
  if (!patientText || typeof patientText !== 'string' || patientText.trim().length === 0) {
    return res.status(400).json({
      error: 'Patient text is required'
    });
  }
  
  try {
    // Convert the single text into a fake conversation format
    const fakeConversation = [{
      sender: 'user',
      content: patientText
    }];
    
    const assessment = await appointmentNecessityService.assessAppointmentNecessity(
      fakeConversation,
      null,
      {
        includeReasoning: !!includeReasoning,
        patientAge: patientInfo?.age,
        patientGender: patientInfo?.gender,
        patientPregnant: patientInfo?.isPregnant
      }
    );
    
    return res.json(assessment);
  } catch (error) {
    return res.status(500).json({
      error: 'Error assessing appointment necessity',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}));

export default router; 