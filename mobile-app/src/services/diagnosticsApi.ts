import axiosInstance from './apiClient';
import { getBaseUrl } from './apiClient';
import { Platform } from 'react-native';

/**
 * Diagnostics API service for testing API connectivity
 */
const diagnosticsApi = {
  /**
   * Test the API connection and diagnostics
   * @returns Connection diagnostic information
   */
  testApiConnection: async () => {
    const API_BASE_URL = getBaseUrl();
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
  },

  /**
   * Test the chat connection
   * @returns Test chat connection status
   */
  testChatConnection: async () => {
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
  },

  /**
   * Run comprehensive network connectivity tests to diagnose API connection issues
   * This function attempts to connect to multiple possible API endpoints
   * and logs detailed information about each attempt
   */
  testNetworkConnectivity: async () => {
    const API_BASE_URL = getBaseUrl();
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
  }
};

export default diagnosticsApi; 