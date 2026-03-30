import { createLogger } from '../utils/logger';
import conversationMemory, { MemoryPriority } from '../utils/conversationMemory';
import * as openaiService from './openaiService';

const logger = createLogger('conversationMemoryService');

/**
 * Interface for the enhanced message format
 */
interface EnhancedMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  importance?: 'critical' | 'high' | 'medium' | 'low';
  timestamp?: string;
}

/**
 * Process a user message and enrich it with memory context
 */
export async function processMessageWithMemory(
  userMessage: string,
  messageHistory: any[] = [],
  sessionId: string
): Promise<any> {
  try {
    logger.info(`Processing message with memory for session ${sessionId}`);
    
    if (!userMessage || userMessage.trim() === '') {
      logger.warn('Received empty message');
      return {
        success: false,
        error: 'Message content cannot be empty'
      };
    }
    
    // Add the user message to memory
    await conversationMemory.addMemoryItem(userMessage);
    
    // Get the context from memory to enhance the message
    const memoryContext = conversationMemory.getContextForAI();
    
    logger.info('Memory context generated', {
      contextLength: memoryContext.length,
      messageLength: userMessage.length,
      historyLength: messageHistory.length
    });
    
    // Process the message with the OpenAI service
    const result = await openaiService.processMessage(
      userMessage,
      messageHistory,
      memoryContext
    );
    
    // Log detailed information about the result
    logger.info('OpenAI service response', {
      success: result.success,
      messageLength: result.message?.length || 0,
      errorMessage: result.error || null
    });
    
    // If successful, add the AI response to memory as well
    if (result.success && result.message) {
      await conversationMemory.addMemoryItem(result.message);
    } else {
      logger.error('Failed to get valid response from OpenAI service', {
        error: result.error
      });
      return {
        success: false,
        error: result.error || 'Failed to process message with AI service'
      };
    }
    
    // Add memory metadata to the result
    const enhancedResult = {
      ...result,
      memoryMetadata: {
        summary: conversationMemory.getMemorySummary(),
        readingLevel: conversationMemory.getUserReadingLevel()
      }
    };
    
    return enhancedResult;
  } catch (error: any) {
    logger.error('Error in conversation memory service:', error);
    return {
      success: false,
      error: error.message || 'An unexpected error occurred processing the message',
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    };
  }
}

/**
 * Filter and prioritize message history based on importance
 */
export function optimizeMessageHistory(messages: any[]): EnhancedMessage[] {
  // Convert standard message format to enhanced format
  const enhancedMessages: EnhancedMessage[] = messages.map(msg => ({
    role: msg.role || (msg.sender === 'user' ? 'user' : 'assistant'),
    content: msg.content || msg.messageText || '',
    importance: 'medium', // Default importance
    timestamp: msg.timestamp || msg.createdAt
  }));
  
  // For very long conversations, keep only the most important parts
  if (enhancedMessages.length > 15) {
    // Always keep the first 2 messages (context establishment)
    const initialMessages = enhancedMessages.slice(0, 2);
    
    // Always keep the last 5 messages (recent context)
    const recentMessages = enhancedMessages.slice(-5);
    
    // For the middle section, keep only high importance messages
    const middleMessages = enhancedMessages.slice(2, enhancedMessages.length - 5)
      .filter(msg => msg.importance === 'critical' || msg.importance === 'high');
    
    // Return the optimized history
    return [...initialMessages, ...middleMessages, ...recentMessages];
  }
  
  return enhancedMessages;
}

/**
 * Generate follow-up questions based on conversation context
 */
export async function generateFollowUpQuestions(sessionId: string): Promise<string[]> {
  try {
    logger.info(`Generating follow-up questions for session ${sessionId}`);
    
    // Get basic follow-up questions from memory
    const basicQuestions = conversationMemory.generateFollowUpQuestions();
    
    // If we have adequate questions from memory, return those
    if (basicQuestions.length >= 2) {
      return basicQuestions;
    }
    
    // Otherwise, use AI to generate more targeted questions
    const memoryContext = conversationMemory.getContextForAI();
    const memorySummary = conversationMemory.getMemorySummary();
    
    const prompt = `
      Based on the following patient information, generate 1-2 focused follow-up questions:
      
      ${memoryContext}
      
      Generate questions that:
      1. Are specific to the patient's main complaint
      2. Help gather more detailed medical information
      3. Are concise and easy to understand
      4. Only ask ONE thing per question
    `;
    
    const result = await openaiService.generateCompletion(prompt, {
      temperature: 0.7,
      max_tokens: 150
    });
    
    if (result && result.text) {
      // Parse out the questions (typically numbered or bulleted)
      const questions = result.text
        .split(/\n+/)
        .filter(line => line.trim().match(/^[•\-\d\.\)\*]\s+/)) // Lines starting with bullet, number, etc.
        .map(line => line.replace(/^[•\-\d\.\)\*]\s+/, '').trim()) // Remove the bullet/number
        .filter(q => q.length > 0 && q.endsWith('?')); // Ensure it's a question
      
      if (questions.length > 0) {
        return questions;
      }
    }
    
    // Fallback to basic questions if AI generation fails
    return basicQuestions.length > 0 ? basicQuestions : [
      "Can you tell me more about your symptoms?",
      "When did you first notice this issue?"
    ];
  } catch (error: any) {
    logger.error('Error generating follow-up questions:', error);
    return [
      "Can you tell me more about that?",
      "How long have you experienced these symptoms?"
    ];
  }
}

