import OpenAI from 'openai';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Get configuration from environment
const apiKey = process.env.GPT4O_API_KEY; // Using GPT-4o API key for intent classification
const baseURL = process.env.GPT4O_API_BASE_URL || 'https://api.openai.com/v1';
const modelName = process.env.INTENT_CLASSIFIER_MODEL || 'gpt-4o-mini'; // Using smaller model for efficiency

// Initialize the OpenAI client
const openaiClient = new OpenAI({
  apiKey: apiKey || 'invalid_key',
  baseURL,
});

// Intent categories
export enum IntentType {
  MEDICAL = 'medical', // Medical questions, symptom assessment, health advice
  SCHEDULING = 'scheduling', // Appointment scheduling requests
  GENERAL = 'general', // General questions, app navigation, non-medical
}

/**
 * Classify the user's intent to route to the appropriate AI model
 * @param userMessage The user's message
 * @param conversationHistory Previous messages for context
 * @returns The classified intent type
 */
export async function classifyIntent(userMessage: string, conversationHistory: any[] = []): Promise<{
  success: boolean;
  intent?: IntentType;
  confidence?: number;
  error?: string;
}> {
  try {
    // Extract relevant context from conversation history
    const relevantHistory = conversationHistory.slice(-5); // Last 5 messages for context
    
    const conversationContext = relevantHistory
      .map(msg => `${msg.role}: ${msg.content}`)
      .join('\n');

    // Create the classification prompt
    const prompt = `
      Analyze the following user message and determine the primary intent.
      Classify it into exactly ONE of these categories:
      - MEDICAL: Questions about symptoms, medical conditions, health advice, medication, etc.
      - SCHEDULING: Appointment scheduling, rescheduling, cancellation, or availability
      - GENERAL: App navigation, general questions, greetings, non-medical topics

      User message: "${userMessage}"
      
      ${conversationContext ? `Recent conversation context:\n${conversationContext}` : ''}
      
      Respond with only the category name: MEDICAL, SCHEDULING, or GENERAL
    `;

    // Make the API call with a smaller, efficient model
    const completion = await openaiClient.chat.completions.create({
      model: modelName,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1, // Low temperature for consistent results
      max_tokens: 10, // Very short response needed
    });

    const response = completion.choices[0]?.message?.content?.trim().toUpperCase() || '';
    
    // Parse the response
    if (response.includes('MEDICAL')) {
      return { success: true, intent: IntentType.MEDICAL, confidence: 0.9 };
    } else if (response.includes('SCHEDULING')) {
      return { success: true, intent: IntentType.SCHEDULING, confidence: 0.9 };
    } else if (response.includes('GENERAL')) {
      return { success: true, intent: IntentType.GENERAL, confidence: 0.9 };
    } else {
      // Default to GENERAL if unclear (safer than medical)
      console.log(`Unclear intent classification: "${response}", defaulting to GENERAL`);
      return { success: true, intent: IntentType.GENERAL, confidence: 0.6 };
    }
  } catch (error: any) {
    console.error('Error classifying intent:', error);
    
    // Default to general on error (safer)
    return {
      success: false,
      intent: IntentType.GENERAL, // Default to general on failure
      confidence: 0.5,
      error: error.message || 'Error classifying intent',
    };
  }
}

/**
 * Simple keyword-based intent classification (fallback if API is unavailable)
 * @param userMessage The user's message
 * @returns The classified intent type
 */
export function classifyIntentWithKeywords(userMessage: string): IntentType {
  const lowercaseMessage = userMessage.toLowerCase();
  
  // Medical keywords
  const medicalKeywords = [
    'symptom', 'pain', 'hurt', 'ache', 'doctor', 'medical', 'health', 
    'sick', 'illness', 'disease', 'condition', 'fever', 'cough', 'cold',
    'headache', 'stomach', 'throat', 'blood', 'heart', 'breathing', 'breath',
    'medicine', 'medication', 'prescription', 'diagnose', 'diagnosis',
    'treatment', 'cure', 'infection', 'virus', 'bacterial', 'chronic',
    'acute', 'nausea', 'vomit', 'dizzy', 'allergy', 'allergic', 'rash'
  ];
  
  // Scheduling keywords
  const schedulingKeywords = [
    'schedule', 'appointment', 'book', 'reserve', 'slot', 'time', 'date',
    'calendar', 'availability', 'available', 'meet', 'meeting', 'visit',
    'consultation', 'reschedule', 'cancel', 'change', 'postpone', 'doctor',
    'consultation', 'clinic', 'hospital', 'tomorrow', 'today', 'monday', 
    'tuesday', 'wednesday', 'thursday', 'friday', 'next week', 'weekend'
  ];
  
  // Check for medical keywords
  const hasMedicalKeywords = medicalKeywords.some(keyword => 
    lowercaseMessage.includes(keyword)
  );
  
  // Check for scheduling keywords
  const hasSchedulingKeywords = schedulingKeywords.some(keyword => 
    lowercaseMessage.includes(keyword)
  );
  
  // Determine intent based on keyword matches
  if (hasMedicalKeywords && !hasSchedulingKeywords) {
    return IntentType.MEDICAL;
  } else if (hasSchedulingKeywords) {
    return IntentType.SCHEDULING;
  } else {
    return IntentType.GENERAL;
  }
}

export default {
  classifyIntent,
  classifyIntentWithKeywords,
  IntentType
}; 