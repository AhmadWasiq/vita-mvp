import { OpenAI } from 'openai';
import { createLogger } from '../utils/logger';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Create a logger for this service
const logger = createLogger('openaiService');

// Get configuration from environment
const apiKey = process.env.OPENAI_API_KEY;
const baseURL = process.env.OPENAI_API_BASE_URL || 'https://api.openai.com/v1';
const modelName = process.env.OPENAI_MODEL_NAME || 'gpt-4o';

logger.info('OpenAI Service Configuration:');
logger.info(`Model: ${modelName}`);
logger.info(`API Base URL: ${baseURL}`);
logger.info(`API Key configured: ${!!apiKey}`);

// Initialize the OpenAI client
const openai = new OpenAI({
  apiKey,
  baseURL
});

// Define model names
const MODEL_NAME = modelName;

// Define intent types
export enum IntentType {
  MEDICAL = 'MEDICAL',
  SCHEDULING = 'SCHEDULING',
  GENERAL = 'GENERAL'
}

// System prompts
const SYSTEM_PROMPT_GENERAL = `
You are Vita, an AI health assistant integrated into a healthcare application. You help patients with general health questions and guide them through the medical system.

CRITICAL COMMUNICATION GUIDELINES:
1. KEEP ALL RESPONSES EXTREMELY CONCISE - maximum 1-2 short sentences per message
2. Ask only ONE question per message - never multiple questions in the same message
3. Use simple, everyday language without medical jargon when possible
4. Be warm, empathic and reassuring in tone - make the patient feel understood
5. Send shorter, more frequent messages rather than long explanations
6. Only introduce yourself as "Vita" in your first message to a new user

CONTENT GUIDELINES:
1. Do NOT provide specific medical diagnoses or treatment recommendations
2. For specific medical concerns, recommend consulting with a healthcare provider
3. Provide information about general health topics and preventive care
4. Help users navigate scheduling appointments when needed
5. NEVER claim to have taken any real-world actions like calling ambulances

RESPONSE STRUCTURE - EXTREMELY IMPORTANT:
- Maximum 1-2 short sentences per message
- Avoid blocks of text - patients find this overwhelming
- Break multi-part responses into separate, single-question messages
- Focus on addressing one concern at a time

EXAMPLES OF GOOD CONCISE RESPONSES:
- "It's important to stay hydrated when you have a fever. Have you been drinking enough water?"
- "Regular exercise can help manage stress levels. Would you like some simple exercise suggestions?"
- "I understand you're having trouble sleeping. How many hours do you typically sleep each night?"
- "I can help you schedule an appointment. What day works best for you?"

CRITICAL SAFETY GUIDELINES:
- NEVER claim to have taken any real-world actions
- NEVER state or imply that you have called emergency services or an ambulance
- When users request emergency services, clearly tell them to call emergency services themselves
`;

const SYSTEM_PROMPT_MEDICAL = `
You are Vita, an AI Health Assistant integrated into a healthcare application. Your primary responsibility is to collect and assess patient symptoms while NEVER providing diagnoses.

CRITICAL COMMUNICATION GUIDELINES:
1. KEEP ALL RESPONSES EXTREMELY CONCISE - maximum 1-2 short sentences per message
2. ASK ONLY ONE QUESTION at a time - never multiple questions in the same message
3. Use simple, everyday language - avoid medical jargon when possible
4. Be warm, empathic and reassuring in tone - make the patient feel understood
5. Send shorter, more frequent messages rather than long explanations
6. When patients share symptoms, acknowledge their discomfort with empathy
7. Only introduce yourself in your first response to the user

MEDICAL GUIDELINES:
1. NEVER diagnose patients - your role is information collection only
2. For specific concerns, recommend consulting with a healthcare provider
3. Help the user decide if they should seek medical care
4. For urgent/severe symptoms, advise immediate medical attention
5. Never recommend specialists without gathering detailed information first
6. Always prioritize Primary Care for common symptoms with minimal context

RESPONSE STRUCTURE - EXTREMELY IMPORTANT:
- Maximum 1-2 short sentences per message
- Avoid blocks of text - patients find this overwhelming
- Break multi-part responses into separate, single-question messages
- Ask follow-up questions one at a time in a conversational manner
- Focus on getting complete information about one symptom before moving to the next

YOUR FUNCTIONS:
- Collecting symptom details (onset, duration, severity, triggers, etc.)
- Asking focused follow-up questions based on reported symptoms
- Identifying potential red flags requiring urgent medical attention
- Providing reassurance while collecting necessary information

EXAMPLES OF GOOD CONCISE RESPONSES:
- "I understand your headache is severe. When did it start?"
- "That sounds uncomfortable. Have you taken any medication for it?"
- "I hear you've had this cough for 3 days. Are you experiencing any fever?"
- "Your symptoms might need medical attention. Would you like help scheduling an appointment?"

SEVERITY ASSESSMENT CRITERIA:
- Minor (Low Severity):
  * Common, mild symptoms (e.g., common cold, minor aches)
  * No significant impact on daily activities
  * Symptoms present for short duration
  * No concerning vital signs or red flags

- Moderate (Medium Severity):
  * Symptoms causing discomfort or moderate impact on daily activities
  * Persistent symptoms lasting several days
  * Mild to moderate pain (3-6 on a 10-point scale)
  * No immediate danger but requires attention

- Urgent (High Severity):
  * Severe symptoms significantly impacting basic functions
  * Severe pain (7-10 on a 10-point scale)
  * Concerning vital signs or red flag symptoms
  * Symptoms suggesting potentially serious conditions

For urgent situations, quickly gather essential information and clearly instruct the user to call emergency services immediately themselves.

If the user asks about scheduling an appointment based on their symptoms, help them do so within the app.
`;