/**
 * Analyze user message to detect reading and comprehension level
 */
export async function analyzeUserReadingLevel(userMessage: string, messageHistory: any[]): Promise<string> {
  try {
    // Simple text complexity analysis
    // In a real implementation, this would use more sophisticated NLP
    
    // Calculate average word length
    const words = userMessage.split(/\s+/).filter(w => w.length > 0);
    const avgWordLength = words.reduce((sum, word) => sum + word.length, 0) / (words.length || 1);
    
    // Calculate average sentence length
    const sentences = userMessage.split(/[.!?]+/).filter(s => s.length > 0);
    const avgSentenceLength = words.length / (sentences.length || 1);
    
    // Use these metrics to roughly estimate reading level
    if (avgWordLength > 6 && avgSentenceLength > 15) {
      conversationMemory.setUserReadingLevel('advanced');
      return 'advanced';
    } else if (avgWordLength > 4.5 && avgSentenceLength > 10) {
      conversationMemory.setUserReadingLevel('intermediate');
      return 'intermediate';
    } else {
      conversationMemory.setUserReadingLevel('basic');
      return 'basic';
    }
  } catch (error: any) {
    logger.error('Error analyzing user reading level:', error);
    return 'intermediate'; // Default fallback
  }
}

/**
 * Adapt response complexity based on detected reading level
 */
export async function adaptResponseComplexity(aiResponse: string, readingLevel: string): Promise<string> {
  try {
    // If the reading level is already 'intermediate' or 'advanced', and the response is short,
    // we can return it as-is to save on API calls
    if ((readingLevel === 'intermediate' || readingLevel === 'advanced') && 
        aiResponse.length < 50 && 
        !aiResponse.includes('however') && 
        !aiResponse.includes('nevertheless')) {
      return aiResponse;
    }
    
    // For basic reading level or longer responses, simplify
    const simplificationPrompt = `
      You're a healthcare AI simplifying language for patients.
      
      Original text: "${aiResponse}"
      
      Reading level needed: ${readingLevel === 'basic' ? 'Very simple, elementary school level' : 
                             readingLevel === 'intermediate' ? 'Middle school level' : 
                             'High school level'}
      
      IMPORTANT GUIDELINES:
      1. Keep the response EXTREMELY concise (maximum 25 words total)
      2. Use simple words and short sentences
      3. Ask only ONE question per message - never multiple questions
      4. Make the tone warm, empathic and reassuring
      5. If there are multiple questions in the original text, keep ONLY ONE question
      6. Maintain the same medical meaning but simplify the language
      7. Add a brief empathic element if the patient described discomfort or worry
      
      Rewrite the text to be more appropriate for this reading level while keeping it concise and direct.
      If the original includes multiple questions, remove all but the most important one.
    `;
    
    // Call OpenAI to simplify the text
    const completion = await openaiService.generateCompletion(simplificationPrompt, {
      temperature: 0.3,
      max_tokens: 65, // Limit token generation to enforce brevity
      model: 'gpt-4o'
    });
    
    return completion.text || aiResponse;
  } catch (error: any) {
    logger.error('Error adapting response complexity:', error);
    return aiResponse; // Return original response on error
  }
}

/**
 * Process a complete user interaction with memory integration
 */
export async function handleUserInteraction(
  userMessage: string,
  messageHistory: any[] = [],
  sessionId: string
): Promise<any> {
  try {
    logger.info(`Handling user interaction for session ${sessionId}`, {
      messageLength: userMessage?.length || 0,
      historyItems: messageHistory?.length || 0
    });
    
    if (!userMessage || userMessage.trim() === '') {
      logger.warn('Received empty message for interaction');
      return {
        success: false,
        error: 'Message content cannot be empty'
      };
    }
    
    // Step 1: Analyze user reading level
    let readingLevel = 'intermediate'; // Default
    try {
      readingLevel = await analyzeUserReadingLevel(userMessage, messageHistory);
      logger.info(`Detected reading level: ${readingLevel}`);
    } catch (readingLevelError) {
      logger.error('Error analyzing reading level:', readingLevelError);
      // Continue with default reading level
    }
    
    // Step 2: Process message with memory context
    const processedResult = await processMessageWithMemory(userMessage, messageHistory, sessionId);
    
    if (!processedResult.success) {
      logger.error('Error in message processing:', processedResult.error);
      return processedResult; // Return error if processing failed
    }
    
    // Step 3: Adapt response based on reading level
    let adaptedMessage = processedResult.message;
    try {
      adaptedMessage = await adaptResponseComplexity(
        processedResult.message,
        readingLevel
      );
    } catch (adaptError) {
      logger.error('Error adapting response complexity:', adaptError);
      // Continue with original message if adaptation fails
    }
    
    // Step 4: Generate follow-up questions (for potential use by the UI)
    let followUpQuestions: string[] = [];
    try {
      followUpQuestions = await generateFollowUpQuestions(sessionId);
    } catch (questionError) {
      logger.error('Error generating follow-up questions:', questionError);
      // Continue without follow-up questions if generation fails
    }
    
    // Return the complete result
    return {
      ...processedResult,
      message: adaptedMessage, // Replace with adapted message
      memoryMetadata: {
        ...processedResult.memoryMetadata,
        followUpQuestions
      }
    };
  } catch (error: any) {
    logger.error('Error in user interaction handler:', error);
    return {
      success: false,
      error: error.message || 'An unexpected error occurred during processing',
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    };
  }
} 