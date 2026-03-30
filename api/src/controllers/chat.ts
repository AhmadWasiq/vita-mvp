import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import * as openaiService from '../services/openaiService';
import * as conversationMemoryService from '../services/conversationMemoryService';
import AppointmentModel from '../models/appointment';
import DoctorModel from '../models/doctorAvailability';
import SymptomSummaryModel from '../models/symptomSummary';
import { createLogger } from '../utils/logger';
import ChatModel from '../models/chat';
import { generateCompletion } from '../services/openaiService';
import { saveSymptomSummaryToWebApp } from '../services/webhooks';

// Create a logger for this controller
const logger = createLogger('chatController');

/**
 * Get all chat sessions for a user
 * @route GET /api/chats
 */
export const getChatSessions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user || !req.user.id) {
      res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
      return;
    }

    // Get chat sessions from the database
    const sessions = await ChatModel.getSessionsByUserId(req.user.id);
    
    res.status(200).json({
      success: true,
      data: {
        sessions
      }
    });
  } catch (error: any) {
    console.error('Error fetching chat sessions:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Error fetching chat sessions'
    });
  }
};

/**
 * Get messages for a specific chat session
 * @route GET /api/chats/:sessionId/messages
 */
export const getChatMessages = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.params;
    
    if (!req.user || !req.user.id) {
      res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
      return;
    }
    
    // Check if session exists and belongs to the user
    const session = await ChatModel.getSessionById(sessionId);
    if (!session) {
      // Special handling for mobile sessions - create on demand if needed
      if (sessionId.startsWith('session-')) {
        logger.info(`Creating mobile session on demand: ${sessionId}`);
        
        // Use the user's ID or a default ID
        const userId = req.user?.id || 'mobile-user';
        
        try {
          // Create the session
          await ChatModel.createSession(userId, 'Mobile Chat Session', sessionId);
          
          // Continue with the message
          logger.info('Mobile session created successfully');
        } catch (err: any) {
          logger.error(`Failed to create mobile session: ${err.message}`);
          // Continue anyway - the important thing is to respond to the message
        }
      } else {
        res.status(404).json({
          success: false,
          error: 'Chat session not found'
        });
        return;
      }
    }
    
    // Skip permission checks for mobile sessions
    if (!sessionId.startsWith('session-')) {
      // Only check permissions for non-mobile sessions
      if (session && session.patientId !== req.user.id) {
        res.status(403).json({
          success: false,
          error: 'You do not have permission to access this chat session'
        });
        return;
      }
    }
    
    // Get messages from the database
    const messages = await ChatModel.getMessagesBySessionId(sessionId);
    
    res.status(200).json({
      success: true,
      data: {
        messages
      }
    });
  } catch (error: any) {
    console.error('Error fetching chat messages:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Error fetching chat messages'
    });
  }
};

/**
 * Send a message to the AI
 * @route POST /api/chats/:sessionId/messages
 */
