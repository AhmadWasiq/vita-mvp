import AsyncStorage from '@react-native-async-storage/async-storage';
import axios, { AxiosInstance } from 'axios';
import { Platform } from 'react-native';
import { DeviceEventEmitter } from 'react-native';
import Constants from 'expo-constants';
import { getBaseUrl } from './apiClient';
import authApi from './authApi';
import chatApi from './chatApi';
import appointmentsApi from './appointmentsApi';
import userApi from './userApi';
import diagnosticsApi from './diagnosticsApi';
import { convertApiMessageToAppMessage } from './apiUtils';
import type { Message } from './apiUtils';

// Properly configure API URL from environment variables or fallback
let API_BASE_URL: string;

// First try to get from Expo Constants
const envApiUrl = Constants.expoConfig?.extra?.EXPO_PUBLIC_API_URL;

console.log('Environment API URL from Constants:', envApiUrl);

// Format the API URL correctly
if (envApiUrl) {
  // Use the environment variable URL directly (we'll add '/api' in axiosInstance)
  API_BASE_URL = envApiUrl.endsWith('/api') ? envApiUrl.slice(0, -4) : envApiUrl;
  console.log('Using API base URL from environment:', API_BASE_URL);
} 
// Fallback values if environment variable isn't set
else if (__DEV__) {
  // For development environments
  if (Platform.OS === 'android') {
    API_BASE_URL = 'http://10.0.2.2:5000'; // For Android emulator
  } else if (Platform.OS === 'ios') {
    API_BASE_URL = 'http://localhost:5000'; // For iOS simulator
  } else {
    // Use your local network IP for physical devices
    API_BASE_URL = 'http://192.168.1.190:5000'; // For physical devices
  }
  console.log('Using fallback API base URL:', API_BASE_URL);
} else {
  // Production fallback
  API_BASE_URL = 'https://api.vitahealthapp.com';
  console.log('Using production API base URL');
}

// Create Axios instance
const axiosInstance: AxiosInstance = axios.create({
  baseURL: `${API_BASE_URL}/api`,  // Ensure '/api' path is included
  timeout: 30000, // 30 seconds
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Add request interceptor for auth token
axiosInstance.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('authToken');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor for better error handling
axiosInstance.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    // Get the original request config
    const originalRequest = error.config;
    
    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      console.error(`API Error ${error.response.status}: ${error.response.data?.message || 'Unknown error'}`);
      
      // Handle 401 Unauthorized errors (token expired)
      if (error.response.status === 401 && !originalRequest._retry) {
        originalRequest._retry = true;
        
        try {
          // Try to refresh the token (implement your token refresh logic here)
          // const refreshToken = await AsyncStorage.getItem('refreshToken');
          // ... refresh token logic ...
          
          // For now, just redirect to login
          // You might want to implement navigation to login screen here
          await AsyncStorage.removeItem('authToken');
          return Promise.reject(new Error('Authentication expired. Please log in again.'));
        } catch (refreshError) {
          return Promise.reject(refreshError);
        }
      }
      
      return Promise.reject(error);
    } else if (error.request) {
      // The request was made but no response was received
      console.error('Network connection error. No response received.');
      return Promise.reject(new Error('Network connection error. Please check your internet connection and try again.'));
    } else {
      // Something happened in setting up the request that triggered an Error
      console.error('Error setting up request:', error.message);
      return Promise.reject(error);
    }
  }
);

/**
 * Helper function to handle API responses
 */
const handleResponse = async (response: Response) => {
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error || 'An error occurred');
  }
  
  return data;
};

/**
 * Get the authorization header with the JWT token
 */
const getAuthHeader = async () => {
  const token = await AsyncStorage.getItem('authToken');
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
};

/**
 * Helper function to extract main symptom from user message
 */
