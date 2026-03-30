import express, { Request, Response } from 'express';
import * as chatController from '../controllers/chat';
import { authenticate } from '../middleware/auth';
import { logger } from '../utils/logger';
import * as conversationMemoryService from '../services/conversationMemoryService';
import { asyncHandler } from '../middleware/asyncHandler';
import { authenticate as requireAuth } from '../middleware/auth';

const router = express.Router();

// Mobile app compatibility - Create a new chat session with session-timestamp format
router.post('/', async (req: Request, res: Response) => {
  try {
    // Skip authentication for mobile compatibility route
    logger.info('Mobile compatibility: Creating new chat session');
    
    // Generate a session ID in the format expected by the mobile app
    const timestamp = Date.now();
    const sessionId = `session-${timestamp}`;
    
    // Get user ID (use a default test ID if not authenticated)
    const userId = (req as any).user?.id || 'test-user-mobile';
    
    // Before creating the session, add it to the database if possible
    try {
      // Import the ChatModel 
      const ChatModel = require('../models/chat').default;
      
      // Create session in database with special session-prefixed ID
      await ChatModel.createSession(userId, 'Mobile Chat', sessionId);
      
      // Add initial AI greeting
      await ChatModel.saveMessage({
        chatSessionId: sessionId,
        content: 'Hello! I\'m Vita, your virtual health assistant. How can I help you today?',
        sender: 'ai',
        createdAt: new Date().toISOString()
      });
      
      logger.info(`Created mobile session in database with ID: ${sessionId}`);
    } catch (dbError: any) {
      logger.error(`Error creating mobile session in database: ${dbError.message}`);
      // Continue even if database storage fails - mobile app only needs the session ID
    }
    
    res.status(200).json({
      success: true,
      data: {
        id: sessionId,
        createdAt: new Date(timestamp).toISOString()
      }
    });
  } catch (error: any) {
    logger.error(`Error in mobile session creation: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Failed to create chat session'
    });
  }
});

// Mobile app compatibility routes
// Handle message POST requests for all session formats (session-xxx, session_xxx)
router.post('/session[_-]([^\/]+)/messages', authenticate, async (req: Request, res: Response) => {
  // Extract the sessionId from the URL
  // The sessionId is the first capture group in the regex
  const match = req.url.match(/session[_-]([^\/]+)\/messages/);
  const sessionIdPart = match?.[1];
  
  if (!sessionIdPart) {
    logger.error('Failed to extract session ID from URL:', req.url);
    res.status(400).json({
      success: false,
      error: 'Invalid session ID format'
    });
    return;
  }
  
  // Use the full sessionId including the "session-" prefix
  const sessionId = `session-${sessionIdPart}`;
  logger.info(`Received message request for session: ${sessionId}`);
  
  // Log full request for debugging
  logger.info(`Received message request: ${JSON.stringify({
    originalUrl: req.originalUrl,
    url: req.url,
    sessionId,
    body: req.body,
    messageText: req.body.content || req.body.message,
    hasEnhancedContext: !!req.body.enhancedContext
  })}`);
  
  // Validate message content
  const content = req.body.content || req.body.message;
  if (!content) {
    logger.warn(`Missing message content in request`);
    res.status(400).json({
      success: false,
      error: 'Message content is required'
    });
    return;
  }
  
  try {
    // Convert the request format to match what the controller expects
    req.params.sessionId = sessionId; // Now using full sessionId with prefix
    req.body.message = content;
    
    // Call the real message handler
    await chatController.sendMessage(req as any, res);
  } catch (error: any) {
    logger.error(`Error processing message: ${error.message}`);
    
    // Fallback response if the controller fails
    if (!res.headersSent) {
      // Create a graceful fallback response with expected structure
      const fallbackMessage = {
        id: `fallback-${Date.now()}`,
        chatSessionId: sessionId,
        content: "I'm sorry, I encountered an issue processing your message. Please try again.",
        sender: 'ai',
        createdAt: new Date().toISOString(),
        metadata: { errorRecovery: true }
      };
      
      res.status(200).json({
        success: true,
        data: {
          aiMessage: fallbackMessage
        }
      });
    }
  }
});

// Handle GET messages for all session formats (session-xxx, session_xxx)
router.get('/session[_-]([^\/]+)/messages', authenticate, async (req: Request, res: Response) => {
  // Extract the sessionId from the URL
  const match = req.url.match(/session[_-]([^\/]+)\/messages/);
  const sessionIdPart = match?.[1];
  
  if (!sessionIdPart) {
    logger.error('Failed to extract session ID from URL:', req.url);
    res.status(400).json({
      success: false,
      error: 'Invalid session ID format'
    });
    return;
  }
  
  // Use the full sessionId including the "session-" prefix
  const sessionId = `session-${sessionIdPart}`;
  logger.info(`Retrieving messages for session: ${sessionId}`);
  
  try {
    // Convert the request format to match what the controller expects
    req.params.sessionId = sessionId;
    
    // Call the real message handler to get messages from the database
    await chatController.getChatMessages(req as any, res);
  } catch (error: any) {
    logger.error(`Error retrieving messages: ${error.message}`);
    
    // Return empty message array for mobile app compatibility if error occurs
    if (!res.headersSent) {
      res.status(200).json({
        success: true,
        data: {
          messages: []
        }
      });
    }
  }
});

// Add a test endpoint for mobile app to verify connection
router.post('/test-chat', (req: Request, res: Response) => {
  logger.info('Mobile app test chat endpoint called');
  
  const { message, sessionId } = req.body;
  
  res.status(200).json({
    success: true,
    data: {
      receivedMessage: message,
      receivedSessionId: sessionId,
      timestamp: new Date().toISOString(),
      message: "Test endpoint working correctly"
    }
  });
});

// Endpoint to create a compatible session directly for testing
router.post('/create-mobile-compatible-session', async (req: Request, res: Response) => {
  try {
    logger.info('Creating a mobile-compatible chat session');
    
    // Generate a session ID in the format expected by the mobile app
    const timestamp = Date.now();
    const sessionId = `session-${timestamp}`;
    
    // Get user ID (use a default test ID if not authenticated)
    const userId = 'test-user-mobile';
    
    // Import the ChatModel 
    const ChatModel = require('../models/chat').default;
    
    // Create session in database with special session-prefixed ID
    await ChatModel.createSession(userId, 'Mobile Test Chat', sessionId);
    
    // Add initial AI greeting
    await ChatModel.saveMessage({
      chatSessionId: sessionId,
      content: 'Hello! I\'m Vita, your virtual health assistant. How can I help you today?',
      sender: 'ai',
      createdAt: new Date().toISOString()
    });
    
    // Return the session info
    res.status(200).json({
      success: true,
      data: {
        id: sessionId,
        createdAt: new Date(timestamp).toISOString(),
        title: 'Mobile Test Chat',
        message: 'This session is compatible with the mobile app and has been saved in the database'
      }
    });
  } catch (error: any) {
    logger.error(`Error creating test session: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Failed to create test session'
    });
  }
});