export const sendMessage = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Accept both 'message' and 'content' for better compatibility with clients
    const messageText = req.body.message || req.body.content;
    const { sessionId } = req.params;
    
    logger.info('Received message request:', { 
      sessionId, 
      messageLength: messageText?.length || 0,
      userId: req.user?.id || 'unknown'
    });
    
    if (!messageText) {
      res.status(400).json({
        success: false,
        error: 'Message content is required'
      });
      return;
    }
    
    // Require authentication for all requests (no bypass in production)
    if (!req.user || !req.user.id) {
      res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
      return;
    }
    
    // Verify the session exists and belongs to the user
    const session = await ChatModel.getSessionById(sessionId);
    if (!session) {
      // Special handling for mobile sessions - create on demand if needed
      if (sessionId.startsWith('session-')) {
        logger.info(`Creating mobile session on demand: ${sessionId}`);
        
        // Use the user's ID for the session
        const userId = req.user.id;
        
        try {
          // Create the session
          await ChatModel.createSession(userId, 'Mobile Chat Session', sessionId);
          
          // Continue with the message
          logger.info('Mobile session created successfully');
        } catch (err: any) {
          logger.error(`Failed to create mobile session: ${err.message}`);
          res.status(500).json({
            success: false,
            error: 'Failed to create chat session'
          });
          return;
        }
      } else {
        res.status(404).json({
          success: false,
          error: 'Chat session not found'
        });
        return;
      }
    }
    
    // Skip permission checks for mobile sessions
    if (!sessionId.startsWith('session-')) {
      // Only check permissions for non-mobile sessions
      if (session && session.patientId !== req.user.id) {
        res.status(403).json({
          success: false,
          error: 'You do not have permission to access this chat session'
        });
        return;
      }
    }
    
    // Get any previous messages from the request (if provided) or load from DB
    let messageHistory = req.body.messageHistory || [];
    if (!messageHistory.length) {
      const existingMessages = await ChatModel.getMessagesBySessionId(sessionId);
      messageHistory = existingMessages.map(msg => ({
        content: msg.messageText,
        sender: msg.senderType,
        timestamp: msg.createdAt
      }));
    }
    
    console.log('Message history loaded:', {
      historyCount: messageHistory.length
    });
    
    // Format message history for OpenAI
    const formattedMessageHistory = messageHistory.map(msg => ({
      role: msg.sender === 'user' ? 'user' : 'assistant',
      content: msg.content || msg.messageText || ''
    }));
    
    // Get enhanced context if provided
    const enhancedContext = req.body.enhancedContext;
    
    // Save the user message to the database
    const now = new Date().toISOString();
    const userMessage = await ChatModel.saveMessage({
      chatSessionId: sessionId,
      content: messageText,
      sender: 'user',
      createdAt: now
    });
    
    // Process the message with the Conversation Memory Service
    const response = await conversationMemoryService.handleUserInteraction(
      messageText, 
      formattedMessageHistory,
      sessionId
    );
    
    logger.info('Memory service response:', {
      success: response.success,
      messageLength: response.message?.length || 0,
      hasFollowUpQuestions: response.memoryMetadata?.followUpQuestions?.length > 0,
      readingLevel: response.memoryMetadata?.readingLevel
    });
    
    // If processing failed, return the error
    if (!response.success) {
      logger.error('Error processing message:', response.error);
      res.status(500).json({
        success: false,
        error: response.error || 'Error processing message'
      });
      return;
    }
    
    // Save the AI response to the database
    const aiMessage = await ChatModel.saveMessage({
      chatSessionId: sessionId,
      content: response.message,
      sender: 'ai',
      createdAt: new Date().toISOString()
    });
    
    // Return the response and any additional metadata
    res.status(200).json({
      success: true,
      data: {
        userMessage: {
          id: userMessage.id,
          chatSessionId: sessionId,
          content: messageText,
          sender: 'user',
          createdAt: userMessage.createdAt
        },
        aiMessage: {
          id: aiMessage.id,
          chatSessionId: sessionId,
          content: response.message,
          sender: 'ai',
          createdAt: aiMessage.createdAt,
          metadata: {
            intent: response.metadata?.intent || 'general',
            confidence: response.metadata?.confidence || 0.9,
            modelUsed: 'gpt-4o',
            followUpQuestions: response.memoryMetadata?.followUpQuestions || []
          }
        }
      }
    });
  } catch (error: any) {
    console.error('Error in chat message processing:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'An unexpected error occurred'
    });
  }
};

/**
 * Assess symptoms and provide structured feedback
 * @route POST /api/chats/assess-symptoms
 */
export const assessSymptoms = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { symptoms } = req.body;
    
    if (!symptoms) {
      res.status(400).json({
        success: false,
        error: 'Symptoms description is required'
      });
      return;
    }
    
    // For the simplified version, we'll just use the medical prompt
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
    
    if (!response.success) {
      res.status(500).json({
        success: false,
        error: response.error || 'Error assessing symptoms'
      });
      return;
    }
    
    res.status(200).json({
      success: true,
      data: {
        assessment: response.message
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message || 'Error assessing symptoms'
    });
  }
};

/**
 * Generate a summary of a chat session for doctors
 * @route POST /api/chats/:sessionId/doctor-summary
 */
