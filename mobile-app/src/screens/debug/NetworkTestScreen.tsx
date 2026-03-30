import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ScrollView, 
  SafeAreaView,
  ActivityIndicator,
  TextInput,
  Platform
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import api from '../../services/api';
import { COLORS, FONTS, SIZES } from '../../constants/theme';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

/**
 * Network Test Screen for diagnosing API connection issues
 */
const NetworkTestScreen = () => {
  const navigation = useNavigation();
  const [results, setResults] = useState<Array<{test: string, result: string, success: boolean}>>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [apiUrl, setApiUrl] = useState<string>('');
  const [customUrl, setCustomUrl] = useState('');
  const [logOutput, setLogOutput] = useState<string[]>([]);

  useEffect(() => {
    // Get the API URL from environment variables
    const envApiUrl = Constants.expoConfig?.extra?.EXPO_PUBLIC_API_URL;
    setApiUrl(envApiUrl || 'Not configured');
    
    // Check for auth token when component mounts
    checkAuthToken();
  }, []);
  
  // Check if auth token exists
  const checkAuthToken = async () => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      setAuthToken(token);
    } catch (error) {
      console.error('Error getting auth token:', error);
    }
  };

  // Log interceptor to capture console output
  const addLog = (message: string) => {
    setLogOutput(prev => [...prev, message]);
  };

  // Run all tests
  const runAllTests = async () => {
    setIsLoading(true);
    setResults([]);
    
    await testApiConnection();
    await testAuthentication();
    await testChatSession();
    await testMessagesEndpoint();
    
    setIsLoading(false);
  };
  
  // Test API connection
  const testApiConnection = async () => {
    try {
      // First, log the exact URL we're testing
      console.log(`Testing connection to: ${apiUrl}`);
      
      // Try with the current API URL (with or without /api)
      try {
        const response = await axios.get(`${apiUrl}/ping`, { timeout: 5000 });
        setResults(prev => [...prev, {
          test: 'API Connection (with current URL)',
          result: `Success: ${response.status} ${response.statusText}`,
          success: true
        }]);
        return;
      } catch (error: any) {
        if (error.response && error.response.status === 404) {
          console.log('Ping endpoint not found, trying alternative URL format');
          
          // If the URL ends with /api, try without it
          if (apiUrl.endsWith('/api')) {
            const baseUrl = apiUrl.substring(0, apiUrl.length - 4);
            try {
              const response = await axios.get(`${baseUrl}/ping`, { timeout: 5000 });
              setResults(prev => [...prev, {
                test: 'API Connection (without /api)',
                result: `Success: ${response.status} ${response.statusText} - Remove /api from your URL config`,
                success: true
              }]);
              return;
            } catch (innerError: any) {
              console.log('Failed with alternative URL format:', innerError.message);
            }
          }
          // If URL doesn't end with /api, try adding it
          else {
            const withApiUrl = `${apiUrl}/api`;
            try {
              const response = await axios.get(`${withApiUrl}/ping`, { timeout: 5000 });
              setResults(prev => [...prev, {
                test: 'API Connection (with /api)',
                result: `Success: ${response.status} ${response.statusText} - Add /api to your URL config`,
                success: true
              }]);
              return;
            } catch (innerError: any) {
              console.log('Failed with alternative URL format:', innerError.message);
            }
          }
        }
      }
      
      // If we get here, none of the attempts worked
      setResults(prev => [...prev, {
        test: 'API Connection',
        result: `Failed: Could not connect with any URL format`,
        success: false
      }]);
    } catch (error: any) {
      setResults(prev => [...prev, {
        test: 'API Connection',
        result: `Failed: ${error.message}`,
        success: false
      }]);
    }
  };
  
  // Test Authentication
  const testAuthentication = async () => {
    try {
      if (!authToken) {
        setResults(prev => [...prev, {
          test: 'Authentication',
          result: 'Failed: No auth token found',
          success: false
        }]);
        return;
      }
      
      // Try to access a protected endpoint
      const response = await axios.get(`${apiUrl}/users/me`, {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });
      
      setResults(prev => [...prev, {
        test: 'Authentication',
        result: `Success: User ID ${response.data?.id || 'unknown'}`,
        success: true
      }]);
    } catch (error: any) {
      setResults(prev => [...prev, {
        test: 'Authentication',
        result: `Failed: ${error.message}`,
        success: false
      }]);
    }
  };
  
  // Test Chat Session Creation
  const testChatSession = async () => {
    try {
      const result = await api.chat.createSession("Test chat session");
      
      if (result && result.success) {
        setResults(prev => [...prev, {
          test: 'Chat Session Creation',
          result: `Success: Session ID ${result.data?.sessionId || result.sessionId}`,
          success: true
        }]);
      } else {
        setResults(prev => [...prev, {
          test: 'Chat Session Creation',
          result: `Failed: ${result?.error || 'Unknown error'}`,
          success: false
        }]);
      }
    } catch (error: any) {
      setResults(prev => [...prev, {
        test: 'Chat Session Creation',
        result: `Failed: ${error.message}`,
        success: false
      }]);
    }
  };
  
  // Test Messages Endpoint
  const testMessagesEndpoint = async () => {
    try {
      // First create a session
      const sessionResult = await api.chat.createSession("Test message session");
      
      if (!sessionResult || !sessionResult.success) {
        setResults(prev => [...prev, {
          test: 'Messages Endpoint',
          result: 'Failed: Could not create test session',
          success: false
        }]);
        return;
      }
      
      const sessionId = sessionResult.data?.sessionId || sessionResult.sessionId;
      
      // Try to send a message
      const messageResult = await api.chat.sendMessage(sessionId, "Test message");
      
      if (messageResult && messageResult.success) {
        setResults(prev => [...prev, {
          test: 'Messages Endpoint',
          result: 'Success: Message sent and received response',
          success: true
        }]);
      } else {
        setResults(prev => [...prev, {
          test: 'Messages Endpoint',
          result: `Failed: ${messageResult?.error || 'Unknown error'}`,
          success: false
        }]);
      }
    } catch (error: any) {
      setResults(prev => [...prev, {
        test: 'Messages Endpoint',
        result: `Failed: ${error.message}`,
        success: false
      }]);
    }
  };
  
  // Clear Auth Token
  const clearAuthToken = async () => {
    try {
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('userId');
      await AsyncStorage.removeItem('userRole');
      await AsyncStorage.setItem('auth_token_timestamp', '');
      
      // Update state
      setAuthToken(null);
      setResults(prev => [...prev, {
        test: 'Clear Auth Token',
        result: 'Success: Auth token cleared',
        success: true
      }]);
    } catch (error: any) {
      setResults(prev => [...prev, {
        test: 'Clear Auth Token',
        result: `Failed: ${error.message}`,
        success: false
      }]);
    }
  };

  // Test a custom URL
  const testCustomUrl = async () => {
    if (!customUrl) return;
    
    setIsLoading(true);
    addLog(`Testing custom URL: ${customUrl}`);
    
    try {
      const response = await fetch(customUrl);
      const text = await response.text();
      addLog(`Status: ${response.status} ${response.statusText}`);
      addLog(`Response: ${text.substring(0, 100)}...`);
    } catch (error) {
      addLog(`Error: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Try to connect to the appointments endpoint specifically
  const testAppointmentsEndpoint = async () => {
    setIsLoading(true);
    addLog('Testing appointments endpoint...');
    
    try {
      const result = await api.appointments.getAll();
      addLog(`Appointments test result: ${JSON.stringify(result).substring(0, 100)}...`);
      setResults(prev => [...prev, {
        test: 'Appointments API',
        result: `Success: ${JSON.stringify(result).substring(0, 100)}...`,
        success: true
      }]);
    } catch (error) {
      addLog(`Appointments test error: ${error instanceof Error ? error.message : String(error)}`);
      setResults(prev => [...prev, {
        test: 'Appointments API',
        result: `Failed: ${error instanceof Error ? error.message : String(error)}`,
        success: false
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Network Diagnostics</Text>
        <View style={{ width: 80 }} />
      </View>

      <ScrollView style={styles.container}>
        <View style={styles.section}>
          <Text style={styles.title}>API Configuration</Text>
          <Text style={styles.infoText}>Base URL: {apiUrl}</Text>
          <Text style={styles.infoText}>
            Environment Variable: {Constants.expoConfig?.extra?.EXPO_PUBLIC_API_URL || 'Not set'}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Network Tests</Text>
          <TouchableOpacity
            style={styles.button}
            onPress={runAllTests}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>
              {isLoading ? 'Running Tests...' : 'Run All Tests'}
            </Text>
            {isLoading && <ActivityIndicator color="#fff" style={{ marginLeft: 10 }} />}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: COLORS.accent1 }]}
            onPress={testAppointmentsEndpoint}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>Test Appointments API</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Test Custom URL</Text>
          <TextInput
            style={styles.input}
            value={customUrl}
            onChangeText={setCustomUrl}
            placeholder="Enter URL to test (e.g., http://192.168.1.190:5000/health)"
            placeholderTextColor={COLORS.gray5}
          />
          <TouchableOpacity
            style={[styles.button, { backgroundColor: COLORS.accent3 }]}
            onPress={testCustomUrl}
            disabled={isLoading || !customUrl}
          >
            <Text style={styles.buttonText}>Test Custom URL</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.logSection}>
          <Text style={styles.title}>Log Output</Text>
          <View style={styles.logContainer}>
            {logOutput.map((log, index) => (
              <Text key={index} style={styles.logText}>
                {log}
              </Text>
            ))}
            {logOutput.length === 0 && (
              <Text style={styles.placeholderText}>Run a test to see logs</Text>
            )}
          </View>
        </View>

        {results.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.title}>Results Summary</Text>
            <View style={styles.resultContainer}>
              {results.map((result, index) => (
                <View key={index} style={styles.resultItem}>
                  <View style={styles.resultHeader}>
                    <Text style={styles.resultLabel}>{result.test}</Text>
                    <View style={[
                      styles.statusIndicator, 
                      result.success ? styles.successIndicator : styles.errorIndicator
                    ]} />
                  </View>
                  <Text style={[
                    styles.resultValue,
                    result.success ? styles.successText : styles.errorText
                  ]}>
                    {result.result}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={[styles.button, styles.primaryButton]} 
          onPress={clearAuthToken}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>Clear Auth Token</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.brand,
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  headerTitle: {
    ...FONTS.headline,
    color: COLORS.white,
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    ...FONTS.body,
    color: COLORS.white,
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  section: {
    marginVertical: 16,
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  title: {
    ...FONTS.headline,
    color: COLORS.gray8,
    marginBottom: 12,
  },
  infoText: {
    ...FONTS.body,
    color: COLORS.gray7,
    marginBottom: 8,
  },
  button: {
    backgroundColor: COLORS.brand,
    padding: 14,
    borderRadius: SIZES.radius,
    alignItems: 'center',
    marginVertical: 8,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  buttonText: {
    ...FONTS.subheadBold,
    color: COLORS.white,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.gray3,
    borderRadius: SIZES.radius,
    padding: 12,
    marginBottom: 8,
    ...FONTS.body,
    color: COLORS.gray8,
  },
  logSection: {
    marginVertical: 16,
  },
  logContainer: {
    backgroundColor: COLORS.gray9,
    padding: 12,
    borderRadius: SIZES.radius,
    maxHeight: 200,
  },
  logText: {
    ...FONTS.body3,
    color: COLORS.gray2,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    marginBottom: 4,
  },
  placeholderText: {
    ...FONTS.body,
    color: COLORS.gray5,
    textAlign: 'center',
    padding: 16,
  },
  resultContainer: {
    marginTop: 8,
  },
  resultItem: {
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray2,
    paddingBottom: 8,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  resultLabel: {
    ...FONTS.body,
    fontWeight: '600',
    color: COLORS.gray8,
  },
  resultValue: {
    ...FONTS.body,
    color: COLORS.gray7,
  },
  successText: {
    color: COLORS.success,
  },
  errorText: {
    color: COLORS.error,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  successIndicator: {
    backgroundColor: COLORS.success,
  },
  errorIndicator: {
    backgroundColor: COLORS.error,
  },
  buttonContainer: {
    padding: 16,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray2,
  },
  primaryButton: {
    backgroundColor: COLORS.brand,
  },
  secondaryButton: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.brand,
  },
  secondaryButtonText: {
    ...FONTS.body,
    color: COLORS.brand,
    fontWeight: '600',
  },
});

export default NetworkTestScreen; 