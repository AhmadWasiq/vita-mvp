import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Alert, Platform, DeviceEventEmitter } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Animated } from 'react-native';
import api from '../services/api';
import memoryService from '../services/memory';
import { useFocusEffect } from '@react-navigation/native';

// Message interface
export interface Message {
  id?: string;
  content: string;
  role: 'user' | 'assistant' | 'system';
  status?: 'sending' | 'sent' | 'error';
  timestamp: Date | string;
  metadata?: any;
}

// AI Message metadata interface
export interface AIModelMetadata {
  intent?: string;
  modelUsed?: string;
  confidence?: number;
  isDebug?: boolean;
  isError?: boolean;
  isActionable?: boolean;
  actionType?: string;
  isPressed?: boolean;
  symptomData?: StructuredSymptomData;
  isSymptomAnalysis?: boolean;
  [key: string]: any;
}

// Structured data from symptom analysis
export interface StructuredSymptomData {
  chiefComplaint: string;
  symptoms: Array<{
    name: string;
    duration: string;
    severity: string;
    description?: string;
  }>;
  severity: 'minor' | 'moderate' | 'urgent';
  medicalHistory: string[];
  medications: string[];
  vitalConcerns: string[];
  assessmentSummary: string;
  recommendedActions: string[];
  recommendedSpecialist?: string;
}

// State for conversation
export type ConversationState = 
  | 'initial' 
  | 'symptom_collection' 
  | 'followup' 
  | 'severity_assessment' 
  | 'recommendation' 
  | 'completion';

/**
 * Custom hook for managing chat messages and state
 */
