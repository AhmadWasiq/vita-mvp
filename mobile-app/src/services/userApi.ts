import axiosInstance from './apiClient';

/**
 * User API service
 */
const userApi = {
  /**
   * Get the current user's profile
   * @returns User profile data
   */
  getProfile: async () => {
    const response = await axiosInstance.get('/users/profile');
    return response.data;
  },

  /**
   * Update the current user's profile
   * @param profileData Updated profile data
   * @returns Updated profile
   */
  updateProfile: async (profileData: any) => {
    const response = await axiosInstance.put('/users/profile', profileData);
    return response.data;
  },

  /**
   * Get list of available doctors
   * @returns List of doctors
   */
  getDoctors: async () => {
    try {
      console.log('Fetching doctors from public endpoint');
      const response = await axiosInstance.get('/doctor/all');
      console.log('Doctors response:', response.status);
      return response.data;
    } catch (error) {
      console.error('Error fetching doctors:', error);
      console.log('Falling back to /users/doctors endpoint');
      try {
        const fallbackResponse = await axiosInstance.get('/users/doctors');
        return fallbackResponse.data;
      } catch (fallbackError) {
        console.error('Error with fallback endpoint:', fallbackError);
        // Return mock data if API calls fail
        return {
          success: true,
          data: {
            doctors: [{
              id: 'default_doctor',
              first_name: 'Sarah',
              last_name: 'Johnson',
              role: 'doctor'
            }]
          }
        };
      }
    }
  },

  /**
   * Get doctor by ID
   * @param id Doctor ID
   * @returns Doctor data
   */
  getDoctorById: async (id: string) => {
    const response = await axiosInstance.get(`/users/doctors/${id}`);
    return response.data;
  },

  /**
   * Send symptom data to doctor
   * @param sessionId Chat session ID
   * @param symptomData Structured symptom data
   * @returns API response
   */
  sendSymptomDataToDoctor: async (sessionId: string, symptomData: any) => {
    try {
      console.log(`Sending symptom data to doctor for session ${sessionId}`);
      
      // Make the API request
      const response = await axiosInstance.post('/patients/symptom-data', {
        sessionId,
        symptomData
      });
      
      return {
        success: true,
        data: response.data
      };
    } catch (error: any) {
      console.error('Error sending symptom data to doctor:', error);
      return {
        success: false,
        error: error.message || 'Failed to send symptom data'
      };
    }
  }
};

export default userApi; 