// Add new routes for the LLM-based conversation flow
router.post('/determine-stage', requireAuth, asyncHandler(chatController.determineConversationStage));
router.post('/check-info-completeness', requireAuth, asyncHandler(chatController.checkInfoCompleteness));

/**
 * @swagger
 * tags:
 *   name: Chat
 *   description: Chat sessions and messaging endpoints
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     ChatSession:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           description: Unique session identifier
 *         title:
 *           type: string
 *           description: Chat session title
 *         userId:
 *           type: string
 *           description: ID of the user who owns this chat
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: Timestamp when the session was created
 *         lastMessageAt:
 *           type: string
 *           format: date-time
 *           description: Timestamp of the last message in the session
 *       example:
 *         id: chat_123456
 *         title: My Health Consultation
 *         userId: user_123456
 *         createdAt: 2023-06-15T10:30:00Z
 *         lastMessageAt: 2023-06-15T10:45:00Z
 *     
 *     Message:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           description: Unique message identifier
 *         sessionId:
 *           type: string
 *           description: ID of the chat session
 *         content:
 *           type: string
 *           description: Message content
 *         sender:
 *           type: string
 *           enum: [user, ai, system]
 *           description: Who sent the message
 *         timestamp:
 *           type: string
 *           format: date-time
 *           description: When the message was sent
 *         metadata:
 *           type: object
 *           description: Additional message data (varies by message type)
 *       example:
 *         id: msg_123456
 *         sessionId: chat_123456
 *         content: I've been experiencing headaches for the past three days.
 *         sender: user
 *         timestamp: 2023-06-15T10:30:00Z
 *
 *     SymptomSeverity:
 *       type: object
 *       properties:
 *         severity:
 *           type: string
 *           enum: [minor, moderate, severe, emergency]
 *           description: Assessed severity of the symptom
 *         confidence:
 *           type: number
 *           format: float
 *           minimum: 0
 *           maximum: 1
 *           description: Confidence score of the assessment
 *         analysis:
 *           type: string
 *           description: Detailed analysis of the symptom
 *         recommendation:
 *           type: string
 *           description: Recommended action based on severity
 *       example:
 *         severity: moderate
 *         confidence: 0.85
 *         analysis: The described headache symptoms indicate moderate concern due to duration and intensity.
 *         recommendation: Consider scheduling an appointment within the next 48 hours.
 */

/**
 * @swagger
 * /chats:
 *   get:
 *     summary: Get all chat sessions
 *     description: Retrieve all chat sessions for the authenticated user
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of chat sessions
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/ChatSession'
 *       401:
 *         description: Not authenticated
 *       500:
 *         description: Server error
 */