export const generateDoctorSummary = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.params;
    
    // In a real implementation, we would fetch the conversation history from the database
    // For MVP, we'll use the history provided in the request or mock data
    const conversationHistory = req.body.conversationHistory || [
      { role: 'ai', content: 'Hello, how can I help you today?' },
      { role: 'user', content: "I've been having a headache for the past 3 days and some dizziness." },
      { role: 'ai', content: 'I understand you\'ve been experiencing a headache for 3 days with dizziness. Can you tell me if you have any other symptoms? Also, is the headache constant or does it come and go?' },
      { role: 'user', content: "It's mostly constant, worse in the morning. I've also had some nausea." }
    ];
    
    // First, extract structured symptom data
    const structuredDataResult = await openaiService.extractStructuredSymptomData(conversationHistory);
    
    if (!structuredDataResult.success || !structuredDataResult.data) {
      console.error('Failed to extract structured data, falling back to text summary');
      
      // Fall back to text-based summary
      const summary = await openaiService.generateDoctorSummary(conversationHistory);
      
      if (!summary.success) {
        res.status(500).json({
          success: false,
          error: summary.error || 'Error generating summary'
        });
        return;
      }
      
      res.status(200).json({
        success: true,
        data: {
          sessionId,
          summary: summary.summary,
          isStructured: false
        }
      });
      return;
    }
    
    // Store the structured data in the database
    const structuredData = (structuredDataResult as any)?.data || {};
    
    try {
      // Create a structured symptom summary in the database
      // For now, since our data might not have all these properties, 
      // use empty values or defaults where necessary
      const storedSummary = await SymptomSummaryModel.create(
        sessionId,
        structuredData.chiefComplaint || 'Not provided',
        structuredData.severity || 'moderate',
        structuredData.symptoms || [],
        structuredData.medicalHistory || [],
        structuredData.medications || [],
        structuredData.vitalConcerns || [],
        structuredData.assessmentSummary || structuredData.assessment || 'No assessment available',
        structuredData.recommendedActions || []
      );
      
      // Return the structured data to the client
      res.status(200).json({
        success: true,
        data: {
          sessionId,
          structuredSummary: storedSummary,
          isStructured: true
        }
      });
    } catch (dbError) {
      console.error('Error storing structured data in database:', dbError);
      
      // Return the structured data even if we couldn't store it
      res.status(200).json({
        success: true,
        data: {
          sessionId,
          structuredSummary: (structuredDataResult as any)?.data || {},
          storedInDb: false
        }
      });
    }
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message || 'Error generating doctor summary'
    });
  }
};

/**
 * Extract structured symptom data from a conversation
 * @route POST /api/chats/:sessionId/extract-structured-data
 */
export const extractStructuredData = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.params;
    const { conversationHistory } = req.body;
    
    if (!conversationHistory || !Array.isArray(conversationHistory)) {
      res.status(400).json({
        success: false,
        error: 'Conversation history is required and must be an array'
      });
      return;
    }
    
    // Extract structured data
    const result = await openaiService.extractStructuredSymptomData(conversationHistory);
    
    if (!result.success) {
      res.status(500).json({
        success: false,
        error: result.error || 'Error extracting structured data'
      });
      return;
    }
    
    // If structured data was successfully extracted, store it in the database
    if ((result as any)?.data) {
      try {
        const structuredData = (result as any).data;
        
        // Create a structured symptom summary in the database
        const storedSummary = await SymptomSummaryModel.create(
          sessionId,
          structuredData.chiefComplaint,
          structuredData.severity,
          structuredData.symptoms,
          structuredData.medicalHistory,
          structuredData.medications,
          structuredData.vitalConcerns,
          structuredData.assessmentSummary,
          structuredData.recommendedActions
        );
        
        // Return the stored summary
        res.status(200).json({
          success: true,
          data: {
            sessionId,
            structuredSummary: storedSummary
          }
        });
      } catch (dbError) {
        console.error('Error storing structured data in database:', dbError);
        
        // Return the structured data even if we couldn't store it
        res.status(200).json({
          success: true,
          data: {
            sessionId,
            structuredSummary: (result as any)?.data || {},
            storedInDb: false
          }
        });
      }
    } else {
      // Return an error if no structured data was extracted
      res.status(500).json({
        success: false,
        error: 'No structured data could be extracted from the conversation'
      });
    }
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message || 'Error extracting structured data'
    });
  }
};

/**
 * Guided symptom collection with structured follow-up questions
 * @route POST /api/chats/guided-symptom-collection
 */
