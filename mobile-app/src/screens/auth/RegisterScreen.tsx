import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, SafeAreaView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/types';
import { COLORS, SIZES, FONTS, SHADOWS } from '../../constants/theme';
import Input from '../../components/Input';
import Button from '../../components/Button';
import Card from '../../components/Card';
import { Ionicons } from '@expo/vector-icons';
import { validateRegistrationForm } from '../../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

const RegisterScreen = ({ navigation }: Props) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState<{[key: string]: string}>({});

  const handleRegister = async () => {
    // Reset errors
    setError('');
    
    // Validate inputs using centralized validation utility
    const validation = validateRegistrationForm(name, email, password, confirmPassword);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }
    
    // Clear any previous validation errors
    setErrors({});
    
    // Proceed with registration
    setIsLoading(true);
    
    try {
      // API call would go here
      
      // Show success and navigate to login
      setTimeout(() => {
        setIsLoading(false);
        // For the MVP, we'll just navigate back to login
        navigation.navigate('Login');
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Registration failed');
      setIsLoading(false);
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
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.subtitle}>Join our healthcare platform</Text>
          </View>
          
          <Card elevation="high" style={styles.card}>
            <Input
              label="Full Name"
              placeholder="Enter your full name"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              leftIcon={<Ionicons name="person-outline" size={20} color={COLORS.gray6} />}
              error={errors.name}
            />
            
            <Input
              label="Email"
              placeholder="Enter your email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              leftIcon={<Ionicons name="mail-outline" size={20} color={COLORS.gray6} />}
              error={errors.email}
            />
            
            <Input
              label="Password"
              placeholder="Create a password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              leftIcon={<Ionicons name="lock-closed-outline" size={20} color={COLORS.gray6} />}
              error={errors.password}
            />
            
            <Input
              label="Confirm Password"
              placeholder="Confirm your password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              leftIcon={<Ionicons name="shield-checkmark-outline" size={20} color={COLORS.gray6} />}
              error={errors.confirmPassword}
            />
            
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            
            <Button
              label={isLoading ? "Creating Account..." : "Register"}
              onPress={handleRegister}
              variant="primary"
              size="large"
              fullWidth
              disabled={isLoading}
              loading={isLoading}
            />
            
            <View style={styles.loginContainer}>
              <Text style={styles.loginText}>Already have an account?</Text>
              <Button
                label="Login"
                onPress={() => navigation.navigate('Login')}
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
  loginContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SIZES.medium,
  },
  loginText: {
    ...FONTS.callout,
    color: COLORS.gray7,
  },
});

export default RegisterScreen; 