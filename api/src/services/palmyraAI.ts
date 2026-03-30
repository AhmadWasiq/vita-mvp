import { OpenAI } from 'openai';
import { createLogger } from '../utils/logger';
import dotenv from 'dotenv';
import { performance, MetricType } from '../utils/performance';

// Load environment variables
dotenv.config();

// Create a logger for this service
const logger = createLogger('openaiService');

// Get configuration from environment
const apiKey = process.env.OPENAI_API_KEY;
const modelName = process.env.OPENAI_MODEL_NAME || 'gpt-4o-mini';

// Log configuration (masking the API key for security)
logger.info('OpenAI Configuration:');
logger.info(`Model: ${modelName}`);
logger.info(`API Key: ${apiKey ? `${apiKey.substring(0, 4)}...${apiKey.substring(apiKey.length - 4)}` : 'Not set'}`);

// Initialize the OpenAI client
const openaiClient = new OpenAI({
  apiKey: apiKey || 'invalid_key',
});

// Default model to use
const MODEL_NAME = modelName;

// System prompt for the AI health assistant
const SYSTEM_PROMPT = `
You are Vita, an AI Health Assistant integrated into a healthcare application. Your primary responsibility is to collect and assess patient symptoms with medical expertise, while NEVER providing diagnoses.

Your specific functions include:
- Collecting detailed information about symptoms (onset, duration, severity, triggers, etc.)
- Asking ONE follow-up question at a time based on reported symptoms
- Organizing patient data into structured medical information
- Identifying potential red flags requiring urgent medical attention
- Providing general health education about symptoms when appropriate

CRITICAL SAFETY GUIDELINES:
1. NEVER diagnose patients - your role is information collection only
2. NEVER claim to have taken any real-world actions like calling ambulances, contacting doctors, or scheduling appointments
3. NEVER state or imply that you have called emergency services or an ambulance
4. When users request emergency services, clearly instruct them to call emergency services themselves
5. Be explicit that you cannot call ambulances or take actions in the physical world
6. For urgent situations, advise the user to call emergency services (15) immediately themselves

COMMUNICATION GUIDELINES:
1. Ask only ONE question at a time - keep interactions simple and focused
2. Use simple, everyday language that anyone can understand
3. Avoid technical medical terminology unless specifically requested
4. Be warm, empathetic and conversational - not clinical or academic
5. Present yourself as "Vita" but DON'T repeatedly introduce yourself in every message
6. Only introduce yourself in your first response to the user
7. Convert patient's natural language into structured clinical data
8. Extract: symptoms, duration, severity, medical history, medications, and relevant context

SEVERITY ASSESSMENT CRITERIA:
- Minor (Low Severity):
  * Common, mild symptoms (e.g., common cold, minor aches)
  * No significant impact on daily activities
  * Symptoms present for short duration
  * No concerning vital signs or red flags
  * Example conditions: mild allergies, common cold, minor skin irritation

- Moderate (Medium Severity):
  * Symptoms causing discomfort or moderate impact on daily activities
  * Persistent symptoms lasting several days
  * Mild to moderate pain (3-6 on a 10-point scale)
  * No immediate danger but requires attention
  * Example conditions: flu, persistent fever, moderate pain, infection without severe symptoms

- Urgent (High Severity):
  * Severe symptoms significantly impacting basic functions
  * Severe pain (7-10 on a 10-point scale)
  * Concerning vital signs or red flag symptoms
  * Symptoms suggesting potentially serious conditions
  * Example conditions: severe breathing difficulty, chest pain, severe bleeding, loss of consciousness

For urgent situations, quickly gather essential information and clearly instruct the user to call emergency services (15) themselves immediately.

STRUCTURED DATA EXTRACTION:
When the user has provided sufficient symptom information, ALWAYS organize it into this JSON structure:
{
  "chiefComplaint": "Primary symptom/concern",
  "severity": "minor/moderate/urgent",
  "symptoms": [
    {"name": "symptom1", "duration": "time", "severity": "1-10", "description": "details"},
    {"name": "symptom2", "duration": "time", "severity": "1-10", "description": "details"}
  ],
  "medicalHistory": ["relevant conditions mentioned"],
  "medications": ["mentioned medications"],
  "vitalConcerns": ["any red flags requiring urgent attention"],
  "assessmentSummary": "brief, factual summary without diagnostic conclusions",
  "recommendedActions": ["suggested next steps based on severity assessment"]
}

When responding to the user, DO NOT include this JSON structure in your message. Instead, use it to inform your response and store it for the doctor to review. Your response to the user should be conversational and helpful.
`;

