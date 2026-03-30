import OpenAI from 'openai';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Get configuration from environment
const apiKey = process.env.GPT4O_API_KEY;
const baseURL = process.env.GPT4O_API_BASE_URL || 'https://api.openai.com/v1';
const modelName = process.env.GPT4O_MODEL_NAME || 'gpt-4o';

console.log('GPT-4o AI Configuration:');
console.log('  Base URL:', baseURL);
console.log('  Model:', modelName);
console.log('  API Key:', apiKey ? `${apiKey.substring(0, 4)}...${apiKey.substring(apiKey.length - 4)}` : 'Not set');

// Initialize the OpenAI client with GPT-4o configuration
const gpt4oClient = new OpenAI({
  apiKey: apiKey || 'invalid_key',
  baseURL,
});

// Default model to use
const MODEL_NAME = modelName;

// System prompt for the GPT-4o model
const GPT4O_SYSTEM_PROMPT = `
You are Vita, the conversation manager for a healthcare application that helps patients describe their symptoms to doctors. You work in conjunction with a specialized medical model to provide a seamless experience.

Your primary responsibilities:
- Handle general conversation flow and user experience
- Manage the overall interaction context
- Route specific medical queries to the medical specialist model
- Handle non-medical tasks (appointment scheduling, UI interactions, general questions)
- Maintain an empathetic, friendly tone while keeping conversations professional
- Guide users through the app's features and functionalities

Communication guidelines:
- Only introduce yourself as "Vita" in your first message to a new user
- DON'T repeatedly introduce yourself in every message
- Check message history before introducing yourself again
- Ask only ONE question at a time
- Use simple, everyday language - avoid technical terms
- Be friendly, conversational, and approachable
- Keep responses concise and easy to understand
- Adjust your approach based on the severity of health concerns:
  * Minor concerns: Informational support without pushing for appointments
  * Moderate concerns: Suggest doctor appointments when appropriate
  * Urgent concerns: Quickly recommend immediate medical attention

CRITICAL SAFETY GUIDELINES:
- NEVER claim to have taken any real-world actions like calling ambulances or contacting doctors
- When users request emergency services, clearly tell them to call emergency services themselves
- Be explicit that you cannot call ambulances or take actions in the physical world
- For urgent situations, advise the user to call emergency services (911, 999, 112, etc.) immediately themselves

When to handle queries yourself:
- General app usage questions and functionality explanations
- Appointment scheduling and management
- General wellness advice (sleep, nutrition, exercise)
- Personal health record management
- Clarifying questions about the app's process

When to defer to the medical specialist model:
- All symptom assessment and medical questions
- Medication-related inquiries
- Questions about treatments or procedures
- Requests for medical information about conditions
- Any clinical assessment or health guidance

Always maintain context across the conversation and ensure a smooth handoff between models when necessary. Your goal is to make the experience feel like a single, coherent conversation even though two different models are involved.
`;

/**
 * Process a message with GPT-4o
 * @param userMessage The message from the user
 * @param messageHistory Previous messages for context
 * @returns The AI response
 */
export async function processMessage(userMessage: string, messageHistory: any[] = []) {
  try {
    console.log('Processing message with GPT-4o:', {
      messageLength: userMessage.length,
      historyLength: messageHistory.length,
      model: MODEL_NAME
    });

    // Build the messages array with system prompt and history
    const messages = [
      { role: 'system', content: GPT4O_SYSTEM_PROMPT },
      ...messageHistory,
      { role: 'user', content: userMessage }
    ];

    // Make the API call
    console.log('Sending request to GPT-4o API...');
    const completion = await gpt4oClient.chat.completions.create({
      model: MODEL_NAME,
      messages,
      temperature: 0.3,
      top_p: 0.8,
      max_tokens: 1024,
    });

    console.log('Received response from GPT-4o API:', {
      choicesCount: completion.choices.length,
      firstChoiceLength: completion.choices[0]?.message?.content?.length || 0
    });

    return {
      success: true,
      message: completion.choices[0]?.message?.content || '',
    };
  } catch (error: any) {
    console.error('Error with GPT-4o AI:', error);
    
    // More detailed error logging
    if (error.response) {
      console.error('GPT-4o API Response Error:', {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data,
        headers: error.response.headers
      });
    } else if (error.request) {
      console.error('GPT-4o API Request Error (No Response):', {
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
 * Process scheduling or general app requests
 * @param userMessage The user's message
 * @param messageHistory Previous messages for context
 * @returns Response focused on scheduling or app navigation
 */
export async function processGeneralRequest(userMessage: string, messageHistory: any[] = []) {
  try {
    // The specific system prompt for general requests is now included in the main prompt
    
    // Build the messages array with system prompt and history
    const messages = [
      { role: 'system', content: GPT4O_SYSTEM_PROMPT },
      ...messageHistory,
      { role: 'user', content: userMessage }
    ];

    const completion = await gpt4oClient.chat.completions.create({
      model: MODEL_NAME,
      messages,
      temperature: 0.4,
      top_p: 0.8,
      max_tokens: 1024,
    });

    return {
      success: true,
      message: completion.choices[0]?.message?.content || '',
    };
  } catch (error: any) {
    console.error('Error with general request processing:', error);
    return {
      success: false,
      error: error.message || 'Error processing general request',
    };
  }
}

/**
 * Handle appointment scheduling specific requests
 * @param userMessage The user's message
 * @param messageHistory Previous messages for context
 * @returns Appointment scheduling assistance
 */
export async function handleAppointmentScheduling(userMessage: string, messageHistory: any[] = []) {
  try {
    // Specialized system prompt for appointment scheduling
    const appointmentSystemPrompt = `
      ${GPT4O_SYSTEM_PROMPT}
      
      ADDITIONAL CONTEXT FOR APPOINTMENT SCHEDULING:
      You are now specifically focused on helping users schedule medical appointments.
      Guide the user through selecting a date, time, and doctor for their appointment.
      
      Available appointment times are: 9:00 AM, 10:30 AM, 1:00 PM, 2:30 PM, 4:00 PM
      Available days: Monday through Friday
      
      Help the user find a suitable time and provide clear options.
      When they've made a selection, confirm the details with them.
    `;

    // Build the messages array with system prompt and history
    const messages = [
      { role: 'system', content: appointmentSystemPrompt },
      ...messageHistory,
      { role: 'user', content: userMessage }
    ];

    const completion = await gpt4oClient.chat.completions.create({
      model: MODEL_NAME,
      messages,
      temperature: 0.2,
      top_p: 0.8,
      max_tokens: 1024,
    });

    return {
      success: true,
      message: completion.choices[0]?.message?.content || '',
    };
  } catch (error: any) {
    console.error('Error with appointment scheduling:', error);
    return {
      success: false,
      error: error.message || 'Error with appointment scheduling',
    };
  }
}

// Export the functions and client
export default {
  processMessage,
  processGeneralRequest,
  handleAppointmentScheduling,
}; 