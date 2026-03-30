import React, { useState, useEffect, useCallback } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ActivityIndicator, View, Text } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { COLORS, SHADOWS } from '../constants/theme';

// Import screens
// @ts-ignore - These imports exist at runtime but TypeScript can't find them statically
import LoginScreen from '../screens/auth/LoginScreen';
// @ts-ignore
import RegisterScreen from '../screens/auth/RegisterScreen';
// @ts-ignore
import AIChatScreen from '../screens/main/AIChatScreen';
// @ts-ignore
import MessagesScreen from '../screens/main/MessagesScreen';
// @ts-ignore
import AppointmentsScreen from '../screens/main/AppointmentsScreen';
// @ts-ignore
import ProfileScreen from '../screens/main/ProfileScreen';
import MedicalHistoryScreen from '../screens/main/MedicalHistoryScreen';
// @ts-ignore - New screen imports
import SymptomDetailsScreen from '../screens/main/SymptomDetailsScreen';
// @ts-ignore
import AppointmentSchedulingScreen from '../screens/appointments/AppointmentSchedulingScreen';
// @ts-ignore - Emergency screen
import EmergencyCallScreen from '../screens/emergency/EmergencyCallScreen';
// @ts-ignore - Debug screen
import NetworkTestScreen from '../screens/debug/NetworkTestScreen';

// Import types
import { AuthStackParamList, MainTabParamList, RootStackParamList } from './types';

// Create navigators
const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const MainTab = createBottomTabNavigator<MainTabParamList>();
const RootStack = createNativeStackNavigator<RootStackParamList>();

// Auth navigator
const AuthNavigator = () => {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
    </AuthStack.Navigator>
  );
};

// Main tab navigator
const MainNavigator = () => {
  console.log('Rendering MainNavigator - this should appear after successful login');
  return (
    <MainTab.Navigator 
      initialRouteName="AIChat"
      screenOptions={{
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          height: 88,
          paddingBottom: 30,
          paddingTop: 10,
          ...SHADOWS.medium,
          borderTopWidth: 0,
        },
        tabBarActiveTintColor: COLORS.brand, // Brand blue
        tabBarInactiveTintColor: COLORS.gray5, // Gray
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
        headerShown: true,
        headerShadowVisible: false,
        headerStyle: {
          backgroundColor: '#FFFFFF',
        },
        headerTitleStyle: {
          fontWeight: '600',
          fontSize: 17,
        },
        tabBarHideOnKeyboard: true,
      }}
    >
      <MainTab.Screen 
        name="AIChat" 
        component={AIChatScreen} 
        options={{ 
          title: "AI Assistant",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="medical" size={22} color={color} />
          )
        }} 
      />
      <MainTab.Screen 
        name="Appointments" 
        component={AppointmentsScreen} 
        options={{ 
          title: "Appointments",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar" size={22} color={color} />
          )
        }} 
      />
      <MainTab.Screen 
        name="Messages" 
        component={MessagesScreen} 
        options={{ 
          title: "Messages",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="chatbubble-ellipses" size={22} color={color} />
          )
        }} 
      />
      <MainTab.Screen 
        name="Profile" 
        component={ProfileScreen} 
        options={{ 
          title: "Profile",
          tabBarIcon: ({ color, size }) => (
            <FontAwesome5 name="user-circle" size={22} color={color} />
          )
        }} 
      />
    </MainTab.Navigator>
  );
};

// Root navigator
const AppNavigator = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [timeStamp, setTimeStamp] = useState('');

  // Function to check authentication status
  const checkAuth = async () => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      const tokenTimestamp = await AsyncStorage.getItem('auth_token_timestamp');
      
      // Update the timestamp state to trigger re-renders when it changes
      if (tokenTimestamp && tokenTimestamp !== timeStamp) {
        setTimeStamp(tokenTimestamp);
      }
      
      console.log('Auth token check in navigator:', token ? 'Found' : 'Not found');
      
      // If we have a token, ensure we're authenticated
      if (token) {
        console.log('Token found, setting isAuthenticated to true');
        setIsAuthenticated(true);
      } else {
        console.log('No token found, setting isAuthenticated to false');
        setIsAuthenticated(false);
      }
    } catch (error) {
      console.error('Error checking authentication:', error);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  // Check auth on initial mount and when timestamp changes
  useEffect(() => {
    checkAuth();
  }, [timeStamp]);
  
  // Set up a listener to check auth status when the app comes to foreground
  useFocusEffect(
    useCallback(() => {
      checkAuth();
      
      // Also check for auth token directly to prevent race conditions
      const directAuthCheck = async () => {
        const token = await AsyncStorage.getItem('authToken');
        console.log('Direct auth check in focus effect:', token ? 'Found' : 'Not found');
        if (token) {
          setIsAuthenticated(true);
        }
      };
      
      directAuthCheck();
    }, [])
  );

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={COLORS.brand} />
      </View>
    );
  }

  console.log('AppNavigator render - isAuthenticated:', isAuthenticated);

  return (
    <RootStack.Navigator screenOptions={{ headerShown: false }}>
      {isAuthenticated ? (
        <>
          <RootStack.Screen 
            name="Main" 
            component={MainNavigator}
          />
          <RootStack.Screen
            name="MedicalHistory"
            component={MedicalHistoryScreen}
            options={{
              headerShown: true,
              title: "Medical History"
            }}
          />
          <RootStack.Screen
            name="SymptomDetails"
            component={SymptomDetailsScreen}
            options={{
              headerShown: false
            }}
          />
          <RootStack.Screen
            name="AppointmentSchedulingScreen"
            component={AppointmentSchedulingScreen}
            options={{
              headerShown: true,
              title: "Schedule Appointment"
            }}
          />
          <RootStack.Screen
            name="EmergencyCall"
            component={EmergencyCallScreen}
            options={{
              headerShown: true,
              title: "Emergency Services",
              headerStyle: {
                backgroundColor: COLORS.error
              },
              headerTintColor: COLORS.white
            }}
          />
          <RootStack.Screen
            name="NetworkTest"
            component={NetworkTestScreen}
            options={{
              headerShown: true,
              title: "Network Test"
            }}
          />
        </>
      ) : (
        <RootStack.Screen 
          name="Auth" 
          component={AuthNavigator} 
        />
      )}
    </RootStack.Navigator>
  );
};

export default AppNavigator; 