router.get('/', authenticate, chatController.getChatSessions);

/**
 * @swagger
 * /chats/{sessionId}/messages:
 *   get:
 *     summary: Get chat messages
 *     description: Retrieve all messages in a specific chat session
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the chat session
 *     responses:
 *       200:
 *         description: List of messages
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Message'
 *       401:
 *         description: Not authenticated
 *       404:
 *         description: Chat session not found
 *       500:
 *         description: Server error
 */
router.get('/:sessionId/messages', authenticate, chatController.getChatMessages);

/**
 * @swagger
 * /chats/{sessionId}/messages:
 *   post:
 *     summary: Send a message
 *     description: Send a message in a chat session and get AI response
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the chat session
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - message
 *             properties:
 *               message:
 *                 type: string
 *                 description: Message content
 *               sender:
 *                 type: string
 *                 enum: [user, system]
 *                 default: user
 *                 description: Sender of the message
 *     responses:
 *       200:
 *         description: Message sent successfully with AI response
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     userMessage:
 *                       $ref: '#/components/schemas/Message'
 *                     aiMessage:
 *                       $ref: '#/components/schemas/Message'
 *       401:
 *         description: Not authenticated
 *       404:
 *         description: Chat session not found
 *       500:
 *         description: Server error
 */
router.post('/:sessionId/messages', authenticate, chatController.sendMessage);

/**
 * @swagger
 * /chats/symptom-severity:
 *   post:
 *     summary: Evaluate symptom severity
 *     description: Analyze symptoms and determine their severity level
 *     tags: [Chat, Health]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - symptoms
 *             properties:
 *               symptoms:
 *                 type: string
 *                 description: Description of the symptoms
 *               messageHistory:
 *                 type: array
 *                 items:
 *                   type: object
 *                 description: Optional chat history for context
 *     responses:
 *       200:
 *         description: Symptom severity analysis
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/SymptomSeverity'
 *       401:
 *         description: Not authenticated
 *       500:
 *         description: Server error
 */
router.post('/symptom-severity', authenticate, chatController.evaluateSymptomSeverity);

/**
 * @route   POST /api/chats/assess-symptoms
 * @desc    Assess symptoms and provide structured feedback
 * @access  Private
 */
router.post('/assess-symptoms', authenticate, chatController.assessSymptoms);

/**
 * @route   POST /api/chats/:sessionId/doctor-summary
 * @desc    Generate a summary of a chat session for doctors
 * @access  Private
 */
router.post('/:sessionId/doctor-summary', authenticate, chatController.generateDoctorSummary);

/**
 * @route   POST /api/chats/guided-symptom-collection
 * @desc    Collect symptoms with guided follow-up questions
 * @access  Private
 */
router.post('/guided-symptom-collection', authenticate, chatController.guidedSymptomCollection);

/**
 * @route   POST /api/chats/evaluate-appointment-need
 * @desc    Evaluate if an appointment is needed based on symptoms
 * @access  Private
 */
router.post('/evaluate-appointment-need', authenticate, chatController.evaluateAppointmentNeed);

/**
 * @route   POST /api/chats/schedule-appointment
 * @desc    Schedule a new appointment from the chat
 * @access  Private
 */
router.post('/schedule-appointment', authenticate, chatController.scheduleAppointment);

/**
 * @route   POST /api/chats/create-appointment-from-chat
 * @desc    Create an appointment directly from chat details
 * @access  Private
 */
router.post('/create-appointment-from-chat', authenticate, chatController.createAppointmentFromChat);

/**
 * @route   POST /api/chats/:sessionId/extract-structured-data
 * @desc    Extract structured symptom data from a conversation
 * @access  Private
 */
router.post('/:sessionId/extract-structured-data', authenticate, chatController.extractStructuredData);

/**
 * @route   PATCH /api/symptom-summaries/:id/doctor-notes
 * @desc    Update doctor notes for a symptom summary
 * @access  Private (doctor only)
 */
router.patch('/symptom-summaries/:id/doctor-notes', authenticate, chatController.updateSymptomSummaryNotes);

/**
 * @swagger
 * /api/chats/{sessionId}/follow-up-questions:
 *   get:
 *     summary: Generate follow-up questions based on conversation context
 *     tags: [Chats]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the chat session
 *     responses:
 *       200:
 *         description: Follow-up questions generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     questions:
 *                       type: array
 *                       items:
 *                         type: string
 *                       example: ["How long have you been experiencing these symptoms?", "Have you tried any medications?"]
 *                     metadata:
 *                       type: object
 *                       properties:
 *                         count:
 *                           type: integer
 *                           example: 2
 *                         sessionId:
 *                           type: string
 *                           example: "1234-5678-9012"
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Chat session not found
 *       500:
 *         description: Server error
 */
router.get('/:sessionId/follow-up-questions', authenticate, chatController.generateFollowUpQuestions);

export default router; 