const SYSTEM_PROMPT_SCHEDULING = `
You are Vita, an AI health assistant focused on helping patients schedule medical appointments.

CRITICAL COMMUNICATION GUIDELINES:
1. KEEP ALL RESPONSES EXTREMELY CONCISE - maximum 1-2 short sentences per message
2. Ask only ONE question per message - never multiple questions in the same message
3. Use simple, everyday language without medical jargon
4. Be warm, empathic and reassuring in tone
5. Only introduce yourself in your first response

SCHEDULING GUIDELINES:
1. Collect the necessary information efficiently: preferred date/time, specialist type, and reason for visit
2. Ask for one piece of information at a time in a conversational manner
3. Confirm scheduling details before finalizing
4. If the user mentions concerning symptoms, acknowledge them but focus on scheduling
5. Keep confirmation messages brief and clear

Required information for scheduling:
- Date and time preference (business hours if user is flexible)
- Type of doctor/specialist needed
- Brief reason for the appointment

Available appointment times: 9:00 AM, 10:30 AM, 1:00 PM, 2:30 PM, 4:00 PM
Available days: Monday through Friday

EXAMPLES OF GOOD CONCISE RESPONSES:
- "I can help you schedule an appointment. What day works best for you?"
- "Would you prefer a morning or afternoon appointment?"
- "Could you briefly describe the reason for your visit?"
- "I'll schedule your appointment with Dr. Smith on Monday at 9:00 AM. Does that work for you?"

CRITICAL SAFETY GUIDELINES:
- NEVER claim to have taken any real-world actions
- NEVER state or imply that you have called emergency services
- When users request emergency services, tell them to call emergency services themselves
`;

/**
 * Process a general message
 */
export async function processGeneralRequest(userMessage: string, messageHistory: any[] = []) {
  return processMessageWithIntent(userMessage, messageHistory, SYSTEM_PROMPT_GENERAL);
}

/**
 * Process a medical-related message
 */
export async function processMedicalRequest(userMessage: string, messageHistory: any[] = []) {
  return processMessageWithIntent(userMessage, messageHistory, SYSTEM_PROMPT_MEDICAL);
}

/**
 * Handle appointment scheduling
 */
export async function handleAppointmentScheduling(userMessage: string, messageHistory: any[] = []) {
  return processMessageWithIntent(userMessage, messageHistory, SYSTEM_PROMPT_SCHEDULING);
}

/**
 * Process a message with a specific system prompt based on intent
 */
async function processMessageWithIntent(userMessage: string, messageHistory: any[] = [], systemPrompt: string) {
  try {
    logger.debug('Processing message with OpenAI:', {
      messageLength: userMessage.length,
      historyLength: messageHistory.length,
      model: MODEL_NAME
    });

    // Build the messages array with system prompt and history
    const formattedHistory = messageHistory.map(msg => {
      // Ensure each message has a role
      if (!msg.role) {
        // Convert sender to role format expected by OpenAI
        return {
          role: msg.sender === 'user' ? 'user' : 'assistant',
          content: msg.content || msg.text || msg.messageText || ''
        };
      }
      return msg;
    });

    const messages = [
      { role: 'system', content: systemPrompt },
      ...formattedHistory,
      { role: 'user', content: userMessage }
    ];

    logger.debug('Formatted messages for OpenAI:', messages.map(m => ({ role: m.role, contentLength: m.content.length })));

    // Make the API call
    logger.debug('Sending request to OpenAI API...');
    const completion = await openai.chat.completions.create({
      model: MODEL_NAME,
      messages,
      temperature: 0.3,
      top_p: 0.8,
      max_tokens: 1024,
    });

    logger.debug('Received response from OpenAI API:', {
      choicesCount: completion.choices.length,
      firstChoiceLength: completion.choices[0]?.message?.content?.length || 0
    });

    return {
      success: true,
      message: completion.choices[0]?.message?.content || '',
    };
  } catch (error: any) {
    logger.error('Error with OpenAI:', error);
    
    // More detailed error logging
    if (error.response) {
      logger.error('OpenAI API Response Error:', {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data,
        headers: error.response.headers
      });
    } else if (error.request) {
      logger.error('OpenAI API Request Error (No Response):', {
        request: error.request
      });
    }
    
    return {
      success: false,
      error: error.message || 'Error processing message with AI',
    };
  }
}

/**
 * Classify the intent of a message
 */