export const useChatMessages = (initialSessionId?: string) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(initialSessionId || null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [symptomData, setSymptomData] = useState<StructuredSymptomData | null>(null);
  const [hasCollectedSymptoms, setHasCollectedSymptoms] = useState<boolean>(false);
  const [waitingForSymptomAnalysis, setWaitingForSymptomAnalysis] = useState<boolean>(false);
  const [hasAskedInitialQuestion, setHasAskedInitialQuestion] = useState<boolean>(false);
  const [symptomFollowUpQuestions, setSymptomFollowUpQuestions] = useState<string[]>([]);
  const [conversationState, setConversationState] = useState<ConversationState>('initial');

  // Fetch chat history when component mounts or sessionId changes
  useFocusEffect(
    useCallback(() => {
      const loadChatData = async () => {
      if (sessionId) {
          await fetchChatHistory(sessionId);
      } else {
          const newSessionId = await initializeChat();
          if (newSessionId) {
            // Set a small delay before sending welcome message to avoid race conditions
            setTimeout(() => {
              sendWelcomeMessage();
            }, 1000);
          }
        }
      };
      
      loadChatData();
    }, [sessionId])
  );

  // When component mounts, check if we need to ask the initial question
  useEffect(() => {
    if (!hasAskedInitialQuestion && sessionId && messages.length === 0) {
      setHasAskedInitialQuestion(true);
      // Small delay to ensure session is fully established
      setTimeout(() => {
      sendWelcomeMessage();
      }, 500);
    }
  }, [hasAskedInitialQuestion, sessionId, messages.length]);

  // Send a message to the AI
  const sendMessage = async (text: string, isSystemInitiated: boolean = false) => {
    if (!text.trim() && !isSystemInitiated) return;
    
    try {
      // Add optimistic user message
      const userMessage: Message = {
        id: generateUUID(),
        content: text,
        role: 'user',
        status: 'sending',
        timestamp: new Date()
      };
      
      // Only add user message if it's not system-initiated
      // System-initiated messages are for things like "Hi" at the start
      // where we don't want to show the user sending it
      if (!isSystemInitiated) {
        console.log('Adding user message to UI:', userMessage.content);
        setMessages(prevMessages => [...prevMessages, userMessage]);
      }
      
      setIsLoading(true);
      setError(null);
      
      // Create a new session if needed and ensure we have a valid sessionId
      let currentSessionId = sessionId;
      if (!currentSessionId) {
        console.log('No session ID, creating a new chat session');
        const sessionResult = await initializeChat();
        if (!sessionResult) {
          throw new Error('Failed to create a chat session');
        }
        currentSessionId = sessionResult;
      }
      
      // Ensure we now have a valid sessionId before proceeding
      if (!currentSessionId) {
        throw new Error('Unable to establish a valid chat session');
      }
      
      // Prepare for symptom analysis if message contains relevant keywords
      if (containsSymptomKeywords(text) && 
          !waitingForSymptomAnalysis && 
          !hasCollectedSymptoms) {
        console.log('Message contains symptom keywords, will attempt analysis after response');
        setWaitingForSymptomAnalysis(true);
      }
      
      // Send actual message to API with the confirmed sessionId
      console.log(`Sending message to API for session ${currentSessionId}`);
      const response = await api.chat.sendMessage(currentSessionId, text);
      
      if (response.success) {
        console.log('API message send successful:', response.success);
        
        // Update user message to sent status
        if (!isSystemInitiated) {
          setMessages(prevMessages => 
            prevMessages.map(msg => 
              msg.id === userMessage.id 
                ? { ...msg, status: 'sent' } 
                : msg
            )
          );
        }
        
        // Add the AI response to messages
        const aiResponseText = response.response || response.aiMessage || '';
        console.log('AI response text:', aiResponseText);
        
        // Choose appropriate fallback message based on context
        let fallbackMessage = "I'm here to help with your health questions. How can I assist you today?";
        
        // If we're in a symptom collection flow, use a more specific fallback
        if (conversationState === 'symptom_collection' || waitingForSymptomAnalysis) {
          fallbackMessage = "Could you tell me more about your symptoms? When did they start and how severe are they?";
        } else if (conversationState === 'severity_assessment') {
          fallbackMessage = "Based on what you've told me, I'm assessing the severity of your symptoms. Can you provide any additional details?";
        } else if (conversationState === 'recommendation') {
          fallbackMessage = "Based on what you've shared, I recommend monitoring your symptoms and contacting a healthcare provider if they worsen.";
        }
        
        const aiMessage: Message = {
          id: generateUUID(),
          content: aiResponseText || fallbackMessage,
          role: 'assistant',
          timestamp: new Date(),
          metadata: {
            modelUsed: 'OpenAI', // Always use 'OpenAI' as the model name
            isError: !aiResponseText // Mark as error if we got an empty response
          }
        };
        
        // Log the complete AI message object for debugging
        console.log('Adding AI message to state:', JSON.stringify({
          id: aiMessage.id,
          contentLength: aiMessage.content.length,
          content: aiMessage.content.substring(0, 50) + (aiMessage.content.length > 50 ? '...' : ''),
          role: aiMessage.role,
          metadata: aiMessage.metadata
        }));
        
        setMessages(prevMessages => [...prevMessages, aiMessage]);
        
        // Check if we should analyze symptoms after this message
        if (waitingForSymptomAnalysis && 
            !isSystemInitiated && 
            messages.length >= 5 && // Require more messages for reliable analysis 
            !hasCollectedSymptoms) {
          console.log('Checking if we can extract symptom data');
          
          try {
            // Wait a moment to allow state updates to propagate
            setTimeout(() => {
              extractSymptomData();
            }, 1000); // Increased delay for more stability
          } catch (analysisError) {
            console.error('Error in symptom analysis:', analysisError);
          }
        }
        
        // Update conversation stage based on content
        updateConversationStage();
      } else {
        console.error('Error sending message to API:', response);
        
        // Update user message to error status
        if (!isSystemInitiated) {
          setMessages(prevMessages => 
            prevMessages.map(msg => 
              msg.id === userMessage.id 
                ? { ...msg, status: 'error' } 
                : msg
            )
          );
        }
        
        // Add error message
        const errorMessage = response.error || 'Failed to get response from the AI';
        setError(errorMessage);
        
        // Add error message from AI
        const aiErrorMessage: Message = {
          id: generateUUID(),
          content: "I'm sorry, I'm having trouble processing your message. Please try again later.",
          role: 'assistant',
          timestamp: new Date(),
          metadata: { isError: true }
        };
        
        setMessages(prevMessages => [...prevMessages, aiErrorMessage]);
      }
    } catch (err: any) {
      console.error('Error in sendMessage:', err);
      
      // Update error state
      setError(err.message || 'An unexpected error occurred');
      
      // Only update user message error status if it's not a system message
      if (!isSystemInitiated) {
        setMessages(prevMessages => 
          prevMessages.map(msg => 
            msg.content === text 
              ? { ...msg, status: 'error' } 
              : msg
          )
        );
      }
      
      // Add error message from AI
      const aiErrorMessage: Message = {
        id: generateUUID(),
        content: "I'm sorry, I encountered an error while processing your message. Please try again.",
        role: 'assistant',
        timestamp: new Date(),
        metadata: { isError: true }
      };
      
      setMessages(prevMessages => [...prevMessages, aiErrorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // Initialize a new chat session and return the sessionId
  const initializeChat = async (): Promise<string | null> => {
    try {
      setIsLoading(true);
      setError(null);
      console.log('Creating new chat session');
      const result = await api.chat.createSession("New chat session");
      
      console.log('Session creation result:', JSON.stringify(result));
      
      // Extract session ID from various possible formats
      const newSessionId = result.sessionId || 
                          result.data?.sessionId || 
                          result.data?.id ||
                          (result.data && typeof result.data === 'object' ? result.data.id : null);
      
      if (result && result.success && newSessionId) {
        console.log('New session created with ID:', newSessionId);
        setSessionId(newSessionId);
        return newSessionId;
      } else {
        console.error('Failed to create chat session', result);
        console.log('Response structure:', JSON.stringify({
          hasData: !!result?.data,
          dataKeys: result?.data ? Object.keys(result.data) : [],
          success: result?.success,
          sessionId: result?.sessionId,
        }));
        
        setError('Failed to create chat session');
        
        // If we have success but can't find a session ID, create one locally
        if (result && result.success) {
          const fallbackSessionId = `fallback-${Date.now()}`;
          console.log('Creating fallback session ID:', fallbackSessionId);
          setSessionId(fallbackSessionId);
          return fallbackSessionId;
        }
      }
      return null;
    } catch (err: any) {
      console.error('Error creating chat session:', err);
      setError(err.message || 'An unexpected error occurred');
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch the chat history for a session
  const fetchChatHistory = async (chatSessionId: string) => {
    try {
      setIsLoading(true);
      setError(null);
      
      console.log(`Attempt 1: Getting messages from /chats/${chatSessionId}/messages`);
      const result = await api.chat.getMessages(chatSessionId);
      
      if (result.success) {
        console.log('Messages retrieved successfully with /chats/{sessionId}/messages');
        // Process messages - handle different API response formats
        let retrievedMessages: Message[] = [];
        
        if (result.data && Array.isArray(result.data)) {
          retrievedMessages = result.data.map((msg: any) => {
            return {
              id: msg.id || generateUUID(),
              content: msg.content || msg.text || '',
              role: msg.role || (msg.sender === 'user' ? 'user' : 'assistant'),
              timestamp: msg.timestamp || new Date(),
              metadata: msg.metadata || {}
            };
          });
        }
        
        setMessages(retrievedMessages);
        console.log(`Retrieved ${retrievedMessages.length} messages for session ${chatSessionId}`);
        
        // Extract symptom data if available in the messages
        if (retrievedMessages.length > 0) {
          // Check if we have symptom data in any message metadata
          for (const msg of retrievedMessages) {
            if (msg.metadata && msg.metadata.symptomData) {
              console.log('Found symptom data in message metadata');
              setSymptomData(msg.metadata.symptomData);
              setHasCollectedSymptoms(true);
              break;
            }
          }
          
          // If no symptom data in metadata, try to extract from conversation
          if (!hasCollectedSymptoms && retrievedMessages.length >= 8) {
            console.log('No symptom data found in metadata, attempting extraction');
            extractSymptomData();
          }
        }
      } else {
        console.error('Failed to fetch messages for session', result);
        setError('Failed to fetch messages');
      }
    } catch (err: any) {
      console.error('Error retrieving chat history:', err);
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  // Send a welcome message to start the conversation
  const sendWelcomeMessage = async () => {
    // Don't need to send welcome message if user is restored from history
    if (messages && messages.length > 0) {
      console.log('Chat has existing messages, not sending welcome');
      return;
    }
    
    try {
      await sendMessage("Hi", true);
    } catch (error) {
      console.error('Error sending welcome message:', error);
    }
  };

  // Extract structured symptom data from the conversation
  const extractSymptomData = async () => {
    console.log('Extracting structured symptom data from conversation');
    try {
      setIsLoading(true);
      
      // Convert messages to the format expected by the API
      const messageHistory = messages.map(msg => ({
        sender: msg.role === 'user' ? 'user' : 'ai',
        text: msg.content
      }));
      
      // Call the symptom data extraction API
      const extractedData = await api.extractStructuredSymptomData(messageHistory);
      
      if (extractedData && extractedData.structuredSummary) {
        console.log('Successfully extracted symptom data:', extractedData.structuredSummary);
        setSymptomData(extractedData.structuredSummary);
        setHasCollectedSymptoms(true);
        
        // Send the symptom data to the API for storage
        try {
          await api.sendSymptomDataToDoctor(sessionId!, extractedData.structuredSummary);
          console.log('Successfully sent symptom data to doctor');
        } catch (sendError) {
          console.error('Error sending symptom data to doctor:', sendError);
        }
      }
    } catch (error) {
      console.error('Error extracting symptom data:', error);
    } finally {
      setWaitingForSymptomAnalysis(false);
      setIsLoading(false);
    }
  };

  // Clear the current session
  const clearSession = () => {
    setSessionId(null);
    setMessages([]);
    setSymptomData(null);
    setHasCollectedSymptoms(false);
    setWaitingForSymptomAnalysis(false);
    setHasAskedInitialQuestion(false);
    setError(null);
    setConversationState('initial');
  };

  // Reset UI states related to appointments and symptom display
  const resetUIStates = () => {
    setWaitingForSymptomAnalysis(false);
  };

  // Update the conversation stage based on the current conversation
  const updateConversationStage = async () => {
    try {
      if (messages.length < 4) return;
      
      // Convert messages to the format expected by the API
      const messageHistory = messages.map(msg => ({
        sender: msg.role === 'user' ? 'user' : 'ai',
        text: msg.content
      }));
      
      // Determine what stage we're in
      const stageResult = await api.determineConversationStage(messageHistory);
      
      if (stageResult && stageResult.stage) {
        switch (stageResult.stage) {
          case 'initial':
            setConversationState('initial');
            break;
          case 'followup':
            setConversationState('symptom_collection');
            break;
          case 'assessment':
            setConversationState('severity_assessment');
            break;
          case 'recommendation':
            setConversationState('recommendation');
            
            // If we reach recommendation stage but don't have symptom data,
            // try to extract it
            if (!hasCollectedSymptoms) {
              extractSymptomData();
            }
            break;
          default:
            // Keep current state
            break;
        }
      }
    } catch (error) {
      console.error('Error updating conversation stage:', error);
    }
  };

  // Check if a message contains symptom-related keywords
  const containsSymptomKeywords = (text: string): boolean => {
    const keywords = [
      'pain', 'ache', 'discomfort', 'hurt', 'sore',
      'fever', 'temperature', 'hot', 'cold', 'chill',
      'headache', 'migraine', 'nausea', 'vomit', 'dizzy',
      'cough', 'breathe', 'breathing', 'short of breath',
      'rash', 'itch', 'swelling', 'swollen',
      'tired', 'fatigue', 'exhausted', 'weak',
      'anxious', 'anxiety', 'worry', 'stress', 'depress'
    ];
    
    return keywords.some(keyword => 
      text.toLowerCase().includes(keyword.toLowerCase()));
  };

  return {
    messages,
    sessionId,
    isLoading,
    error,
    symptomData,
    hasCollectedSymptoms,
    symptomFollowUpQuestions,
    conversationState,
    sendMessage,
    clearSession,
    resetUIStates,
    extractSymptomData
  };
};

// Helper function to generate a UUID
const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

export default useChatMessages; 