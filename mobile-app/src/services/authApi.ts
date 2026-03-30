import AsyncStorage from '@react-native-async-storage/async-storage';
import axiosInstance from './apiClient';

/**
 * Authentication API service
 */
const authApi = {
  /**
   * Log in a user
   * @param email User email
   * @param password User password
   * @returns Login response data
   */
  login: async (email: string, password: string) => {
    try {
      console.log(`Attempting login for user: ${email}`);
      const response = await axiosInstance.post('/auth/login', { email, password });
      
      // Ensure the token is properly stored
      if (response.data.success && response.data.token) {
        console.log('Login successful, storing auth token');
        await AsyncStorage.setItem('authToken', response.data.token);
        await AsyncStorage.setItem('userId', response.data.data?.id || '');
        await AsyncStorage.setItem('userRole', response.data.data?.role || 'patient');
        
        // Remove any old token format for consistency
        await AsyncStorage.removeItem('auth_token');
        await AsyncStorage.removeItem('auth_token_timestamp');
        
        console.log('Auth token and user data stored successfully');
      } else {
        console.log('Login response success=false or missing token');
      }
      
      return response.data;
    } catch (error) {
      console.error('Login API error:', error);
      throw error;
    }
  },

  /**
   * Register a new user
   * @param userData User registration data
   * @returns Registration response data
   */
  register: async (userData: any) => {
    const response = await axiosInstance.post('/auth/register', userData);
    return response.data;
  },

  /**
   * Log out the current user
   * @returns Logout success response
   */
  logout: async () => {
    console.log('Logging out user');
    await AsyncStorage.removeItem('authToken');
    await AsyncStorage.removeItem('userId');
    await AsyncStorage.removeItem('userRole');
    // Remove any old token format
    await AsyncStorage.removeItem('auth_token');
    await AsyncStorage.removeItem('auth_token_timestamp');
    return { success: true };
  }
};

export default authApi; 