import api from './api';

/**
 * Types for structured symptom data
 */
export interface SymptomDetail {
  name: string;
  duration: string;
  severity: string;
  description: string;
}

export interface StructuredSymptomData {
  chiefComplaint: string;
  severity: 'minor' | 'moderate' | 'urgent';
  symptoms: SymptomDetail[];
  medicalHistory: string[];
  medications: string[];
  vitalConcerns: string[];
  assessmentSummary: string;
  recommendedActions: string[];
}

/**
 * Process a patient message and generate a response that helps collect symptom information
 * @param patientMessage - The message from the patient
 * @param conversationHistory - The previous messages in the conversation
 * @returns The AI response with appropriate follow-up questions
 */
export const processPatientMessage = async (
  patientMessage: string,
  conversationHistory: Array<{sender: 'user' | 'ai', text: string}>
) => {
  try {
    // Format the conversation history for the API
    const formattedHistory = conversationHistory.map(msg => ({
      role: msg.sender === 'user' ? 'user' : 'assistant',
      content: msg.text
    }));
    
    // Send to the guided symptom collection API using GPT-4o
    const response = await api.requestGuidedSymptomCollection(
      patientMessage,
      formattedHistory
    );
    
    return response;
  } catch (error) {
    console.error('Error processing patient message for symptom collection:', error);
    throw error;
  }
};

/**
 * Extract structured symptom data from the conversation
 * @param conversationHistory - The full conversation history
 * @returns Structured symptom data object
 */
export const extractStructuredSymptomData = async (
  conversationHistory: Array<{sender: 'user' | 'ai', text: string}>
) => {
  try {
    // Format the conversation history for the API
    const formattedHistory = conversationHistory.map(msg => ({
      role: msg.sender === 'user' ? 'user' : 'assistant', 
      content: msg.text
    }));
    
    // Use the API's unified structured data extraction
    console.log('Using unified API endpoint for structured symptom data extraction');
    
    try {
      const response = await api.extractStructuredSymptomData(formattedHistory);
      
      if (response && response.structuredSummary) {
        return response.structuredSummary as StructuredSymptomData;
      } else {
        console.error('Invalid response format from API');
        throw new Error('Invalid response format from API');
      }
    } catch (error) {
      console.error('Error calling extractStructuredSymptomData:', error);
      throw error;
    }
  } catch (error) {
    console.error('Error extracting structured symptom data:', error);
    throw error;
  }
};

/**
 * Determine if the conversation stage should transition based on the conversation history
 * @param conversationHistory - The full conversation history
 * @returns The recommended next stage
 */
export const determineConversationStage = async (
  conversationHistory: Array<{sender: 'user' | 'ai', text: string}>
): Promise<{stage: 'initial' | 'followup' | 'assessment' | 'recommendation', confidence: number}> => {
  try {
    // Format the conversation history for the API
    const formattedHistory = conversationHistory.map(msg => ({
      role: msg.sender === 'user' ? 'user' : 'assistant', 
      content: msg.text
    }));
    
    // Use the API to determine the appropriate conversation stage
    const response = await api.determineConversationStage(formattedHistory);
    
    if (response && response.success) {
      return {
        stage: response.stage,
        confidence: response.confidence || 0.7
      };
    } else {
      console.error('Invalid response format for conversation stage determination');
      // Default to followup if we're not sure
      return {
        stage: 'followup',
        confidence: 0.5
      };
    }
  } catch (error) {
    console.error('Error determining conversation stage:', error);
    return {
      stage: 'followup',
      confidence: 0.5
    };
  }
};

/**
 * Check if the conversation contains enough information to analyze symptoms
 * @param conversationHistory - The full conversation history
 * @returns Whether or not enough information is present
 */
export const hasEnoughInfoForAnalysis = async (
  conversationHistory: Array<{sender: 'user' | 'ai', text: string}>
): Promise<boolean> => {
  try {
    if (conversationHistory.length < 4) {
      return false;
    }
    
    // Use LLM to determine if we have enough information
    const formattedHistory = conversationHistory.map(msg => ({
      role: msg.sender === 'user' ? 'user' : 'assistant', 
      content: msg.text
    }));
    
    const response = await api.checkInfoCompleteness(formattedHistory);
    
    return response?.hasEnoughInfo || false;
  } catch (error) {
    console.error('Error checking if enough info for analysis:', error);
    return conversationHistory.length >= 6; // Fallback heuristic
  }
};

export default {
  processPatientMessage,
  extractStructuredSymptomData,
  determineConversationStage,
  hasEnoughInfoForAnalysis
}; 