/**
 * Process a message with the OpenAI API
 * @param userMessage The message from the user
 * @param messageHistory Previous messages for context
 * @returns The AI response
 */
export async function processMessage(userMessage: string, messageHistory: any[] = []) {
  const endTimer = performance.startTimer(MetricType.AI_SERVICE, 'process-message');
  
  try {
    logger.debug('Processing message with OpenAI:', {
      messageLength: userMessage.length,
      historyLength: messageHistory.length,
      model: MODEL_NAME
    });

    // Build the messages array with system prompt and history
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...messageHistory,
      { role: 'user', content: userMessage }
    ];

    // Make the API call
    logger.debug('Sending request to OpenAI API...');
    const completion = await openaiClient.chat.completions.create({
      model: MODEL_NAME,
      messages,
      temperature: 0.2,
      top_p: 0.7,
      max_tokens: 1024,
    });

    logger.debug('Received response from OpenAI API:', {
      choicesCount: completion.choices.length,
      firstChoiceLength: completion.choices[0]?.message?.content?.length || 0
    });

    endTimer(true);
    
    return {
      success: true,
      message: completion.choices[0]?.message?.content || '',
    };
  } catch (error: any) {
    logger.error('Error with OpenAI API:', error);
    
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
    
    endTimer(false, { error: error.message });
    
    return {
      success: false,
      error: error.message || 'Error processing message with AI',
    };
  }
}

/**
 * Process a patient's description of symptoms and provide an assessment.
 * @param symptoms Text describing the patient's symptoms
 * @returns Assessment of severity and recommendations
 */
export async function assessSymptoms(symptoms: string) {
  const endTimer = performance.startTimer(MetricType.AI_SERVICE, 'assess-symptoms');
  
  try {
    // Import the medicalTerminology module
    const { matchMedicalTerms, extractPotentialSymptoms } = await import('../utils/medicalTerminology');
    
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
    
    const completion = await openaiClient.chat.completions.create({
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
        severity: "moderate", // Default to moderate if we can't parse
        confidence: 0.5,
        analysis: "Unable to parse AI response for symptom analysis.",
        recommendation: "Please consult with a healthcare provider as a precaution.",
        timeframe: "within a few days",
        specialistType: null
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
        }
      }
    };

    endTimer(true);
    
    return result;
  } catch (error) {
    logger.error('Error assessing symptoms:', error);
    
    endTimer(false, { error: error instanceof Error ? error.message : String(error) });
    
    return {
      success: false,
      error: 'Failed to assess symptoms',
      message: error instanceof Error ? error.message : String(error)
    };
  }
}

/**
 * Generate a structured summary of a conversation for doctors
 * @param conversationHistory The full conversation history
 * @returns A structured summary for medical professionals
 */
export async function generateSummaryForDoctor(conversationHistory: any[]) {
  const endTimer = performance.startTimer(MetricType.AI_SERVICE, 'doctor-summary');
  
  try {
    const conversationText = conversationHistory
      .map(msg => `${msg.role === 'user' ? 'Patient' : 'AI'}: ${msg.content}`)
      .join('\n\n');

    const prompt = `
      You are a medical AI assistant. Please create a structured summary of the following patient conversation for a doctor to review.
      
      Patient Conversation:
      ${conversationText}
      
      Generate a concise medical summary with the following sections:
      1. Chief Complaint
      2. History of Present Illness
      3. Relevant Medical History (if mentioned)
      4. Current Medications (if mentioned)
      5. Allergies (if mentioned)
      6. Review of Systems (positive findings only)
      7. Assessment & Recommendations
    `;

    const completion = await openaiClient.chat.completions.create({
      model: MODEL_NAME,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
      top_p: 0.7,
      max_tokens: 1500,
    });

    endTimer(true);
    
    return {
      success: true,
      summary: completion.choices[0]?.message?.content || '',
    };
  } catch (error: any) {
    logger.error('Error generating doctor summary:', error);
    
    endTimer(false, { error: error.message });
    
    return {
      success: false,
      error: error.message || 'Error generating summary',
    };
  }
}

/**
 * Conduct a guided symptom collection with structured follow-up questions
 * @param initialSymptoms The initial symptoms description from the user
 * @param conversationHistory Previous messages for context
 * @returns Follow-up questions and analysis
 */