export const guidedSymptomCollection = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { initialSymptoms, conversationHistory = [] } = req.body;
    
    if (!initialSymptoms) {
      res.status(400).json({
        success: false,
        error: 'Initial symptoms description is required'
      });
      return;
    }
    
    const result = await openaiService.guidedSymptomCollection(initialSymptoms, conversationHistory);
    
    if (!result.success) {
      res.status(500).json({
        success: false,
        error: result.error || 'Error with guided symptom collection'
      });
      return;
    }
    
    // The openaiService returns either data or message+data, so handle both cases
    res.status(200).json({
      success: true,
      data: {
        // If data exists, use it; otherwise, create a structure with questions from the message
        response: result.data || {
          questions: result.message ? [result.message] : []
        }
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message || 'Error with guided symptom collection'
    });
  }
};

/**
 * Evaluate if an appointment is needed based on symptoms
 * @route POST /api/chats/evaluate-appointment-need
 */
export const evaluateAppointmentNeed = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { symptoms, conversationHistory = [], severityData = null } = req.body;
    
    if (!symptoms) {
      res.status(400).json({
        success: false,
        error: 'Symptoms description is required'
      });
      return;
    }
    
    // Analyze severity first if it wasn't provided
    let symptomSeverity = severityData;
    if (!symptomSeverity) {
      try {
        // Create a structured prompt for severity assessment
        const severityPrompt = `
          As a healthcare AI assistant, I need to assess the following symptoms and classify their severity:

          "${symptoms}"

          Please analyze these symptoms and provide:
          1. A severity classification as either "minor", "moderate", or "urgent"
          2. A brief explanation for this classification

          Format your response as a structured JSON object with the following keys:
          - severity: "minor", "moderate", or "urgent"
          - explanation: Brief justification for the severity level
          
          Note: Classify as "minor" if the symptoms are mild and likely self-resolving, "moderate" if medical attention is advised but not urgent, and "urgent" if immediate medical attention is needed.
        `;
        
        const severityResponse = await openaiService.processMedicalRequest(severityPrompt, []);
        
        if (severityResponse.success && severityResponse.message) {
          // Extract the JSON portion from the response
          const jsonMatch = severityResponse.message.match(/```json\s*([\s\S]*?)\s*```/) || 
                           severityResponse.message.match(/```\s*([\s\S]*?)\s*```/) ||
                           [null, severityResponse.message];
          
          const jsonString = jsonMatch?.[1]?.trim() || '{}';
          symptomSeverity = JSON.parse(jsonString);
        }
      } catch (error) {
        console.error('Error analyzing symptom severity:', error);
        // Continue with appointment need evaluation even if severity analysis fails
      }
    }
    
    // Determine timeframe recommendation based on severity
    let urgencyLevel = "Routine check-up";
    if (symptomSeverity) {
      if (symptomSeverity.severity === "urgent") {
        urgencyLevel = "Immediate attention";
      } else if (symptomSeverity.severity === "moderate") {
        urgencyLevel = "Within 1-3 days";
      } else if (symptomSeverity.severity === "minor") {
        urgencyLevel = "Within 1-2 weeks";
      }
    }
    
    // For the appointment need evaluation, include severity information if available
    const prompt = `
      Based on these symptoms:
      "${symptoms}"
      
      ${symptomSeverity ? `Severity assessment: ${symptomSeverity.severity} - ${symptomSeverity.explanation}` : ''}
      
      Evaluate if this person should see a doctor and if so, what kind of doctor/specialist.
      
      Please include:
      1. Whether they should seek medical attention
      2. The urgency (${urgencyLevel} unless symptoms suggest otherwise)
      3. The type of specialist if applicable
      4. General guidance about these symptoms
      
      Format your response as a structured JSON object with the following keys:
      - needsAppointment: true or false
      - urgency: "immediate", "within_24_hours", "within_week", or "routine"
      - specialistType: type of recommended specialist or "general_practitioner"
      - explanation: Brief explanation of the recommendation
      - guidance: General advice for the patient
      
      For example:
      {
        "needsAppointment": true,
        "urgency": "within_week",
        "specialistType": "general_practitioner",
        "explanation": "Your symptoms suggest a non-emergency condition that should be evaluated by a healthcare provider",
        "guidance": "In the meantime, rest, stay hydrated, and monitor your symptoms. If they worsen, seek care sooner."
      }
    `;
    
    const response = await openaiService.processMedicalRequest(prompt, conversationHistory);
    
    if (!response.success) {
      res.status(500).json({
        success: false,
        error: response.error || 'Error evaluating appointment need'
      });
      return;
    }
    
    // Parse the structured JSON response
    let appointmentRecommendation;
    try {
      if (response.message) {
        // Extract the JSON portion from the response
        const jsonMatch = response.message.match(/```json\s*([\s\S]*?)\s*```/) || 
                           response.message.match(/```\s*([\s\S]*?)\s*```/) ||
                           [null, response.message];
        
        const jsonString = jsonMatch?.[1]?.trim() || '{}';
        appointmentRecommendation = JSON.parse(jsonString);
      }
    } catch (error) {
      console.error('Error parsing appointment recommendation:', error);
      appointmentRecommendation = { rawResponse: response.message };
    }
    
    res.status(200).json({
      success: true,
      data: {
        assessment: appointmentRecommendation || { rawResponse: response.message },
        severityData: symptomSeverity || null
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message || 'Error evaluating appointment need'
    });
  }
};