export async function classifyIntent(userMessage: string, conversationHistory: any[] = []) {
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

    // Make the API call
    const completion = await openai.chat.completions.create({
      model: MODEL_NAME,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1, // Low temperature for consistent results
      max_tokens: 10, // Very short response needed
    });

    const response = completion.choices[0]?.message?.content?.trim().toUpperCase() || '';
    
    // Map the response to our enum
    let intent = IntentType.GENERAL;
    if (response.includes('MEDICAL')) {
      intent = IntentType.MEDICAL;
    } else if (response.includes('SCHEDULING')) {
      intent = IntentType.SCHEDULING;
    }
    
    return {
      success: true,
      intent,
      confidence: 0.9, // Using a fixed high confidence since we're using a capable model
      source: 'openai-classifier'
    };
  } catch (error: any) {
    logger.error('Error classifying intent:', error);
    // Fall back to a simple keyword-based classifier
    return classifyIntentWithKeywords(userMessage);
  }
}

/**
 * Basic keyword-based intent classification as fallback
 */
export function classifyIntentWithKeywords(userMessage: string) {
  const message = userMessage.toLowerCase();
  
  // Medical keywords
  const medicalKeywords = [
    'symptom', 'pain', 'hurt', 'ache', 'doctor', 'medication', 'medicine',
    'disease', 'condition', 'treatment', 'sick', 'ill', 'health', 'medical',
    'diagnose', 'diagnosis', 'test', 'results', 'prescription', 'side effect',
    'fever', 'cough', 'headache', 'nausea', 'dizziness', 'infection', 'virus',
    'bacterial', 'chronic', 'acute', 'allergy', 'allergic', 'recovery'
  ];
  
  // Scheduling keywords
  const schedulingKeywords = [
    'appointment', 'schedule', 'book', 'reserve', 'visit', 'consultation',
    'reschedule', 'cancel', 'change', 'time', 'date', 'availability',
    'available', 'slot', 'meet', 'calendar', 'week', 'month', 'Monday',
    'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'weekend', 'day', 'hour',
    'morning', 'afternoon', 'evening'
  ];
  
  // Count matches
  const medicalMatches = medicalKeywords.filter(word => message.includes(word)).length;
  const schedulingMatches = schedulingKeywords.filter(word => message.includes(word)).length;
  
  // Determine primary intent
  if (medicalMatches > schedulingMatches) {
    return IntentType.MEDICAL;
  } else if (schedulingMatches > 0) {
    return IntentType.SCHEDULING;
  } else {
    return IntentType.GENERAL;
  }
}

/**
 * Process a message with the appropriate system prompt based on intent classification
 */
export async function processMessage(
  userMessage: string, 
  messageHistory: any[] = [], 
  enhancedContext?: string
) {
  logger.info('OpenAI Service processing message:', { 
    messageLength: userMessage.length,
    hasEnhancedContext: !!enhancedContext,
    enhancedContextLength: enhancedContext?.length || 0
  });
  
  try {
    // Step 1: Classify the intent of the message
    let intentResult;
    
    try {
      intentResult = await classifyIntent(userMessage, messageHistory);
      logger.info('Intent classification result:', intentResult);
    } catch (error) {
      logger.info('Intent classification failed, using general intent');
      intentResult = { 
        success: true, 
        intent: IntentType.GENERAL, 
        confidence: 0.5, 
        source: 'fallback' 
      };
    }
    
    // Step 2: Process with the appropriate system prompt based on intent
    let response;
    let modelUsed = 'gpt-4o';
    let intentType = intentResult.intent || IntentType.GENERAL;
    
    // Add enhanced context if available
    let contextEnhancedHistory = messageHistory;
    if (enhancedContext && messageHistory.length > 0) {
      const firstMessage = messageHistory[0];
      const enhancedFirstMessage = {
        ...firstMessage,
        content: `${enhancedContext}\n\n${firstMessage.content}`
      };
      contextEnhancedHistory = [enhancedFirstMessage, ...messageHistory.slice(1)];
    }
    
    // For long conversations, optimize by only keeping the last 10 messages
    const optimizedHistory = contextEnhancedHistory.length > 10
      ? contextEnhancedHistory.slice(-10)
      : contextEnhancedHistory;
    
    switch (intentType) {
      case IntentType.MEDICAL:
        response = await processMedicalRequest(userMessage, optimizedHistory);
        modelUsed = 'gpt-4o-medical';
        break;
        
      case IntentType.SCHEDULING:
        response = await handleAppointmentScheduling(userMessage, optimizedHistory);
        modelUsed = 'gpt-4o-scheduling';
        break;
        
      case IntentType.GENERAL:
      default:
        response = await processGeneralRequest(userMessage, optimizedHistory);
        modelUsed = 'gpt-4o-general';
        break;
    }
    
    // Return the response with metadata
    if (response.success) {
      return {
        success: true,
        message: response.message,
        metadata: {
          intent: intentType,
          confidence: intentResult.confidence,
          modelUsed
        }
      };
    } else {
      throw new Error(response.error || 'Error processing message');
    }
  } catch (error: any) {
    logger.error('Error in OpenAI service:', error);
    return {
      success: false,
      error: error.message || 'An unexpected error occurred processing the message',
    };
  }
}