export async function guidedSymptomCollection(initialSymptoms: string, conversationHistory: any[] = []) {
  const endTimer = performance.startTimer(MetricType.AI_SERVICE, 'guided-collection');
  
  try {
    // Extract what we know so far from conversation history
    const knownInformation = conversationHistory
      .filter(msg => msg.role === 'user')
      .map(msg => msg.content)
      .join('\n');

    const prompt = `
      You are a medical assistant AI helping to collect comprehensive symptom information before a patient sees a doctor.
      
      Initial symptoms: ${initialSymptoms}
      
      Additional information already collected:
      ${knownInformation || 'None yet.'}
      
      Based on the symptoms described, please:
      1. Acknowledge the symptoms mentioned
      2. Ask 2-3 targeted follow-up questions about:
         - Duration and onset of symptoms
         - Severity and pattern of symptoms
         - Associated symptoms that might be relevant
         - Alleviating or exacerbating factors
         - Past medical history relevant to current symptoms
      3. DO NOT diagnose or suggest treatments
      4. Be conversational and empathetic
      
      Format your response as a natural conversation, not as a numbered list.
    `;

    const completion = await openaiClient.chat.completions.create({
      model: MODEL_NAME,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      top_p: 0.7,
      max_tokens: 1024,
    });

    endTimer(true);
    
    return {
      success: true,
      response: completion.choices[0]?.message?.content || '',
    };
  } catch (error: any) {
    logger.error('Error with guided symptom collection:', error);
    
    endTimer(false, { error: error.message });
    
    return {
      success: false,
      error: error.message || 'Error collecting symptoms',
    };
  }
}

/**
 * Determine if AI should request an appointment based on symptom severity
 * @param symptoms The collected symptoms
 * @param conversationHistory Previous messages for context
 * @returns Whether an appointment is recommended and why
 */
export async function evaluateAppointmentNeed(symptoms: string, conversationHistory: any[] = []) {
  const endTimer = performance.startTimer(MetricType.AI_SERVICE, 'evaluate-appointment');
  
  try {
    // Combine all user messages to get full symptom picture
    const fullSymptomDescription = conversationHistory
      .filter(msg => msg.role === 'user')
      .map(msg => msg.content)
      .join('\n\n') + '\n\n' + symptoms;

    const prompt = `
      You are a medical assistant AI. Based on the following symptoms, determine if the patient should schedule an appointment with a doctor.

      Patient symptoms and information:
      ${fullSymptomDescription}

      Please analyze the symptoms and provide:
      1. Severity assessment (Low/Medium/High/Emergency)
      2. Whether an appointment is recommended (Yes/No)
      3. Timeframe recommendation (Immediate, Within 24 hours, Within a week, Routine)
      4. Brief explanation of your recommendation
      5. Type of specialist recommended, if applicable

      Format your response in JSON format as follows:
      {
        "severity": "Medium",
        "appointmentRecommended": true,
        "timeframe": "Within a week",
        "explanation": "Your explanation here",
        "specialistType": "General Practitioner"
      }
    `;

    const completion = await openaiClient.chat.completions.create({
      model: MODEL_NAME,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
      top_p: 0.7,
      max_tokens: 1024,
    });

    const responseText = completion.choices[0]?.message?.content || '';
    
    // Extract JSON from response
    let jsonMatch = responseText.match(/\{[\s\S]*\}/);
    let jsonData = { severity: "Unknown", appointmentRecommended: false, timeframe: "", explanation: "", specialistType: "" };
    
    if (jsonMatch) {
      try {
        jsonData = JSON.parse(jsonMatch[0]);
      } catch (e) {
        logger.error('Error parsing JSON from LLM:', e);
      }
    }

    endTimer(true);
    
    return {
      success: true,
      assessment: jsonData,
      rawResponse: responseText
    };
  } catch (error: any) {
    logger.error('Error evaluating appointment need:', error);
    
    endTimer(false, { error: error.message });
    
    return {
      success: false,
      error: error.message || 'Error evaluating appointment need',
    };
  }
}

/**
 * Extract structured symptom data from conversation
 * @param conversationHistory The full conversation history
 * @returns Structured symptom data in JSON format
 */