/**
 * Schedule a new appointment from chat
 * @route POST /api/chats/schedule-appointment
 */
export const scheduleAppointment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user || !req.user.id) {
      res.status(401).json({
        success: false,
        error: 'User not authenticated'
      });
      return;
    }
    
    const { 
      appointmentDate, 
      specialistType, 
      symptoms, 
      conversationHistory = [],
      timezone = 'UTC'
    } = req.body;
    
    if (!appointmentDate) {
      res.status(400).json({
        success: false,
        error: 'Appointment date is required'
      });
      return;
    }
    
    // Parse and validate the date, handling timezone
    let appointmentDateTime: Date;
    try {
      // If appointmentDate includes timezone info, use it directly
      if (appointmentDate.includes('Z') || appointmentDate.includes('+')) {
        appointmentDateTime = new Date(appointmentDate);
      } else {
        // If no timezone info, assume the timezone from the request or default to UTC
        const timezoneParts = timezone.match(/([+-])(\d{2}):?(\d{2})?/);
        
        if (timezoneParts) {
          // Handle explicit timezone offset (e.g., +02:00)
          const [_, sign, hours, minutes] = timezoneParts;
          const offset = (sign === '+' ? 1 : -1) * (parseInt(hours) * 60 + (parseInt(minutes || '0')));
          
          // Create date in local time then adjust for timezone
          appointmentDateTime = new Date(appointmentDate);
          // Adjust for timezone offset (in minutes)
          appointmentDateTime.setMinutes(appointmentDateTime.getMinutes() - offset - appointmentDateTime.getTimezoneOffset());
        } else {
          // Default to treating as UTC
          appointmentDateTime = new Date(appointmentDate);
        }
      }
      
      if (isNaN(appointmentDateTime.getTime())) {
        throw new Error('Invalid date format');
      }
    } catch (error) {
      res.status(400).json({
        success: false,
        error: 'Invalid date format. Please use ISO format (YYYY-MM-DDTHH:MM:SS.sssZ)'
      });
      return;
    }
    
    // Create a title based on specialist type or default to general appointment
    const title = specialistType 
      ? `Appointment with ${specialistType}` 
      : 'Medical appointment';
    
    // Create appointment description from symptoms
    const description = symptoms
      ? `Symptoms: ${symptoms}`
      : 'No symptoms provided';
    
    // Find an available doctor for this specialistType
    const appointmentDay = appointmentDateTime.getDay(); // 0-6 (Sunday-Saturday)
    const appointmentTime = appointmentDateTime.toTimeString().substring(0, 5); // "HH:MM" format
    
    let doctorId: string | undefined = undefined;
    
    try {
      // Find available doctors for this slot
      const availableDoctors = await DoctorModel.findAvailableDoctors(
        appointmentDay,
        appointmentTime,
        specialistType
      );
      
      if (availableDoctors.length > 0) {
        // Check each doctor for conflicting appointments
        for (const docId of availableDoctors) {
          // Check if this doctor already has an appointment at this time
          const hasConflict = await AppointmentModel.hasConflictingAppointment(
            docId, 
            appointmentDateTime.toISOString()
          );
          
          if (!hasConflict) {
            // Assign the first available doctor without conflicts
            doctorId = docId;
            break;
          }
        }
        
        if (!doctorId) {
          // No doctors available at this time due to conflicts
          res.status(409).json({
            success: false,
            error: 'All specialists are booked for this time slot. Please select a different time.'
          });
          return;
        }
      } else {
        // No doctors available at this time
        res.status(404).json({
          success: false,
          error: 'No specialists available at this time. Please select a different time.'
        });
        return;
      }
    } catch (error) {
      console.error('Error finding available doctors:', error);
      // Continue without doctor assignment
    }
    
    // Create the appointment
    const appointment = await AppointmentModel.create(
      req.user.id,
      title,
      appointmentDateTime.toISOString(),
      doctorId,
      description,
      specialistType,
      symptoms
    );
    
    // Generate a confirmation message
    const formattedDate = appointmentDateTime.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    const formattedTime = appointmentDateTime.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
    
    const confirmationMessage = `Your appointment${specialistType ? ` with a ${specialistType}` : ''} has been scheduled for ${formattedDate} at ${formattedTime}.`;
    
    res.status(201).json({
      success: true,
      data: {
        appointment,
        confirmationMessage
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message || 'Error scheduling appointment'
    });
  }
};

