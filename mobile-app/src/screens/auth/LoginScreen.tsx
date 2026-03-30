import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, Alert, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useNavigation, CommonActions } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AuthStackParamList, RootStackParamList } from '../../navigation/types';
import { COLORS, SIZES, FONTS, SHADOWS } from '../../constants/theme';
import api from '../../services/api';
import Input from '../../components/Input';
import Button from '../../components/Button';
import Card from '../../components/Card';
import { Ionicons } from '@expo/vector-icons';
import { validateLoginForm } from '../../utils/validation';

// We need to use a different navigation type that can access the root navigator
type LoginScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Auth'>;
type AuthStackNavigationProp = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

const LoginScreen = () => {
  const rootNavigation = useNavigation<LoginScreenNavigationProp>();
  const navigation = useNavigation<AuthStackNavigationProp>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    try {
      setError('');
      
      // Validate inputs using centralized validation utility
      const validation = validateLoginForm(email, password);
      if (!validation.isValid) {
        setError(validation.message || 'Invalid input');
        return;
      }

      // Set loading state
      setLoading(true);
      
      console.log('Attempting login for user:', email);
      
      // API call to login
      const response = await api.auth.login(email, password);
      
      if (response.success) {
        // Store the token for future requests
        await AsyncStorage.setItem('authToken', response.token || response.data.token);
        
        // Store user data for the app
        await AsyncStorage.setItem('userId', response.data.id || '');
        await AsyncStorage.setItem('userRole', response.data.role || 'patient');
        
        // Store timestamp to help with token refresh
        await AsyncStorage.setItem('auth_token_timestamp', new Date().toISOString());
        
        console.log('Auth token and user data stored successfully');
        
        // Don't try to navigate directly - just let the AppNavigator handle it
        // based on the presence of the authToken
      } else {
        // Show error
        setError(response.error || 'Login failed');
      }
    } catch (error: any) {
      console.error('Login error:', error);
      setError(error.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollView}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Text style={styles.title}>Welcome to Vita</Text>
            <Text style={styles.subtitle}>Your Personal Health Assistant</Text>
          </View>

          <Card elevation="high" style={styles.card}>
            <Input
              label="Email"
              placeholder="Enter your email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              leftIcon={<Ionicons name="mail-outline" size={20} color={COLORS.gray6} />}
              error={error && !email ? "Email is required" : ""}
            />

            <Input
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              leftIcon={<Ionicons name="lock-closed-outline" size={20} color={COLORS.gray6} />}
              error={error && !password ? "Password is required" : ""}
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <Button 
              label={loading ? "Logging in..." : "Log In"} 
              onPress={handleLogin} 
              variant="primary"
              size="large"
              fullWidth
              disabled={loading}
              loading={loading}
            />

            <View style={styles.registerContainer}>
              <Text style={styles.registerText}>Don't have an account?</Text>
              <Button
                label="Register"
                onPress={() => navigation.navigate('Register')}
                variant="text"
                size="small"
              />
            </View>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.gray1,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollView: {
    flexGrow: 1,
    paddingHorizontal: SIZES.medium,
    paddingBottom: SIZES.large,
  },
  header: {
    marginTop: SIZES.xxlarge,
    marginBottom: SIZES.large,
    alignItems: 'center',
  },
  title: {
    ...FONTS.title2,
    color: COLORS.brand,
    marginBottom: SIZES.small,
  },
  subtitle: {
    ...FONTS.body,
    color: COLORS.gray7,
  },
  card: {
    padding: SIZES.large,
    marginHorizontal: SIZES.small,
    marginBottom: SIZES.xxlarge,
  },
  errorText: {
    ...FONTS.footnote,
    color: COLORS.error,
    marginBottom: SIZES.small,
    alignSelf: 'center',
  },
  registerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SIZES.medium,
  },
  registerText: {
    ...FONTS.callout,
    color: COLORS.gray7,
  },
});

export default LoginScreen; 