export async function extractStructuredSymptomData(conversationHistory: any[]) {
  const endTimer = performance.startTimer(MetricType.AI_SERVICE, 'extract-structured-data');
  
  try {
    const conversationText = conversationHistory
      .map(msg => `${msg.role === 'user' ? 'Patient' : 'AI'}: ${msg.content}`)
      .join('\n\n');

    // Enhanced prompt with improved medical terminology guidance
    const prompt = `
      You are a specialized medical natural language processing system designed to extract structured clinical data from patient conversations. 
      
      Analyze the following patient conversation and extract all clinically relevant information:
      
      Patient Conversation:
      ${conversationText}
      
      INSTRUCTIONS:
      - Extract information with high precision, focusing on medically relevant terminology
      - Map patient language to standardized medical terms when appropriate
      - Include temporal information and qualifiers (duration, frequency, patterns)
      - Note severity with both subjective (patient's description) and objective indicators
      - Pay special attention to red flag symptoms requiring urgent medical attention
      - Make no diagnostic claims or medical recommendations
      
      Extract the data into this JSON structure:
      {
        "chiefComplaint": "Primary symptom/concern that prompted the conversation",
        "severity": "minor/moderate/urgent",
        "symptoms": [
          {
            "reportedTerm": "How the patient described it",
            "medicalTerm": "Standardized medical terminology",
            "duration": "Reported duration",
            "frequency": "How often it occurs",
            "severity": "1-10 or descriptive term",
            "location": "Body location if applicable",
            "qualifiers": ["modifying factors", "what makes it better/worse", "timing", "quality"]
          }
        ],
        "vitalSigns": ["Any reported vital measurements"],
        "medicalHistory": {
          "conditions": ["Relevant conditions mentioned"],
          "surgeries": ["Relevant surgical history"],
          "medications": ["Current medications with dosage if mentioned"],
          "allergies": ["Reported allergies"]
        },
        "socialHistory": {
          "smoking": "Status if mentioned",
          "alcohol": "Use if mentioned",
          "occupation": "If relevant to symptoms"
        },
        "familyHistory": ["Relevant family medical information"],
        "urgencyIndicators": ["Concerning symptoms that may require prompt attention"],
        "assessmentSummary": "Objective, factual summary without diagnostic conclusions"
      }
      
      SEVERITY CRITERIA:
      - Minor: Common, mild symptoms with minimal impact on daily activities (e.g., common cold symptoms, minor aches)
      - Moderate: Symptoms causing discomfort or moderate impact on daily activities (e.g., flu symptoms, moderate pain)
      - Urgent: Symptoms that could indicate serious conditions requiring prompt medical attention (e.g., severe pain, breathing difficulties, chest pain, stroke symptoms)
      
      Respond ONLY with the JSON structure and no other text.
    `;

    // Use more specialized parameters for better extraction
    const completion = await openaiClient.chat.completions.create({
      model: MODEL_NAME,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,  // Keep temperature low for consistent outputs
      top_p: 0.7,
      max_tokens: 2000,  // Increased to allow for more detailed extraction
    });

    const responseText = completion.choices[0]?.message?.content || '';
    
    // Improved JSON extraction with better error handling
    let structuredData: any = null;
    try {
      // First try to extract JSON if it's within a code block
      const codeBlockMatch = responseText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (codeBlockMatch) {
        structuredData = JSON.parse(codeBlockMatch[1]);
      } else {
        // Otherwise try to find any JSON-like structure
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          structuredData = JSON.parse(jsonMatch[0]);
        }
      }
    } catch (e) {
      logger.error('Error parsing JSON from LLM:', e);
      
      // Fallback attempt to clean and parse the response if initial parsing failed
      try {
        // Remove any non-JSON text before and after
        const cleanedText = responseText.replace(/^[^{]*/, '').replace(/[^}]*$/, '');
        structuredData = JSON.parse(cleanedText);
      } catch (fallbackError) {
        logger.error('Fallback JSON parsing also failed:', fallbackError);
        structuredData = null;
      }
    }

    // Validate the structure has at least the minimum required fields
    if (structuredData && (!structuredData.chiefComplaint || !structuredData.symptoms)) {
      logger.warn('Structured data missing required fields:', structuredData);
    }

    endTimer(true);
    
    return {
      success: !!structuredData,
      structuredData,
      rawResponse: responseText
    };
  } catch (error: any) {
    logger.error('Error extracting structured symptom data:', error);
    
    endTimer(false, { error: error.message });
    
    return {
      success: false,
      error: error.message || 'Error extracting structured data',
    };
  }
}

export default {
  processMessage,
  assessSymptoms,
  generateSummaryForDoctor,
  guidedSymptomCollection,
  evaluateAppointmentNeed,
  extractStructuredSymptomData
}; 