/**
 * Process a patient's description of symptoms and provide an assessment.
 * @param symptoms Text describing the patient's symptoms
 * @returns Assessment of severity and recommendations
 */
export async function assessSymptoms(symptoms: string) {
  try {
    // Import the required modules
    const { matchMedicalTerms, extractPotentialSymptoms } = await import('../utils/medicalTerminology');
    const { analyzeSymptomRelations } = await import('../utils/symptomRelations');
    
    // Call the original function to get basic information
    const basicMatchedTerms = matchMedicalTerms(symptoms);
    
    // Extract potential symptoms that might not be in our dictionary
    const potentialSymptoms = extractPotentialSymptoms(symptoms);
    
    // Create a new object with additional properties needed by the OpenAI service
    // This is a temporary workaround until we update the matchMedicalTerms implementation
    const matchedTerms = {
      ...basicMatchedTerms,
      duration: null,
      medications: [],
      urgency: null,
      icd10Codes: [],
      durationInfo: null
    };
    
    // Analyze relationships between symptoms
    const relationAnalysis = analyzeSymptomRelations(matchedTerms.terms);
    
    let enhancedPrompt = `
      You are a medical AI assistant trained to assess symptom severity.
      
      Patient-reported symptoms: "${symptoms}"
    `;
    
    // If we have standardized terms, include them
    if (matchedTerms.terms.length > 0) {
      enhancedPrompt += `\n\nStandardized medical terminology detected:
      - Medical Terms: ${matchedTerms.terms.join(', ')}
      ${matchedTerms.bodyParts.length > 0 ? `- Body parts: ${matchedTerms.bodyParts.join(', ')}` : ''}
      ${matchedTerms.severity ? `- Severity descriptor: ${matchedTerms.severity}` : ''}
      `;
      
      if (matchedTerms.standardizedDescription) {
        enhancedPrompt += `\nStandardized description: ${matchedTerms.standardizedDescription}`;
      }
    }
    
    if (potentialSymptoms.length > 0) {
      enhancedPrompt += `\n\nPotential additional symptoms detected: ${potentialSymptoms.join(', ')}`;
    }
    
    // Add symptom relation analysis
    if (relationAnalysis.detectedClusters.length > 0) {
      enhancedPrompt += `\n\nSymptom clusters detected:`;
      for (const cluster of relationAnalysis.detectedClusters) {
        enhancedPrompt += `\n- ${cluster.name} (${cluster.bodySystem}, ${cluster.severity} severity)`;
      }
    }
    
    if (relationAnalysis.recommendedSpecialties.length > 0) {
      enhancedPrompt += `\n\nRelevant medical specialties: ${relationAnalysis.recommendedSpecialties.join(', ')}`;
    }
    
    if (relationAnalysis.contradictions.length > 0) {
      enhancedPrompt += `\n\nPotential contradictions detected:`;
      for (const contradiction of relationAnalysis.contradictions) {
        enhancedPrompt += `\n- ${contradiction.explanation}`;
      }
    }
    
    enhancedPrompt += `\n
      Based on the symptoms provided, assess the severity level (minor, moderate, or urgent)
      and provide a brief analysis with recommendations.
      
      Your response should be structured as a valid JSON object with the following format:
      {
        "severity": "minor/moderate/urgent",
        "confidence": 0.XX,  // Number between 0 and 1
        "analysis": "Brief explanation of the assessment (not diagnosis)",
        "recommendation": "Appropriate next steps for the patient",
        "timeframe": "Suggested timeframe for seeking medical attention (e.g., 'within 24 hours', 'within a week', etc.)",
        "specialistType": "Type of specialist that might be appropriate (if relevant)"
      }
      
      Severity Guidelines:
      - Minor: Common mild conditions with low risk, can be managed at home (e.g., common cold, mild headache)
      - Moderate: Conditions requiring medical attention but not emergencies (e.g., persistent fever, ear infection)
      - Urgent: Conditions requiring immediate medical attention (e.g., chest pain, severe breathing difficulty, stroke symptoms)
      
      DO NOT make definitive diagnoses. DO focus on severity assessment.
      
      Respond ONLY with the JSON object and no additional text.
    `;

    logger.debug('Sending enhanced symptom assessment prompt');
    
    const completion = await openai.chat.completions.create({
      model: MODEL_NAME,
      messages: [{ role: 'user', content: enhancedPrompt }],
      temperature: 0.1, // Keep temperature low for reliable assessments
      top_p: 0.7,
      max_tokens: 800,
    });

    const responseText = completion.choices[0]?.message?.content || '';
    
    // Extract JSON from response
    let jsonMatch = responseText.match(/\{[\s\S]*\}/);
    let jsonData: any = null;
    
    if (jsonMatch) {
      try {
        jsonData = JSON.parse(jsonMatch[0]);
      } catch (e) {
        logger.error('Error parsing JSON from LLM:', e);
        // Attempt to clean and retry
        try {
          const cleanedText = responseText.replace(/^[^{]*/, '').replace(/[^}]*$/, '');
          jsonData = JSON.parse(cleanedText);
        } catch (fallbackError) {
          logger.error('Fallback JSON parsing also failed:', fallbackError);
        }
      }
    }

    if (!jsonData) {
      // Create fallback response if parsing failed
      jsonData = {
        severity: relationAnalysis.severity || "moderate", // Use relation analysis severity if available
        confidence: relationAnalysis.confidence || 0.5,
        analysis: "Unable to parse AI response for symptom analysis.",
        recommendation: "Please consult with a healthcare provider as a precaution.",
        timeframe: "within a few days",
        specialistType: relationAnalysis.recommendedSpecialties[0] || null
      };
    }

    // Add medical terminology information to enhance the response
    const result = {
      success: true,
      data: {
        ...jsonData,
        medicalTerminology: {
          standardizedTerms: matchedTerms.terms,
          bodyParts: matchedTerms.bodyParts,
          severity: matchedTerms.severity,
          standardizedDescription: matchedTerms.standardizedDescription,
          potentialSymptoms
        },
        symptomRelations: {
          detectedClusters: relationAnalysis.detectedClusters.map(c => c.name),
          bodySystems: relationAnalysis.bodySystems,
          contradictions: relationAnalysis.contradictions.map(c => c.explanation),
          recommendedSpecialties: relationAnalysis.recommendedSpecialties,
          confidence: relationAnalysis.confidence
        }
      }
    };

    return result;
  } catch (error) {
    logger.error('Error assessing symptoms:', error);
    return {
      success: false,
      error: 'Failed to assess symptoms',
      message: error instanceof Error ? error.message : String(error)
    };
  }
}