function extractMainSymptom(text: string): string {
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
 * Get available appointment slots from the API
 * @param severity The severity level of the appointment (urgent, moderate, minor)
 * @param startDate Optional start date in YYYY-MM-DD format
 * @param endDate Optional end date in YYYY-MM-DD format
 */
const getAvailableAppointmentSlots = async (
  severity: string = 'minor',
  startDate?: string,
  endDate?: string
) => {
  try {
    console.log(`Fetching available slots with severity: ${severity}`);
    
    // Build query parameters
    const params = new URLSearchParams();
    params.append('severity', severity);
    
    if (startDate) {
      params.append('startDate', startDate);
    }
    
    if (endDate) {
      params.append('endDate', endDate);
    }
    
    // Get the user's timezone
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    params.append('timezone', timezone);
    
    // Make the API request
    const url = `/appointments/available-slots?${params.toString()}`;
    console.log(`Requesting appointment slots from: ${url}`);
    
    const response = await axiosInstance.get(url);
    
    // No mock data fallback - return exactly what the API returns
    return response;
  } catch (error) {
    console.error('Error fetching appointment slots:', error);
    throw error;
  }
};

/**
 * Request guided symptom collection
 * @param initialSymptoms Initial symptoms description
 * @param conversationHistory Previous messages for context
 * @returns AI response with targeted follow-up questions
 */
const requestGuidedSymptomCollection = async (initialSymptoms: string, conversationHistory: any[] = []) => {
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
};

/**
 * Evaluate if an appointment is needed
 * @param symptoms Comprehensive symptoms description
 * @param conversationHistory Previous messages for context
 * @param severityData Optional severity data from previous assessment
 * @returns Assessment of appointment need
 */
const evaluateAppointmentNeed = async (
  symptoms: string, 
  conversationHistory: any[] = [], 
  severityData: any = null
) => {
  try {
    const response = await axiosInstance.post('/chats/evaluate-appointment-need', { 
      symptoms, 
      conversationHistory,
      severityData
    });
    return response.data;
  } catch (error) {
    console.error('Error evaluating appointment need:', error);
    throw error;
  }
};

/**
 * Evaluate the severity of symptoms
 * @param symptoms Comprehensive symptoms description
 * @returns Assessment of symptom severity including recommendations
 */
const evaluateSymptomSeverity = async (symptoms: string) => {
  try {
    const response = await axiosInstance.post('/chats/evaluate-appointment-need', { symptoms });
    return response.data;
  } catch (error) {
    console.error('Error evaluating symptom severity:', error);
    throw error;
  }
};

/**
 * Test the API connection and diagnostics
 * @returns Connection diagnostic information
 */
const testApiConnection = async () => {
  console.log('=== API CONNECTION DIAGNOSTICS ===');
  console.log(`Current API_BASE_URL: ${API_BASE_URL}`);

  // Test the health endpoint
  console.log('\nTesting health endpoint...');
  try {
    const healthResponse = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });
    
    if (healthResponse.ok) {
      const data = await healthResponse.json();
      console.log('Health endpoint response:', data);
      console.log('✅ Health endpoint is working!');
    } else {
      console.log('❌ Health endpoint returned status:', healthResponse.status);
    }
  } catch (error) {
    console.log('❌ Health endpoint error:', error instanceof Error ? error.message : error);
  }

  // Try all possible IP addresses
  console.log('\nTrying all possible IP addresses...');
  const possibleIPs = [
    'http://localhost:5000/api',
    'http://127.0.0.1:5000/api',
    'http://10.0.2.2:5000/api'
  ];
  
  for (const ip of possibleIPs) {
    try {
      const response = await fetch(`${ip}/health`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });
      
      console.log(`${ip}: ${response.ok ? '✅ Working' : '❌ Not working'} (${response.status})`);
    } catch (error) {
      console.log(`${ip}: ❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  console.log('\nNetwork diagnostics complete.');
  return {
    currentBaseUrl: API_BASE_URL,
    platform: Platform.OS,
    timestamp: new Date().toISOString()
  };
};

/**
 * Test the chat connection
 * @returns Test chat connection status
 */
const testChatConnection = async () => {
  try {
    console.log('Testing chat API connection...');
    const response = await axiosInstance.post('/test-chat', {
      message: 'Test message',
      sessionId: 'test-session'
    });
    
    console.log('Test chat response:', response.data);
    return {
      success: true,
      data: response.data,
      message: 'Successfully connected to test chat endpoint'
    };
  } catch (error) {
    console.error('Test chat connection failed:', error);
    return {
      success: false,
      error,
      message: error instanceof Error ? error.message : 'Unknown error'
    };
  }
};

// Function to assess appointment necessity based on patient text
const assessAppointmentNecessity = async (
  patientText: string,
  includeDemographics: boolean = true,
  includeReasoning: boolean = false
) => {
  try {
    console.log('Assessing appointment necessity based on patient description');
    
    // Prepare demographic information if available
    let patientInfo: Record<string, any> = {};
    
    if (includeDemographics) {
      // Try to get demographic information from storage
      try {
        const profileData = await AsyncStorage.getItem('userProfile');
        if (profileData) {
          const profile = JSON.parse(profileData);
          patientInfo = {
            age: profile.age || undefined,
            gender: profile.gender || undefined,
            isPregnant: profile.isPregnant || undefined
          };
          
          // Only include fields that have values
          Object.keys(patientInfo).forEach(key => {
            if (patientInfo[key] === undefined || patientInfo[key] === null) {
              delete patientInfo[key];
            }
          });
          
          // If no fields remain, set to empty object
          if (Object.keys(patientInfo).length === 0) {
            patientInfo = {};
          }
        }
      } catch (error) {
        console.error('Error loading demographic info from storage:', error);
      }
    }
    
    // Make API request
    // Changed to use the working endpoint based on the logs
    const response = await axiosInstance.post('/chats/evaluate-appointment-need', {
      symptoms: patientText,
      patientInfo,
      includeReasoning,
      detailed: true
    });
    
    return {
      success: true,
      data: response.data
    };
  } catch (error) {
    console.error('Error assessing appointment necessity:', error);
    
    // Handle network errors or API unavailability
    if (axios.isAxiosError(error) && !error.response) {
      DeviceEventEmitter.emit('API_CONNECTIVITY_CHANGE', { isConnected: false });
      return {
        success: false,
        error: 'Network error: Unable to reach the server',
        isNetworkError: true
      };
    }
    
    return {
      success: false,
      error: (error as any).response?.data?.error || 'Error assessing appointment necessity',
      details: (error as any).response?.data?.details || null
    };
  }
};

/**
 * Extract structured symptom data from the conversation
 * @param conversationHistory The full conversation history
 * @returns Structured symptom data extracted from the conversation
 */
const extractStructuredSymptomData = async (conversationHistory: any[] = []) => {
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
    // This will be used until all backend implementations are completed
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
};

// Helper functions for extracting structured data from text
function findChiefComplaint(conversationHistory: any[]): string {
  // Get the first user message as the chief complaint
  const firstUserMessage = conversationHistory.find(msg => 
    msg.sender === 'user' || msg.role === 'user'
  );
  return firstUserMessage ? (firstUserMessage.content || firstUserMessage.text || "Unspecified") : "Unspecified";
}

function determineSeverityFromText(text: string): 'minor' | 'moderate' | 'urgent' {
  const lowerText = text.toLowerCase();
  
  if (lowerText.includes('urgent') || 
      lowerText.includes('emergency') || 
      lowerText.includes('immediate') ||
      lowerText.includes('severe pain')) {
    return 'urgent';
  } else if (lowerText.includes('moderate') || 
             lowerText.includes('concerning') ||
             lowerText.includes('should be evaluated')) {
    return 'moderate';
  } else {
    return 'minor';
  }
}

function extractSymptomsFromText(text: string, conversationHistory: any[]): Array<{name: string, duration: string, severity: string, description: string}> {
  const symptoms: Array<{name: string, duration: string, severity: string, description: string}> = [];
  const commonSymptoms = [
    'pain', 'headache', 'fever', 'cough', 'rash', 'nausea', 
    'vomiting', 'dizziness', 'fatigue', 'tired', 'sore throat',
    'runny nose', 'diarrhea', 'shortness of breath', 'chest pain'
  ];
  
  // Extract from user messages
  for (const msg of conversationHistory) {
    if (msg.sender === 'user' || msg.role === 'user') {
      const content = msg.content || msg.text || '';
      const lowerContent = content.toLowerCase();
      
      for (const symptom of commonSymptoms) {
        if (lowerContent.includes(symptom)) {
          // Check if this symptom is already added
          if (!symptoms.some(s => s.name === symptom)) {
            symptoms.push({
              name: symptom,
              duration: findDurationInText(lowerContent) || "Not specified",
              severity: findSeverityInText(lowerContent) || "Moderate",
              description: content
            });
          }
        }
      }
    }
  }
  
  return symptoms;
}

function findDurationInText(text: string): string | null {
  const durationPatterns = [
    /for\s+(\d+)\s+day(s)?/i,
    /for\s+(\d+)\s+week(s)?/i,
    /for\s+(\d+)\s+month(s)?/i,
    /for\s+(\d+)\s+hour(s)?/i,
    /since\s+(\w+day)/i,
    /started\s+(\w+day)/i,
    /started\s+(\d+)\s+day(s)?/i
  ];
  
  for (const pattern of durationPatterns) {
    const match = text.match(pattern);
    if (match) {
      return match[0];
    }
  }
  
  return null;
}

function findSeverityInText(text: string): string | null {
  if (text.includes('severe') || text.includes('worst') || text.includes('unbearable')) {
    return 'Severe';
  } else if (text.includes('mild') || text.includes('slight')) {
    return 'Mild';
  } else if (text.includes('moderate')) {
    return 'Moderate';
  }
  
  return null;
}

function extractMedicalHistory(text: string, conversationHistory: any[]): string[] {
  const medicalHistoryIndicators = [
    'medical history', 'diagnosed with', 'previous', 'condition', 
    'chronic', 'surgery', 'operation'
  ];
  
  const medicalHistory = [];
  
  // Check AI messages for any references to medical history
  for (const msg of conversationHistory) {
    if (msg.sender === 'ai' || msg.role === 'assistant') {
      const content = msg.content || msg.text || '';
      const lowerContent = content.toLowerCase();
      
      // Look for questions about medical history
      if (medicalHistoryIndicators.some(indicator => lowerContent.includes(indicator))) {
        // Find the next user response, which might contain medical history
        const index = conversationHistory.indexOf(msg);
        if (index >= 0 && index + 1 < conversationHistory.length) {
          const nextMsg = conversationHistory[index + 1];
          if (nextMsg && (nextMsg.sender === 'user' || nextMsg.role === 'user')) {
            const userContent = nextMsg.content || nextMsg.text || '';
            if (userContent.length > 5) {
              medicalHistory.push(userContent);
            }
          }
        }
      }
    }
  }
  
  return medicalHistory;
}

function extractMedications(text: string): string[] {
  const medications = [];
  const medicationIndicators = ['medication', 'medicine', 'drug', 'pill', 'taking'];
  
  const lowerText = text.toLowerCase();
  
  for (const indicator of medicationIndicators) {
    if (lowerText.includes(indicator)) {
      // Try to find sentences with medication references
      const sentences = text.split(/[.!?]+/);
      for (const sentence of sentences) {
        if (sentence.toLowerCase().includes(indicator)) {
          medications.push(sentence.trim());
          break;
        }
      }
    }
  }
  
  return medications;
}

function extractVitalConcerns(text: string): string[] {
  const vitalConcerns = [];
  const concernIndicators = [
    'emergency', 'urgent', 'serious', 'severe', 'immediately', 
    'call 911', 'call emergency', 'go to emergency', 'go to ER', 
    'chest pain', 'difficulty breathing', 'shortness of breath', 
    'severe headache', 'stroke', 'heart attack'
  ];
  
  const lowerText = text.toLowerCase();
  
  for (const indicator of concernIndicators) {
    if (lowerText.includes(indicator)) {
      // Try to find sentences with concern references
      const sentences = text.split(/[.!?]+/);
      for (const sentence of sentences) {
        if (sentence.toLowerCase().includes(indicator)) {
          vitalConcerns.push(sentence.trim());
          break;
        }
      }
    }
  }
  
  return vitalConcerns;
}

function extractRecommendations(text: string): string[] {
  const recommendations = [];
  const recommendationIndicators = [
    'recommend', 'should', 'advised', 'suggest', 'consider',
    'appointment', 'visit', 'see a doctor', 'consult'
  ];
  
  const lowerText = text.toLowerCase();
  
  for (const indicator of recommendationIndicators) {
    if (lowerText.includes(indicator)) {
      // Try to find sentences with recommendation references
      const sentences = text.split(/[.!?]+/);
      for (const sentence of sentences) {
        if (sentence.toLowerCase().includes(indicator)) {
          recommendations.push(sentence.trim());
          break;
        }
      }
    }
  }
  
  if (recommendations.length === 0) {
    recommendations.push("Follow up with healthcare provider if symptoms persist or worsen");
  }
  
  return recommendations;
}

// Determine if an appointment is needed based on symptom data
const determineAppointmentNeed = async (symptomData: any) => {
  try {
    console.log('Determining appointment need from symptom data');
    const response = await axiosInstance.post('/chats/evaluate-appointment-need', {
      symptoms: JSON.stringify(symptomData),
      includeAppointmentRecommendation: true
    });
    return response.data;
  } catch (error) {
    console.error('Error determining appointment need:', error);
    return {
      success: false,
      error: (error as any).response?.data?.error || 'Error determining appointment need',
      details: (error as any).response?.data?.details || null
    };
  }
};

/**
 * Run comprehensive network connectivity tests to diagnose API connection issues
 * This function attempts to connect to multiple possible API endpoints
 * and logs detailed information about each attempt
 */
const testNetworkConnectivity = async () => {
  console.log('=== NETWORK CONNECTIVITY DIAGNOSTICS ===');
  console.log(`Device Platform: ${Platform.OS}`);
  console.log(`Current configured API URL: ${API_BASE_URL}`);
  
  // Possible API URLs to test
  const urlsToTest = [
    // Main configured URL
    API_BASE_URL,
    // Alternative URLs - try with different prefixes
    `${API_BASE_URL}/api/health`,
    `${API_BASE_URL}/health`,
    
    // Test API endpoints
    `${API_BASE_URL}/api/appointments`,
    `${API_BASE_URL}/api/users/profile`,
    `${API_BASE_URL}/api/chats`,
    
    // Common local addresses
    'http://localhost:5000/api/health',
    'http://127.0.0.1:5000/api/health',
    'http://10.0.2.2:5000/api/health',
    
    // IP address on local network - try a few ports
    'http://192.168.1.190:5000/api/health',
    'http://192.168.1.190:3000/api/health',
    'http://192.168.0.1:5000/api/health',
    
    // Test a known public endpoint for general internet connectivity
    'https://jsonplaceholder.typicode.com/todos/1'
  ];
  
  // Test each URL
  const results = [];
  for (const url of urlsToTest) {
    try {
      console.log(`Testing connection to: ${url}`);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
      
      const response = await fetch(url, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      // Get response text for logging
      let responseText = '';
      try {
        responseText = await response.text();
        if (responseText.length > 100) {
          responseText = responseText.substring(0, 100) + '...';
        }
      } catch (err) {
        responseText = 'Could not read response body';
      }
      
      results.push({
        url,
        success: response.ok,
        status: response.status,
        statusText: response.statusText,
        responseText
      });
      
      console.log(`✅ ${url}: ${response.status} ${response.statusText}`);
    } catch (error: any) {
      console.log(`❌ ${url}: Error - ${error.message}`);
      results.push({
        url,
        success: false,
        error: error.message
      });
    }
  }
  
  // Log summary
  console.log('\n=== CONNECTIVITY TEST SUMMARY ===');
  const successfulConnections = results.filter(r => r.success).map(r => r.url);
  console.log(`Successful connections: ${successfulConnections.length}/${urlsToTest.length}`);
  
  if (successfulConnections.length > 0) {
    console.log('Working URLs:');
    successfulConnections.forEach(url => console.log(`- ${url}`));
  } else {
    console.log('No working connections found. Please check network settings.');
  }
  
  return {
    results,
    successCount: successfulConnections.length,
    totalTested: urlsToTest.length,
    platform: Platform.OS,
    configuredApiUrl: API_BASE_URL,
    timestamp: new Date().toISOString()
  };
};

// Add formatSessionId function
function formatSessionId(sessionId: string): string {
  if (!sessionId.startsWith('session-') && !sessionId.startsWith('session_')) {
    return `session-${sessionId}`;
  }
  return sessionId;
}

/**
 * Main API interface that consolidates all API services
 */
interface ApiInterface {
  getBaseUrl: () => string;
  login: (email: string, password: string) => Promise<any>;
  auth: {
    login: (email: string, password: string) => Promise<any>;
    register: (userData: any) => Promise<any>;
    logout: () => Promise<any>;
  };
  chat: {
    getSessions: () => Promise<any>;
    getMessages: (sessionId: string) => Promise<any>;
    sendMessage: (sessionId: string, message: string, messageHistory?: any[], enhancedContext?: string) => Promise<any>;
    assessSymptoms: (symptoms: string) => Promise<any>;
    createSession: (title: string) => Promise<any>;
    generateSummary: (sessionId: string) => Promise<any>;
    scheduleAppointment: (appointmentDate: string, specialistType?: string, symptoms?: string) => Promise<any>;
    createAppointmentFromChat: (appointmentData: any) => Promise<any>;
    extractStructuredData: (conversationHistory: any[]) => Promise<any>;
    evaluateSymptomSeverity: (symptomContext: string) => Promise<any>;
    evaluateAppointmentNeed: (symptoms: string) => Promise<any>;
    saveStructuredSymptomData: (sessionId: string, symptomData: any) => Promise<any>;
    requestGuidedSymptomCollection: (initialSymptoms: string, conversationHistory?: any[]) => Promise<any>;
    determineConversationStage: (conversationHistory: any[]) => Promise<any>;
    checkInfoCompleteness: (conversationHistory: any[]) => Promise<any>;
  };
  appointments: {
    getAll: () => Promise<any>;
    getById: (id: string) => Promise<any>;
    create: (appointmentData: any) => Promise<any>;
    cancel: (id: string) => Promise<any>;
    update: (id: string, data: any) => Promise<any>;
    getAvailableSlots: (severity?: string, startDate?: string, endDate?: string) => Promise<any>;
    createFromChat: (appointmentData: any) => Promise<any>;
  };
  user: {
    getProfile: () => Promise<any>;
    updateProfile: (profileData: any) => Promise<any>;
    getDoctors: () => Promise<any>;
    getDoctorById: (id: string) => Promise<any>;
    sendSymptomDataToDoctor: (sessionId: string, symptomData: any) => Promise<any>;
  };
  appointmentNecessityService: {
    assessAppointmentNecessity: (conversationHistory: any[], symptomData?: any, options?: any) => Promise<any>;
  };
  requestGuidedSymptomCollection: (initialSymptoms: string, conversationHistory?: any[]) => Promise<any>;
  determineConversationStage: (conversationHistory: any[]) => Promise<any>;
  checkInfoCompleteness: (conversationHistory: any[]) => Promise<any>;
  sendSymptomDataToDoctor: (sessionId: string, symptomData: any) => Promise<any>;
  testApiConnection: () => Promise<any>;
  testChatConnection: () => Promise<any>;
  assessAppointmentNecessity: (patientText: string, includeDemographics?: boolean, includeReasoning?: boolean) => Promise<any>;
  extractStructuredSymptomData: (conversationHistory: any[]) => Promise<any>;
  determineAppointmentNeed: (symptomData: any) => Promise<any>;
  testNetworkConnectivity: () => Promise<any>;
}

/**
 * Unified API interface that combines all API modules
 */
const api = {
  // Base URL getter
  getBaseUrl,

  // Auth
  login: authApi.login,
  auth: authApi,

  // Chat
  chat: {
    ...chatApi,
    assessSymptoms: async (symptoms: string) => {
      // Forward to evaluate appointment need for backward compatibility
      return chatApi.evaluateAppointmentNeed(symptoms);
    },
    createAppointmentFromChat: appointmentsApi.createFromChat,
    scheduleAppointment: async (appointmentDate: string, specialistType?: string, symptoms?: string) => {
      return appointmentsApi.create({
        date: appointmentDate,
        specialistType,
        symptoms
      });
    },
    requestGuidedSymptomCollection: chatApi.requestGuidedSymptomCollection
  },

  // Appointments
  appointments: appointmentsApi,

  // User
  user: userApi,

  // Diagnostics
  testApiConnection: diagnosticsApi.testApiConnection,
  testChatConnection: diagnosticsApi.testChatConnection,
  testNetworkConnectivity: diagnosticsApi.testNetworkConnectivity,

  // Symptom assessment services
  appointmentNecessityService: {
    assessAppointmentNecessity: async (conversationHistory: any[], symptomData?: any, options?: any) => {
      try {
        const result = await chatApi.evaluateAppointmentNeed(
          JSON.stringify(symptomData || conversationHistory)
        );
        return result;
      } catch (error) {
        console.error('Error assessing appointment necessity:', error);
      return {
          success: false,
          error: 'Failed to assess appointment need'
      };
    }
  },
  },

  // Root-level methods to fix errors
  requestGuidedSymptomCollection: chatApi.requestGuidedSymptomCollection,
  determineConversationStage: chatApi.determineConversationStage,
  checkInfoCompleteness: chatApi.checkInfoCompleteness,
  sendSymptomDataToDoctor: userApi.sendSymptomDataToDoctor,
  
  // Convenience methods that map to their module equivalents
  assessAppointmentNecessity: async (patientText: string, includeDemographics?: boolean, includeReasoning?: boolean) => {
    return chatApi.evaluateAppointmentNeed(patientText);
  },

  extractStructuredSymptomData: chatApi.extractStructuredData,
  
  determineAppointmentNeed: async (symptomData: any) => {
    return chatApi.evaluateAppointmentNeed(JSON.stringify(symptomData));
  }
} as ApiInterface;

export type { Message };
export { convertApiMessageToAppMessage };
export default api;
