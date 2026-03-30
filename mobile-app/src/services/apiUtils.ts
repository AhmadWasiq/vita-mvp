import { DeviceEventEmitter } from 'react-native';

/**
 * Helper function to handle API responses
 */
export const handleResponse = async (response: Response) => {
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error || 'An error occurred');
  }
  
  return data;
};

/**
 * Helper function to extract main symptom from user message
 */
export function extractMainSymptom(text: string): string {
  const symptoms = [
    'headache', 'pain', 'fever', 'cough', 'rash', 'nausea', 
    'vomiting', 'dizziness', 'fatigue', 'tired', 'sore throat',
    'runny nose', 'diarrhea', 'shortness of breath', 'chest pain',
    'migraine', 'ache', 'sore', 'discomfort', 'burning', 'swelling',
    'insomnia', 'anxiety', 'depression', 'palpitations', 'numbness',
    'tingling', 'weakness', 'tremor', 'vertigo', 'blurry vision'
  ];
  
  const lowerText = text.toLowerCase();
  const found = symptoms.find(symptom => lowerText.includes(symptom));
  
  return found ? found : 'Unspecified symptom';
}

/**
 * Format session ID to ensure consistency
 */
export function formatSessionId(sessionId: string): string {
  if (!sessionId.startsWith('session-') && !sessionId.startsWith('session_')) {
    return `session-${sessionId}`;
  }
  return sessionId;
}

/**
 * Message interface for chat messages
 */
export interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant' | 'system';
  createdAt?: string;
  sessionId?: string;
  timestamp?: Date | string;
  metadata?: any;
}

/**
 * Converts API message format to app Message format
 * Handles different API response formats for compatibility
 */
export function convertApiMessageToAppMessage(apiMessage: any): Message {
  // If it's already in the right format
  if (apiMessage.content && apiMessage.role) {
    return {
      id: apiMessage.id || `msg-${Date.now()}`,
      content: apiMessage.content,
      role: apiMessage.role,
      timestamp: apiMessage.createdAt || apiMessage.timestamp || new Date(),
      metadata: apiMessage.metadata || {}
    };
  }
  
  // Handle old format where message has 'text' and 'sender'
  if (apiMessage.text || apiMessage.sender) {
    return {
      id: apiMessage.id || `msg-${Date.now()}`,
      content: apiMessage.text || apiMessage.content || '',
      role: apiMessage.sender === 'user' ? 'user' : 
            apiMessage.sender === 'ai' ? 'assistant' : 'system',
      timestamp: apiMessage.createdAt || apiMessage.timestamp || new Date(),
      metadata: apiMessage.metadata || {}
    };
  }
  
  // Default fallback
  return {
    id: apiMessage.id || `msg-${Date.now()}`,
    content: typeof apiMessage === 'string' ? apiMessage : JSON.stringify(apiMessage),
    role: 'system',
    timestamp: new Date(),
    metadata: {}
  };
}

/**
 * Emit an API connectivity change event
 */
export function emitApiConnectivityChange(isConnected: boolean): void {
  DeviceEventEmitter.emit('API_CONNECTIVITY_CHANGE', { isConnected });
}

/**
 * Map API severity to appointment urgency level
 */
export function mapSeverityToUrgency(severity: string): 'urgent' | 'moderate' | 'minor' {
  switch (severity.toLowerCase()) {
    case 'high':
    case 'severe':
      return 'urgent';
    case 'medium':
    case 'moderate':
      return 'moderate';
    case 'low':
    case 'mild':
    case 'minor':
    default:
      return 'minor';
  }
} 