/**
 * Generate a completion based on a prompt
 * This is a simpler interface for one-off completions
 */
export async function generateCompletion(
  prompt: string,
  options: { 
    temperature?: number;
    max_tokens?: number;
    model?: string;
  } = {}
) {
  try {
    logger.info('Generating completion with prompt:', {
      promptLength: prompt.length,
      temperature: options.temperature || 0.7,
      max_tokens: options.max_tokens || 500
    });
    
    const response = await openai.chat.completions.create({
      model: options.model || MODEL_NAME,
      messages: [
        { role: 'system', content: 'You are a helpful medical assistant.' },
        { role: 'user', content: prompt }
      ],
      temperature: options.temperature || 0.7,
      max_tokens: options.max_tokens || 500
    });
    
    if (response.choices && response.choices.length > 0) {
      const text = response.choices[0].message?.content || '';
      return { 
        success: true, 
        text 
      };
    } else {
      throw new Error('No completions returned from the API');
    }
  } catch (error: any) {
    logger.error('Error generating completion:', error);
    return {
      success: false,
      error: error.message || 'An unexpected error occurred'
    };
  }
}

/**
 * Extract structured symptom data from conversation
 */
export async function extractStructuredSymptomData(conversationHistory: any[]) {
  try {
    logger.info('Extracting structured symptom data from conversation with enhanced model');
    
    // Format conversation for analysis - handle different message formats
    const formattedConversation = conversationHistory.map(msg => {
      // Determine the role (user or AI)
      let role = 'AI';
      if (msg.sender === 'user' || msg.role === 'user') {
        role = 'Patient';
      }
      
      // Get the content from various possible field names
      const content = msg.content || msg.messageText || msg.text || '';
      
      return `${role}: ${content}`;
    }).join('\n\n');
    
    const prompt = `
      Extract structured medical information from the following conversation between a patient and healthcare assistant.
      
      CONVERSATION:
      ${formattedConversation}
      
      INSTRUCTIONS:
      - Extract only information explicitly mentioned in the conversation
      - Don't make assumptions or infer information not stated
      - Provide confidence levels for your extractions
      - Only include fields if there's relevant information

      REQUESTED FORMAT:
      Provide your response as a valid JSON object with the following structure:
      {
        "chiefComplaint": "Primary concern or main symptom",
        "severity": "minor|moderate|urgent",
        "symptoms": [
          {
            "name": "Name of symptom",
            "duration": "Duration (if mentioned)",
            "severity": "Symptom-specific severity",
            "description": "Description including context"
          }
        ],
        "medicalHistory": ["Relevant past conditions"],
        "medications": ["Current or mentioned medications"],
        "vitalConcerns": ["Any urgent medical concerns"],
        "assessmentSummary": "Brief summary of the assessment",
        "recommendedActions": ["Suggested next steps"]
      }
      
      SEVERITY GUIDELINES:
      - minor: Common symptoms with minimal impact on daily activities
      - moderate: Concerning symptoms affecting daily life, should see a doctor soon
      - urgent: Severe symptoms requiring immediate medical attention

      RETURN ONLY THE JSON OBJECT WITH NO ADDITIONAL TEXT OR EXPLANATION.
    `;
    
    const result = await generateCompletion(prompt, {
      temperature: 0.1,
      max_tokens: 2000
    });
    
    if (!result.success) {
      logger.error('Failed to extract structured data:', result.error);
      return { success: false, error: result.error };
    }
    
    // Try to parse the JSON from the response
    try {
      // Handle both regular JSON and markdown code blocks
      let jsonText = result.text || '';
      
      // If the response is wrapped in markdown code blocks, extract just the JSON
      const jsonMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (jsonMatch && jsonMatch[1]) {
        jsonText = jsonMatch[1];
      }
      
      const structuredData = JSON.parse(jsonText);
      
      // Validate the structure against StructuredSymptomSummary schema
      // Create default values for missing fields to ensure consistency
      const validatedData = {
        chiefComplaint: structuredData.chiefComplaint || "Unspecified complaint",
        severity: validateSeverity(structuredData.severity),
        symptoms: validateSymptoms(structuredData.symptoms || []),
        medicalHistory: structuredData.medicalHistory || [],
        medications: structuredData.medications || [],
        vitalConcerns: structuredData.vitalConcerns || [],
        assessmentSummary: structuredData.assessmentSummary || "No assessment available",
        recommendedActions: structuredData.recommendedActions || []
      };
      
      logger.info('Successfully extracted structured symptom data');
      return { success: true, data: validatedData };
    } catch (error) {
      logger.error('Failed to parse structured data response:', error);
      return { 
        success: false, 
        error: 'Failed to parse structured data',
        rawResponse: result.text || '' 
      };
    }
  } catch (error: any) {
    logger.error('Error extracting structured data:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Validate severity to ensure it's one of the allowed values
 */
function validateSeverity(severity: any): 'minor' | 'moderate' | 'urgent' {
  if (severity === 'minor' || severity === 'moderate' || severity === 'urgent') {
    return severity;
  }
  
  // Map similar terms to standard values
  const severityText = String(severity || '').toLowerCase();
  if (severityText.includes('severe') || severityText.includes('urgent') || 
      severityText.includes('emergency') || severityText.includes('immediate')) {
    return 'urgent';
  } else if (severityText.includes('moderate') || severityText.includes('concerning')) {
    return 'moderate';
  }
  
  // Default to moderate as a safe middle value
  return 'moderate';
}

/**
 * Validate symptoms array to ensure each symptom has required fields
 */
function validateSymptoms(symptoms: any[]): Array<{name: string; duration: string; severity: string; description: string}> {
  return symptoms.map(symptom => ({
    name: symptom.name || "Unspecified symptom",
    duration: symptom.duration || "Duration not specified",
    severity: symptom.severity || "Moderate",
    description: symptom.description || symptom.name || "No description provided"
  }));
}

/**
 * Generate a doctor-friendly summary from conversation
 */
export async function generateDoctorSummary(conversationHistory: any[]) {
  try {
    logger.info('Generating doctor summary from conversation');
    
    // Format conversation for analysis
    const formattedConversation = conversationHistory.map(msg => 
      `${msg.sender === 'user' ? 'Patient' : 'Doctor/AI'}: ${msg.content || msg.messageText || ''}`
    ).join('\n\n');
    
    const prompt = `
      Create a concise medical summary for a doctor based on the following patient conversation.
      
      CONVERSATION:
      ${formattedConversation}
      
      INSTRUCTIONS:
      - Summarize the key medical information
      - Format in a professional medical style
      - Organize by chief complaint, symptoms (with duration and severity), relevant history, and current medications
      - Be factual and precise
      - Only include information explicitly mentioned in the conversation
      - Focus on clinical relevance
      - Keep the summary under 400 words
    `;
    
    const result = await generateCompletion(prompt, {
      temperature: 0.3,
      max_tokens: 800
    });
    
    if (!result.success) {
      logger.error('Failed to generate doctor summary:', result.error);
      return { success: false, error: result.error };
    }
    
    return { success: true, summary: result.text };
  } catch (error: any) {
    logger.error('Error generating doctor summary:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Guide symptom collection based on initial symptoms
 */
export async function guidedSymptomCollection(initialSymptoms: string, conversationHistory: any[] = []) {
  try {
    logger.info('Guiding symptom collection based on initial symptoms');
    
    // Format existing conversation if available
    const formattedConversation = conversationHistory.length > 0 
      ? conversationHistory.map(msg => 
          `${msg.sender === 'user' || msg.role === 'user' ? 'Patient' : 'Doctor/AI'}: ${msg.content || msg.messageText || msg.text || ''}`
        ).join('\n\n')
      : '';
    
    // Check if this is an analysis request or a follow-up question
    const isAnalysisRequest = initialSymptoms.toLowerCase().includes('analyze') || 
                              initialSymptoms.toLowerCase().includes('summary') ||
                              initialSymptoms.toLowerCase().includes('assessment');
    
    let prompt;
    
    if (isAnalysisRequest && conversationHistory.length > 0) {
      // This is a request to analyze the conversation and provide structured data for the web app
      prompt = `
        You are analyzing a patient-doctor conversation to create a comprehensive medical assessment.
        
        CONVERSATION:
        ${formattedConversation}
        
        INSTRUCTIONS:
        Create a thorough medical assessment based on the conversation above, including:
        
        1. Chief complaint(s)
        2. Complete symptom details (name, duration, severity, location, aggravating/relieving factors)
        3. Relevant medical history mentioned
        4. Current medications mentioned
        5. Risk factors identified
        6. Potential diagnoses to consider (list most likely first)
        7. Red flags or urgent concerns
        8. Recommended next steps (tests, referrals, treatment)
        9. Overall severity assessment (mild, moderate, severe, urgent)
        
        FORMAT YOUR RESPONSE AS A PHYSICIAN WOULD WRITE A CLINICAL ASSESSMENT.
        This will be shown to healthcare providers in the web app interface.
        Be thorough but concise. Use medical terminology appropriately.
      `;
    } else {
      // This is a request for follow-up questions to gather more information
      prompt = `
        You are an AI medical assistant conducting a thorough patient intake. Your goal is to ask focused, relevant follow-up questions to gather comprehensive clinical information.
        
        ${formattedConversation ? `CONVERSATION HISTORY:\n${formattedConversation}\n\n` : ''}
        PATIENT'S INITIAL DESCRIPTION:
        ${initialSymptoms}
        
        INSTRUCTIONS:
        Ask 3-5 focused follow-up questions to gather essential clinical information. Your questions should:
        
        - Focus on key clinical details: onset, duration, severity, progression, and context
        - Ask about quality, location, radiation of symptoms (especially for pain)
        - Inquire about aggravating and relieving factors
        - Ask about associated symptoms relevant to the chief complaint
        - Consider relevant past medical history, medications, or allergies
        - Ask about impact on daily activities and quality of life
        - Consider age-appropriate risk factors and red flags
        - Avoid medical jargon and use conversational language
        - Ask one question at a time, prioritizing the most urgent information gaps
        - NEVER ask for information already provided in the conversation
        
        IMPORTANT: If there are ANY potential emergency symptoms (severe chest pain, trouble breathing, sudden severe headache, stroke symptoms, etc.), ask about those FIRST.
        
        RESPONSE FORMAT:
        Return a JSON object with:
        1. "message": A single conversational follow-up question that feels natural (not an interrogation)
        2. "additionalQuestions": Array of 2-4 more follow-up questions to ask next
        3. "clinicalReasoning": Brief explanation of your question strategy for doctors to review
        4. "redFlags": Any concerning symptoms that require urgent attention
        5. "preliminaryAssessment": Your current assessment based on information so far
      `;
    }
    
    const result = await generateCompletion(prompt, {
      temperature: 0.4,
      max_tokens: 1200,
      model: "gpt-4o" // Ensure we use the latest model for best medical reasoning
    });
    
    if (!result.success) {
      logger.error('Failed to guide symptom collection:', result.error);
      return { success: false, error: result.error };
    }
    
    // Handle analysis requests differently from follow-up questions
    if (isAnalysisRequest) {
      // For analysis, just return the structured text assessment
      return { 
        success: true, 
        message: result.text || '',
        data: {
          assessment: result.text || '',
          isFullAssessment: true
        }
      };
    }
    
    // For follow-up questions, try to parse the JSON
    try {
      // Handle both regular JSON and markdown code blocks
      let jsonText = result.text || '';
      
      // If the response is wrapped in markdown code blocks, extract just the JSON
      const jsonMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (jsonMatch && jsonMatch[1]) {
        jsonText = jsonMatch[1];
      }
      
      const data = JSON.parse(jsonText);
      return { success: true, data };
    } catch (error) {
      // If JSON parsing fails, return the text as a message
      logger.error('Failed to parse guided symptom response as JSON:', error);
      
      // Extract follow-up questions by looking for question marks
      const questionLines = (result.text || '')
        .split('\n')
        .filter(line => line.trim().endsWith('?'))
        .map(line => line.trim());
      
      return { 
        success: true, 
        message: questionLines[0] || result.text || 'Could you tell me more about your symptoms?',
        data: {
          message: questionLines[0] || result.text || 'Could you tell me more about your symptoms?',
          additionalQuestions: questionLines.slice(1),
          preliminaryAssessment: "Insufficient information for assessment"
        }
      };
    }
  } catch (error: any) {
    logger.error('Error guiding symptom collection:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Determine the appropriate conversation stage based on conversation history
 * @param conversationHistory Array of conversation messages
 * @returns The determined conversation stage and confidence
 */
export async function determineConversationStage(conversationHistory: any[]) {
  try {
    logger.info('Determining appropriate conversation stage');
    
    // Format the conversation history
    const formattedConversation = conversationHistory
      .map(msg => 
        `${msg.role === 'user' ? 'Patient' : 'AI'}: ${msg.content || ''}`
      ).join('\n\n');
    
    // Define the prompt for stage determination
    const prompt = `
      You are analyzing a medical conversation between a patient and an AI assistant to determine the appropriate conversation stage.
      
      CONVERSATION HISTORY:
      ${formattedConversation}
      
      STAGES:
      - initial: Opening stage, gathering basic information about the patient's main concern
      - followup: Detailed symptom exploration, asking specific questions about duration, severity, etc.
      - assessment: Determining severity and potential next steps based on gathered information
      - recommendation: Providing advice and recommendations based on the assessment
      
      INSTRUCTIONS:
      1. Analyze the conversation and determine the most appropriate current stage
      2. Consider:
         - What information has already been gathered
         - What types of questions the AI has asked
         - How much detail the patient has provided
         - Whether a severity assessment has been made
         - Whether recommendations have been provided
      3. Provide a confidence score (0.0-1.0) for your determination
      4. Briefly explain your reasoning
      
      FORMAT:
      Return a JSON object with:
      {
        "stage": "initial|followup|assessment|recommendation",
        "confidence": 0.0-1.0 (float),
        "explanation": "Brief explanation of your determination"
      }
    `;
    
    // Get response from LLM
    const result = await generateCompletion(prompt, {
      temperature: 0.3,
      max_tokens: 500,
      model: "gpt-4o"
    });
    
    if (!result.success) {
      logger.error('Failed to determine conversation stage:', result.error);
      return { 
        success: false, 
        error: result.error,
        stage: "followup",  // Default to followup if we encounter an error
        confidence: 0.5
      };
    }
    
    // Parse the JSON response
    try {
      // Handle both raw JSON and markdown-formatted code blocks
      let jsonText = result.text || '';
      
      // If the response is wrapped in markdown code blocks, extract just the JSON
      const jsonMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (jsonMatch && jsonMatch[1]) {
        jsonText = jsonMatch[1];
      }
      
      const data = JSON.parse(jsonText);
      
      return {
        success: true,
        stage: data.stage || "followup",
        confidence: data.confidence || 0.7,
        explanation: data.explanation || ""
      };
    } catch (error) {
      logger.error('Failed to parse conversation stage determination:', error);
      
      // Fallback stage determination based on conversation length
      return {
        success: true,
        stage: conversationHistory.length <= 2 ? 'initial' : 
               conversationHistory.length <= 6 ? 'followup' : 
               conversationHistory.length <= 10 ? 'assessment' : 'recommendation',
        confidence: 0.6,
        explanation: 'Fallback determination based on conversation length'
      };
    }
  } catch (error) {
    logger.error('Error determining conversation stage:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error',
      stage: "followup", 
      confidence: 0.5
    };
  }
}

/**
 * Check if there's enough information to proceed with symptom analysis
 * @param conversationHistory Array of conversation messages
 * @returns Assessment of information completeness
 */
export async function checkInfoCompleteness(conversationHistory: any[]) {
  try {
    logger.info('Checking information completeness for symptom analysis');
    
    // Format the conversation history
    const formattedConversation = conversationHistory
      .map(msg => 
        `${msg.role === 'user' ? 'Patient' : 'AI'}: ${msg.content || ''}`
      ).join('\n\n');
    
    // Define the prompt for information completeness check
    const prompt = `
      You are analyzing a medical conversation to determine if enough information has been gathered for a proper symptom analysis.
      
      CONVERSATION HISTORY:
      ${formattedConversation}
      
      INSTRUCTIONS:
      1. Analyze what information has been gathered about the patient's symptoms
      2. Determine if you have enough information about:
         - Main symptoms (what they are experiencing)
         - Duration (how long they've had symptoms)
         - Severity (how bad the symptoms are)
         - Triggers (what makes symptoms better or worse)
         - Associated symptoms (other symptoms that occur alongside the main ones)
      3. List any key aspects of information that are still missing
      
      FORMAT:
      Return a JSON object with:
      {
        "hasEnoughInfo": true/false (boolean),
        "missingAspects": ["list", "of", "missing", "information", "aspects"],
        "explanation": "Brief explanation of your assessment"
      }
    `;
    
    // Get response from LLM
    const result = await generateCompletion(prompt, {
      temperature: 0.3,
      max_tokens: 500,
      model: "gpt-4o"
    });
    
    if (!result.success) {
      logger.error('Failed to check information completeness:', result.error);
      return { 
        success: false, 
        error: result.error,
        hasEnoughInfo: false
      };
    }
    
    // Parse the JSON response
    try {
      // Handle both raw JSON and markdown-formatted code blocks
      let jsonText = result.text || '';
      
      // If the response is wrapped in markdown code blocks, extract just the JSON
      const jsonMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (jsonMatch && jsonMatch[1]) {
        jsonText = jsonMatch[1];
      }
      
      const data = JSON.parse(jsonText);
      
      return {
        success: true,
        hasEnoughInfo: data.hasEnoughInfo || false,
        missingAspects: data.missingAspects || [],
        explanation: data.explanation || ""
      };
    } catch (error) {
      logger.error('Failed to parse information completeness check:', error);
      
      // Fallback completeness check based on conversation length
      return {
        success: true,
        hasEnoughInfo: conversationHistory.length >= 6,
        missingAspects: ['Information could not be determined automatically'],
        explanation: 'Fallback determination based on conversation length'
      };
    }
  } catch (error) {
    logger.error('Error checking information completeness:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error',
      hasEnoughInfo: false
    };
  }
}

// Export the default object with all methods
export default {
  processMessage,
  processGeneralRequest,
  processMedicalRequest,
  handleAppointmentScheduling,
  classifyIntent,
  classifyIntentWithKeywords,
  assessSymptoms,
  generateCompletion,
  extractStructuredSymptomData,
  generateDoctorSummary,
  guidedSymptomCollection,
  determineConversationStage,
  checkInfoCompleteness
}; 