/**
 * Extract appointment details from chat and create an appointment
 * @route POST /api/chats/create-appointment-from-chat
 */
export const createAppointmentFromChat = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user || !req.user.id) {
      res.status(401).json({
        success: false,
        error: 'User not authenticated'
      });
      return;
    }
    
    const { 
      proposedDateTime, 
      specialistType, 
      symptoms,
      conversationSummary,
      messageHistory = [],
      sessionId,
      timezone = 'UTC'
    } = req.body;
    
    if (!proposedDateTime) {
      res.status(400).json({
        success: false,
        error: 'Proposed date and time is required'
      });
      return;
    }
    
    // Parse the date string to ensure it's valid, handling timezone
    let appointmentDate: Date;
    try {
      // If proposedDateTime includes timezone info, use it directly
      if (proposedDateTime.includes('Z') || proposedDateTime.includes('+')) {
        appointmentDate = new Date(proposedDateTime);
      } else {
        // If no timezone info, assume the timezone from the request or default to UTC
        const timezoneParts = timezone.match(/([+-])(\d{2}):?(\d{2})?/);
        
        if (timezoneParts) {
          // Handle explicit timezone offset (e.g., +02:00)
          const [_, sign, hours, minutes] = timezoneParts;
          const offset = (sign === '+' ? 1 : -1) * (parseInt(hours) * 60 + (parseInt(minutes || '0')));
          
          // Create date in local time then adjust for timezone
          appointmentDate = new Date(proposedDateTime);
          // Adjust for timezone offset (in minutes)
          appointmentDate.setMinutes(appointmentDate.getMinutes() - offset - appointmentDate.getTimezoneOffset());
        } else {
          // Default to treating as UTC
          appointmentDate = new Date(proposedDateTime);
        }
      }
      
      if (isNaN(appointmentDate.getTime())) {
        throw new Error('Invalid date format');
      }
    } catch (error) {
      res.status(400).json({
        success: false,
        error: 'Invalid date format. Please provide a valid ISO date string.'
      });
      return;
    }
    
    // Create a title based on specialist type or default
    const title = specialistType 
      ? `Appointment with ${specialistType}` 
      : 'Medical appointment';
    
    // Use conversation summary or symptoms as description
    const description = conversationSummary || 
      (symptoms ? `Symptoms: ${symptoms}` : 'Appointment scheduled through AI chat');
    
    // Find an available doctor for this specialistType
    const appointmentDay = appointmentDate.getDay(); // 0-6 (Sunday-Saturday)
    const appointmentTime = appointmentDate.toTimeString().substring(0, 5); // "HH:MM" format
    
    let doctorId: string | undefined = undefined;
    
    try {
      // Find available doctors for this slot
      const availableDoctors = await DoctorModel.findAvailableDoctors(
        appointmentDay,
        appointmentTime,
        specialistType
      );
      
      if (availableDoctors.length > 0) {
        // Check each doctor for conflicting appointments
        for (const docId of availableDoctors) {
          // Check if this doctor already has an appointment at this time
          const hasConflict = await AppointmentModel.hasConflictingAppointment(
            docId, 
            appointmentDate.toISOString()
          );
          
          if (!hasConflict) {
            // Assign the first available doctor without conflicts
            doctorId = docId;
            break;
          }
        }
        
        if (!doctorId) {
          // No doctors available at this time due to conflicts
          res.status(409).json({
            success: false,
            error: 'All specialists are booked for this time slot. Please select a different time.'
          });
          return;
        }
      } else {
        // No doctors available at this time
        res.status(404).json({
          success: false,
          error: 'No specialists available at this time. Please select a different time.'
        });
        return;
      }
    } catch (error) {
      console.error('Error finding available doctors:', error);
      // Continue without doctor assignment
    }
    
    // Create the appointment
    const appointment = await AppointmentModel.create(
      req.user.id,
      title,
      appointmentDate.toISOString(),
      doctorId,
      description,
      specialistType,
      symptoms
    );
    
    // Generate a user-friendly confirmation message
    const formattedDate = appointmentDate.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    const formattedTime = appointmentDate.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
    
    const confirmationMessage = `Your appointment${specialistType ? ` with a ${specialistType}` : ''} has been scheduled for ${formattedDate} at ${formattedTime}.`;
    
    // Return the appointment and confirmation message
    res.status(201).json({
      success: true,
      data: {
        appointment,
        confirmationMessage
      }
    });
  } catch (error: any) {
    console.error('Error creating appointment from chat:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Error creating appointment'
    });
  }
};

