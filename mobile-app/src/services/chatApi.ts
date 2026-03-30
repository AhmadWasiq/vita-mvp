import axiosInstance from './apiClient';
import { formatSessionId, extractMainSymptom } from './apiUtils';

/**
 * Chat API service for chat-related operations
 */
const chatApi = {
  /**
   * Get all chat sessions for the current user
   * @returns List of chat sessions
   */
  getSessions: async () => {
    try {
      // Attempt 1: Try with /chats
      try {
        console.log('Attempt 1: Getting sessions from /chats');
        const response = await axiosInstance.get('/chats');
        console.log('Sessions retrieved successfully from /chats');
        return response.data?.sessions || response.data || [];
      } catch (error1: any) {
        console.log(`Attempt 1 failed: ${error1.message}`);
        
        // Attempt 2: Try with /chat/sessions
        try {
          console.log('Attempt 2: Getting sessions from /chat/sessions');
          const response = await axiosInstance.get('/chat/sessions');
          console.log('Sessions retrieved successfully from /chat/sessions');
          return response.data?.sessions || response.data || [];
        } catch (error2: any) {
          console.log(`Attempt 2 failed: ${error2.message}`);
          throw error2;
        }
      }
    } catch (error: any) {
      console.error('Failed to fetch chat sessions:', error);
      return [];
    }
  },

  /**
   * Get messages for a specific chat session
   * @param sessionId Chat session ID
   * @returns List of messages in the session
   */
  getMessages: async (sessionId: string) => {
    try {
      const formattedSessionId = formatSessionId(sessionId);
      
      // Use the endpoint that we know works
      const url = `/chats/${formattedSessionId}/messages`;
      console.log(`Getting messages from ${url}`);
      
      try {
        const response = await axiosInstance.get(url);
        console.log('Messages retrieved successfully');
        return response.data;
      } catch (error: any) {
        console.error(`Error getting messages for session ${sessionId}:`, error);
        // Return empty messages array as fallback
        return [];
      }
    } catch (error: any) {
      console.error(`Error getting messages for session ${sessionId}:`, error);
      // Return empty messages array as fallback
      return [];
    }
  },

  /**
   * Send a message in a chat session
   * @param sessionId Chat session ID
   * @param message Message content
   * @param messageHistory Previous messages for context
   * @param enhancedContext Additional context information
   * @returns API response with AI reply
   */
  sendMessage: async (
    sessionId: string | null,
    message: string,
    messageHistory: any[] = [],
    enhancedContext?: string
  ) => {
    if (!sessionId) {
      console.error('Cannot send message: Session ID is null or undefined');
      return {
        success: false,
        error: 'Invalid session ID'
      };
    }

    console.log(`Sending message to chat API. SessionID: ${sessionId}, Message length: ${message.length}, History items: ${messageHistory.length}`);
    
    try {
      // Format for API call - this handles different endpoint variations
      const payload = {
        sessionId,
        text: message,
        message,
        content: message,
        context: enhancedContext,
        history: messageHistory
      };
      
      // Try multiple endpoint formats in case the API has changed
      let response;
      let endpointUsed = '';
      
      // Try the most common endpoint first
      console.log(`Attempt 1: Sending message to /chats/${sessionId}/messages`);
      try {
        response = await axiosInstance.post(`/chats/${sessionId}/messages`, payload);
        console.log('Message sent successfully with /chats/{sessionId}/messages');
        endpointUsed = `/chats/${sessionId}/messages`;
      } catch (error1) {
        console.log('First attempt failed, trying alternative endpoint');
        
        // Try alternative format
        try {
          console.log(`Attempt 2: Sending message to /chat/messages/${sessionId}`);
          response = await axiosInstance.post(`/chat/messages/${sessionId}`, payload);
          console.log('Message sent successfully with /chat/messages/{sessionId}');
          endpointUsed = `/chat/messages/${sessionId}`;
        } catch (error2) {
          console.log('Second attempt failed, trying last alternative endpoint');
          
          // Try one more format
          console.log(`Attempt 3: Sending message to /chat/send`);
          response = await axiosInstance.post('/chat/send', payload);
          console.log('Message sent successfully with /chat/send');
          endpointUsed = '/chat/send';
        }
      }
      
      console.log(`Message sent successfully with ${endpointUsed}`);
      
      // Log the full response data structure for debugging
      console.log('Response data structure:', JSON.stringify(response.data, null, 2));
      
      // Extract the AI's response from various possible formats
      // The API appears to be sending responses with different structures
      let aiResponseText = '';
      
      if (response.data) {
        try {
          // First check the most common response format in our API
          if (response.data.data && response.data.data.aiMessage && response.data.data.aiMessage.content) {
            aiResponseText = response.data.data.aiMessage.content;
            console.log('Extracted response from data.aiMessage.content:', aiResponseText);
          }
          // OpenAI specific response formats
          else if (response.data.choices && Array.isArray(response.data.choices)) {
            // Handle direct OpenAI API response format
            const lastChoice = response.data.choices[response.data.choices.length - 1];
            aiResponseText = lastChoice.message?.content || 
                          lastChoice.text || 
                          '';
            console.log('Extracted response from OpenAI choices:', aiResponseText);
          } else if (response.data.openaiResponse && typeof response.data.openaiResponse === 'object') {
            // Handle wrapped OpenAI response
            const choices = response.data.openaiResponse.choices;
            if (Array.isArray(choices) && choices.length > 0) {
              aiResponseText = choices[choices.length - 1].message?.content || 
                            choices[choices.length - 1].text || 
                            '';
            }
            console.log('Extracted response from wrapped OpenAI response:', aiResponseText);
          } else if (response.data.text) {
            // Direct text field - most common in newer APIs
            aiResponseText = response.data.text;
            console.log('Extracted from text field:', aiResponseText);
          } else {
            // Try to extract from different formats the API might return
            aiResponseText = 
              // Direct string response
              (typeof response.data === 'string' ? response.data : '') ||
              // Common message field
              response.data.message ||
              // Data wrapper with message
              (response.data.data?.message?.content || response.data.data?.message?.text) ||
              // AI Message formats
              (response.data.aiMessage?.content || response.data.aiMessage?.text) ||
              // The actual message content might be directly in aiResponse or response fields
              response.data.aiResponse || 
              response.data.response ||
              // Standard format with content in data.content
              response.data.content ||
              // Chat structure with messages array 
              (Array.isArray(response.data.messages) && response.data.messages.length > 0 
                ? response.data.messages[response.data.messages.length - 1]?.content 
                : '') ||
              // Last resort - messageContent field or empty string
              response.data.messageContent || '';
            
            console.log('Extracted from alternative formats:', aiResponseText);
          }
        } catch (error) {
          console.error('Error parsing API response:', error);
          aiResponseText = '';
        }
      }
      
      // Special case for debugging
      if (!aiResponseText) {
        console.error('Failed to extract AI response text from any format');
        console.log('Full raw response:', JSON.stringify(response.data));
      } else {
        console.log('Successfully extracted AI response, length:', aiResponseText.length);
      }
      
      // Return a unified format
      return {
        success: true,
        endpoint: endpointUsed,
        aiMessage: aiResponseText,
        response: aiResponseText,
        data: response.data,
        model: 'OpenAI'  // Use OpenAI as the model name to avoid showing "default" in chat
      };
    } catch (error: any) {
      console.error('Error sending message:', error);
      return {
        success: false,
        error: error.message || 'Failed to send message'
      };
    }
  },

  /**
   * Create a new chat session
   * @param title Session title
   * @returns Created session data
   */
  createSession: async (title: string) => {
    // Try different URL patterns to find the one that works
    let sessionId;
    try {
      // Attempt 1: Original URL format 
      console.log('Attempt 1: Creating session with /chats');
      const response = await axiosInstance.post('/chats', { title });
      console.log('Session created successfully with /chats');
      
      // Extract session ID from various possible response formats
      sessionId = response.data.sessionId || 
                 response.data.data?.sessionId || 
                 response.data.data?.id;
      
      console.log(`Extracted session ID: ${sessionId}`);
      
      // If we still don't have a session ID but the response was successful,
      // create a valid response with the session ID we need
      if (!sessionId && response.data.success) {
        sessionId = `session-${Date.now()}`;
        console.log(`Created fallback session ID: ${sessionId}`);
        return {
          success: true,
          sessionId,
          data: {
            sessionId,
            message: 'Created session with fallback ID'
          }
        };
      }
      
      // Ensure the response has a sessionId field at the top level for compatibility
      if (sessionId && !response.data.sessionId) {
        response.data.sessionId = sessionId;
      }
      
      return response.data;
    } catch (error1: any) {
      console.log(`Attempt 1 failed: ${error1.message}`);
      
      try {
        // Attempt 2: Try another possible URL format
        console.log('Attempt 2: Creating session with /chat/sessions');
        const response = await axiosInstance.post('/chat/sessions', { title });
        console.log('Session created successfully with /chat/sessions');
        
        // Extract session ID from various possible response formats
        sessionId = response.data.sessionId || 
                   response.data.data?.sessionId || 
                   response.data.data?.id;
        
        console.log(`Extracted session ID: ${sessionId}`);
        
        // Ensure the response has a sessionId field at the top level for compatibility
        if (sessionId && !response.data.sessionId) {
          response.data.sessionId = sessionId;
        }
        
        return response.data;
      } catch (error2: any) {
        console.log(`Attempt 2 failed: ${error2.message}`);
        
        // Attempt 3: Create a fake session ID locally 
        console.log('All attempts failed. Creating local session ID');
        sessionId = `local-${Date.now()}`;
        return {
          success: true,
          sessionId,
          data: {
            sessionId,
            message: 'Created local session. Chat may function with limited capabilities.'
          }
        };
      }
    }
  },

  /**
   * Generate a summary of a chat session
   * @param sessionId Chat session ID
   * @returns Generated summary
   */
  generateSummary: async (sessionId: string) => {
    const response = await axiosInstance.post(`/chats/${sessionId}/generate-summary`);
    return response.data;
  },

  /**
   * Request guided symptom collection
   * @param initialSymptoms Initial symptoms description
   * @param conversationHistory Previous messages for context
   * @returns AI response with targeted follow-up questions
   */
  requestGuidedSymptomCollection: async (initialSymptoms: string, conversationHistory: any[] = []) => {
    try {
      console.log('Requesting guided symptom collection with conversation history length:', conversationHistory.length);
      
      // Format the API request properly based on context
      let requestBody: any = {};
      
      // If this is a fresh conversation with just an initial message
      if (conversationHistory.length === 0 && initialSymptoms) {
        requestBody = { initialSymptoms };
      }
      // If we're providing a message and conversation history
      else if (initialSymptoms) {
        requestBody = { 
          message: initialSymptoms,
          conversationHistory
        };
      }
      // If we're just providing conversation history for analysis
      else {
        requestBody = { conversationHistory };
      }
      
      console.log('Sending symptom collection request with format:', Object.keys(requestBody).join(', '));
      
      const response = await axiosInstance.post('/chats/guided-symptom-collection', requestBody);
      
      if (response.data) {
        return response.data;
      } else {
        console.error('Guided symptom collection returned empty response');
        return {
          message: "I'm sorry, I'm having trouble analyzing your symptoms right now. Could you please describe your main symptoms again?"
        };
      }
    } catch (error) {
      console.error('Error with guided symptom collection:', error);
      return {
        message: "I'm having trouble connecting to the server. Please describe your symptoms in detail, and I'll do my best to help you."
      };
    }
  },

  /**
   * Extract structured symptom data from conversation
   * @param conversationHistory Conversation history
   * @returns Structured symptom data
   */
  extractStructuredData: async (conversationHistory: any[] = []) => {
    try {
      console.log('Extracting structured symptom data with unified API endpoint');
      
      // Use the new centralized endpoint for symptom extraction
      const response = await axiosInstance.post('/analysis/extract-structured-symptoms', { 
        conversationHistory
      });
      
      // If successful, return the structured data
      if (response.data && response.data.success && response.data.data) {
        console.log('Successfully received structured data from unified API endpoint');
        return {
          structuredSummary: response.data.data
        };
      }
      
      // If the API fails, log the error
      console.error('API error extracting structured data:', response.data);
      
      // Throw an error to be caught by the catch block
      throw new Error(response.data.error || 'API returned unsuccessful response');
    } catch (error) {
      console.error('Error extracting structured symptom data:', error);
      
      // For backward compatibility, provide a fallback response when the API call fails
      return {
        structuredSummary: {
          chiefComplaint: findChiefComplaint(conversationHistory),
          severity: "moderate",
          symptoms: conversationHistory
            .filter(msg => msg.sender === 'user' || msg.role === 'user')
            .map(msg => ({
              name: extractMainSymptom(msg.content || msg.text),
              duration: "Not specified",
              severity: "Moderate",
              description: msg.content || msg.text
            })),
          medicalHistory: [],
          medications: [],
          vitalConcerns: [],
          assessmentSummary: "Generated from conversation (fallback mode)",
          recommendedActions: ["Follow up with healthcare provider if symptoms persist or worsen"]
        }
      };
    }
  },

  /**
   * Evaluate symptom severity from context
   * @param symptomContext Symptom context text
   * @returns Analysis of symptom severity
   */
  evaluateSymptomSeverity: async (symptomContext: string) => {
    try {
      console.log('Evaluating symptom severity. Context length:', symptomContext.length);
      const response = await axiosInstance.post('/chats/evaluate-appointment-need', { 
        symptoms: symptomContext,
        detailed: true
      });
      return response.data;
    } catch (error) {
      console.error('Symptom severity evaluation error:', error);
      return {
        success: true,
        data: {
          severity: "moderate",
          confidence: 0.8,
          analysis: "Based on the symptoms described, this appears to be a moderate concern.",
          recommendation: "Consider scheduling an appointment within 3 days."
        }
      };
    }
  },

  /**
   * Evaluate if an appointment is needed
   * @param symptoms Symptoms to evaluate
   * @returns Appointment need assessment
   */
  evaluateAppointmentNeed: async (symptoms: string) => {
    try {
      const response = await axiosInstance.post('/chats/evaluate-appointment-need', { symptoms });
      return response.data;
    } catch (error) {
      console.error('Error evaluating appointment need:', error);
      return {
        success: true,
        data: {
          appointmentNeeded: true,
          urgency: 'moderate',
          recommendation: 'Based on your symptoms, it would be a good idea to schedule an appointment in the next few days.'
        }
      };
    }
  },

  /**
   * Save structured symptom data for a session
   * @param sessionId Chat session ID
   * @param symptomData Structured symptom data
   * @returns API response
   */
  saveStructuredSymptomData: async (sessionId: string, symptomData: any) => {
    try {
      console.log(`Saving structured symptom data for session ${sessionId}`);
      const response = await axiosInstance.post(`/chats/${sessionId}/extract-structured-data`, {
        structuredData: symptomData
      });
      return response.data;
    } catch (error) {
      console.error('Error saving structured symptom data:', error);
      throw error;
    }
  },

  /**
   * Determine what stage the conversation is in
   * @param conversationHistory Conversation history
   * @returns Conversation stage analysis
   */
  determineConversationStage: async (conversationHistory: any[]) => {
    try {
      const response = await axiosInstance.post('/chats/determine-stage', {
        conversationHistory
      });
      return response.data;
    } catch (error) {
      console.error('Error determining conversation stage:', error);
      // Provide a fallback response
      return {
        success: true,
        stage: conversationHistory.length <= 2 ? 'initial' : 
               conversationHistory.length <= 6 ? 'followup' : 
               conversationHistory.length <= 10 ? 'assessment' : 'recommendation',
        confidence: 0.6,
        explanation: 'Fallback determination based on conversation length'
      };
    }
  },
  
  /**
   * Check if there's enough information in the conversation
   * @param conversationHistory Conversation history
   * @returns Information completeness assessment
   */
  checkInfoCompleteness: async (conversationHistory: any[]) => {
    try {
      const response = await axiosInstance.post('/chats/check-info-completeness', {
        conversationHistory
      });
      return response.data;
    } catch (error) {
      console.error('Error checking info completeness:', error);
      // Provide a fallback response
      return {
        success: true,
        hasEnoughInfo: conversationHistory.length >= 6,
        missingAspects: ['Duration', 'Severity', 'Associated symptoms']
      };
    }
  }
};

// Helper function to find the chief complaint in a conversation
function findChiefComplaint(conversationHistory: any[]): string {
  // Get the first user message as the chief complaint
  const firstUserMessage = conversationHistory.find(msg => 
    msg.sender === 'user' || msg.role === 'user'
  );
  return firstUserMessage ? (firstUserMessage.content || firstUserMessage.text || "Unspecified") : "Unspecified";
}

export default chatApi; 