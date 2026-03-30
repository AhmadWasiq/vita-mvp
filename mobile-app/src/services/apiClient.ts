import AsyncStorage from '@react-native-async-storage/async-storage';
import axios, { AxiosInstance } from 'axios';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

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

export const getBaseUrl = () => API_BASE_URL;

export default axiosInstance; 