/**
 * Update doctor notes for a symptom summary
 * @route PATCH /api/symptom-summaries/:id/doctor-notes
 */
export const updateSymptomSummaryNotes = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { doctorNotes } = req.body;
    
    if (!id) {
      res.status(400).json({
        success: false,
        error: 'Symptom summary ID is required'
      });
      return;
    }
    
    if (doctorNotes === undefined) {
      res.status(400).json({
        success: false,
        error: 'Doctor notes are required'
      });
      return;
    }
    
    // Check if user is a doctor (in a real app, this would be more robust)
    if (req.user?.role !== 'doctor') {
      res.status(403).json({
        success: false,
        error: 'Only doctors can update notes'
      });
      return;
    }
    
    // Update the doctor notes
    const updated = await SymptomSummaryModel.updateDoctorNotes(id, doctorNotes);
    
    if (!updated) {
      res.status(404).json({
        success: false,
        error: 'Symptom summary not found'
      });
      return;
    }
    
    res.status(200).json({
      success: true,
      data: {
        updated: true
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message || 'Error updating doctor notes'
    });
  }
};

/**
 * Create a new chat session
 * @route POST /api/chats
 */
export const createChatSession = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { title } = req.body;
    
    if (!title) {
      res.status(400).json({
        success: false,
        error: 'Session title is required'
      });
      return;
    }
    
    if (!req.user || !req.user.id) {
      res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
      return;
    }
    
    // Create a new chat session in the database
    const session = await ChatModel.createSession(req.user.id, title);
    
    // Create initial AI greeting message
    const greeting = await ChatModel.saveMessage({
      chatSessionId: session.id,
      content: 'Hello! I\'m Vita, your virtual health assistant. How can I help you today?',
      sender: 'ai',
      createdAt: new Date().toISOString()
    });
    
    res.status(201).json({
      success: true,
      data: {
        session,
        greeting
      }
    });
  } catch (error: any) {
    console.error('Error creating chat session:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Error creating chat session'
    });
  }
};

/**
 * Evaluate the severity of symptoms and recommend actions
 * @route POST /api/chats/symptom-severity
 */
