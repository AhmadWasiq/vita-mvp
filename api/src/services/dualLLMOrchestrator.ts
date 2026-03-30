// Import our unified OpenAI service instead of multiple services
import openaiService from './openaiService';
import { IntentType } from './openaiService';

/**
 * Simplified orchestrator that delegates all calls to the unified OpenAI service
 */

/**
 * Process a user message and route it to the appropriate AI model via the unified service
 */
export async function processMessage(
  userMessage: string, 
  messageHistory: any[] = [], 
  enhancedContext?: string,
  userProfile: any = null
) {
  console.log('Orchestrator forwarding to unified OpenAI service:', { 
    messageLength: userMessage.length,
    hasEnhancedContext: !!enhancedContext,
    enhancedContextLength: enhancedContext?.length || 0
  });
  
  return await openaiService.processMessage(userMessage, messageHistory, enhancedContext);
}

/**
 * Assess symptoms via the unified service
 */
export async function assessSymptoms(symptoms: string) {
  const prompt = `
    The user has described the following symptoms:
    "${symptoms}"
    
    Please provide:
    1. A brief assessment of these symptoms
    2. Whether they should consider seeing a doctor
    3. What type of specialist might be appropriate if they need to see a doctor
    4. What general information might be helpful for them to know
    
    Format your response in a structured way that's easy to read.
  `;
  
  const response = await openaiService.processMedicalRequest(prompt, []);
  
  if (response.success) {
    return {
      success: true,
      assessment: response.message
    };
  } else {
    return {
      success: false,
      error: response.error || 'Error assessing symptoms'
    };
  }
}

/**
 * Generate a doctor summary via the unified service
 */
export async function generateDoctorSummary(conversationHistory: any[]) {
  const prompt = `
    Based on the conversation history provided, please generate a concise summary that a doctor would find helpful.
    Focus on:
    1. Key symptoms and their duration
    2. Relevant medical history mentioned
    3. Current medications or treatments discussed
    4. Specific concerns the patient has expressed
    
    Format this as a structured clinical note that a healthcare provider could quickly review.
  `;
  
  const response = await openaiService.processMedicalRequest(prompt, conversationHistory);
  
  if (response.success) {
    return {
      success: true,
      summary: response.message
    };
  } else {
    return {
      success: false,
      error: response.error || 'Error generating doctor summary'
    };
  }
}

/**
 * Guided symptom collection via the unified service
 */
export async function guidedSymptomCollection(initialSymptoms: string, conversationHistory: any[] = []) {
  const prompt = `
    The user has described these initial symptoms:
    "${initialSymptoms}"
    
    Based on these symptoms, please:
    1. Ask 3-5 focused follow-up questions to gather more information
    2. Keep your questions clear and concise
    3. Ask one question at a time, formatted as a numbered list
    4. Focus on duration, severity, related symptoms, and relevant history
    
    Keep your response brief and focused only on gathering more information.
  `;
  
  const response = await openaiService.processMedicalRequest(prompt, conversationHistory);
  
  if (response.success) {
    return {
      success: true,
      response: response.message
    };
  } else {
    return {
      success: false,
      error: response.error || 'Error with guided symptom collection'
    };
  }
}

/**
 * Evaluate if an appointment is needed via the unified service
 */
export async function evaluateAppointmentNeed(symptoms: string, conversationHistory: any[] = []) {
  const prompt = `
    Based on these symptoms:
    "${symptoms}"
    
    Evaluate if this person should see a doctor and if so, what kind of doctor/specialist.
    
    Please include:
    1. Whether they should seek medical attention
    2. The urgency (immediate, within 24 hours, this week, etc.)
    3. The type of specialist if applicable
    4. General guidance about these symptoms
    
    Format your response clearly and concisely.
  `;
  
  const response = await openaiService.processMedicalRequest(prompt, conversationHistory);
  
  if (response.success) {
    return {
      success: true,
      assessment: response.message
    };
  } else {
    return {
      success: false,
      error: response.error || 'Error evaluating appointment need'
    };
  }
}

/**
 * Extract structured symptom data via the unified service
 */
export async function extractStructuredSymptomData(conversationHistory: any[]) {
  const prompt = `
    Please analyze this conversation and extract structured information about the user's symptoms.
    
    For each symptom mentioned, provide:
    1. The symptom name
    2. Duration (if mentioned)
    3. Severity (if mentioned)
    4. Any triggers or alleviating factors mentioned
    5. Related symptoms
    
    Format the response as a structured list that could be easily parsed.
  `;
  
  const response = await openaiService.processMedicalRequest(prompt, conversationHistory);
  
  if (response.success) {
    return {
      success: true,
      data: response.message
    };
  } else {
    return {
      success: false,
      error: response.error || 'Error extracting structured symptom data'
    };
  }
}

// Export the default object
export default {
  processMessage,
  assessSymptoms,
  generateDoctorSummary,
  guidedSymptomCollection,
  evaluateAppointmentNeed,
  extractStructuredSymptomData
}; 