export const evaluateSymptomSeverity = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { symptoms } = req.body;
    
    if (!symptoms || typeof symptoms !== 'string') {
      res.status(400).json({
        success: false,
        error: 'Symptoms description is required'
      });
      return;
    }
    
    // Create a structured prompt for severity assessment
    const prompt = `
      As a healthcare AI assistant, I need to assess the following symptoms and classify their severity:

      "${symptoms}"

      Please analyze these symptoms and provide:
      1. A severity classification as either "minor", "moderate", or "urgent"
      2. A brief explanation for this classification
      3. Recommended actions for the patient
      4. Any red flags or warning signs that would require immediate attention

      Format your response as a structured JSON object with the following keys:
      - severity: "minor", "moderate", or "urgent"
      - explanation: Brief justification for the severity level
      - recommendations: Array of recommended actions
      - redFlags: Array of concerning symptoms or conditions that warrant immediate attention
      - assessmentSummary: Overall assessment of the situation
      
      For example:
      {
        "severity": "moderate",
        "explanation": "Your symptoms suggest a non-emergency condition that should be evaluated by a healthcare provider",
        "recommendations": ["Schedule a non-urgent appointment with your primary care physician", "Monitor your symptoms for changes"],
        "redFlags": ["If you develop a high fever above 102°F", "If you experience difficulty breathing"],
        "assessmentSummary": "Your symptoms are consistent with a non-emergency condition that likely requires medical attention in the coming days."
      }
      
      Note: Classify as "minor" if the symptoms are mild and likely self-resolving, "moderate" if medical attention is advised but not urgent, and "urgent" if immediate medical attention is needed.
    `;
    
    // Process with medical model
    const response = await openaiService.processMedicalRequest(prompt, []);
    
    if (!response.success) {
      res.status(500).json({
        success: false,
        error: response.error || 'Error evaluating symptom severity'
      });
      return;
    }
    
    // Parse the response as JSON
    try {
      // Handle case where message might be undefined
      if (!response.message) {
        throw new Error('Empty response from AI');
      }

      // The response should be JSON, but sometimes it might include markdown code blocks
      // Let's try to extract just the JSON portion
      const jsonMatch = response.message.match(/```json\s*([\s\S]*?)\s*```/) || 
                         response.message.match(/```\s*([\s\S]*?)\s*```/) ||
                         [null, response.message];
      
      const jsonString = jsonMatch?.[1]?.trim() || '{}';
      const severityData = JSON.parse(jsonString);
      
      // Validate the response has the required fields
      if (!severityData.severity || !severityData.explanation || !severityData.recommendations) {
        throw new Error('Invalid response format from AI');
      }
      
      // Return the structured response
      res.status(200).json({
        success: true,
        data: severityData
      });
    } catch (parseError) {
      console.error('Error parsing severity assessment:', parseError);
      // Return the raw response as fallback
      res.status(200).json({
        success: true,
        data: {
          rawAssessment: response.message || 'No assessment available',
          note: 'Could not parse structured data, returning raw assessment'
        }
      });
    }
  } catch (error: any) {
    console.error('Error in symptom severity assessment:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Error evaluating symptom severity'
    });
  }
};

/**
 * Generate follow-up questions based on conversation context
 * @route GET /api/chats/:sessionId/follow-up-questions
 */
export const generateFollowUpQuestions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.params;
    
    logger.info(`Generating follow-up questions for session: ${sessionId}`);
    
    // Verify the session exists and belongs to the user
    if (!req.user || !req.user.id) {
      res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
      return;
    }
    
    const session = await ChatModel.getSessionById(sessionId);
    if (!session) {
      res.status(404).json({
        success: false,
        error: 'Chat session not found'
      });
      return;
    }
    
    // Skip permission checks for mobile sessions
    if (!sessionId.startsWith('session-') && session.patientId !== req.user.id) {
      res.status(403).json({
        success: false,
        error: 'You do not have permission to access this chat session'
      });
      return;
    }
    
    // Generate follow-up questions
    const questions = await conversationMemoryService.generateFollowUpQuestions(sessionId);
    
    // Return the generated questions
    res.status(200).json({
      success: true,
      data: {
        questions,
        metadata: {
          count: questions.length,
          sessionId
        }
      }
    });
  } catch (error: any) {
    logger.error('Error generating follow-up questions:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'An unexpected error occurred generating follow-up questions'
    });
  }
};

/**
 * Determine the appropriate conversation stage based on conversation history
 * @param req Request
 * @param res Response
 */
export async function determineConversationStage(req: Request & { body: any }, res: Response) {
  try {
    const { conversationHistory } = req.body;
    
    if (!conversationHistory || !Array.isArray(conversationHistory)) {
      return res.status(400).json({
        success: false,
        error: 'Valid conversation history array is required'
      });
    }
    
    // Use the OpenAI service to determine the stage
    const result = await openaiService.determineConversationStage(conversationHistory);
    
    return res.json(result);
  } catch (error) {
    logger.error('Error determining conversation stage:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    });
  }
}

/**
 * Check if there's enough information to proceed with symptom analysis
 * @param req Request
 * @param res Response
 */
export async function checkInfoCompleteness(req: Request & { body: any }, res: Response) {
  try {
    const { conversationHistory } = req.body;
    
    if (!conversationHistory || !Array.isArray(conversationHistory)) {
      return res.status(400).json({
        success: false,
        error: 'Valid conversation history array is required'
      });
    }
    
    // Use the OpenAI service to check information completeness
    const result = await openaiService.checkInfoCompleteness(conversationHistory);
    
    return res.json(result);
  } catch (error) {
    logger.error('Error checking information completeness:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    });
  }
} 