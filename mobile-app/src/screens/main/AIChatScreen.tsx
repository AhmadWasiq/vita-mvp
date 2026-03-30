/**
 * AI Chat Screen
 * 
 * This screen provides an interactive chat interface with AI health assistant.
 * It focuses on symptom analysis and information collection to send to doctors.
 * 
 * FUNCTIONALITY:
 * - AI collects symptom information through natural conversation
 * - SymptomSummaryModal displays collected data 
 * - System analyzes symptoms and provides health guidance
 * - Symptom data is sent to doctors via the API
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Modal,
  Alert
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';

import { useChatMessages, Message, StructuredSymptomData } from '../../hooks/useChatMessages';
import { 
  MessageInput, 
  ChatHeader, 
  MessagesList,
  EmergencyCallModal,
  ChatHistoryModal,
  SymptomSummaryModal
} from '../../components';
import { COLORS, FONTS, SIZES } from '../../constants/theme';
import symptomCollectionService from '../../services/symptomCollection';

// NOTE: These constants are kept for reference but are no longer used
// as we now fetch real availability data from the API
// Available appointment time slots
const LEGACY_TIME_SLOTS = [
  '9:00 AM', '10:00 AM', '11:00 AM', 
  '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM'
];

// Function to get available dates for the next 14 days
const LEGACY_getAvailableDates = () => {
  const dates = [];
  const today = new Date();
  
  // Start from tomorrow
  const startDate = new Date(today);
  startDate.setDate(today.getDate() + 1);
  
  // Generate dates for the next 14 days
  for (let i = 0; i < 14; i++) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + i);
    
    // Skip weekends (0 = Sunday, 6 = Saturday)
    if (date.getDay() !== 0 && date.getDay() !== 6) {
      dates.push(date);
    }
  }
  
  return dates;
};

const AIChatScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const initialSessionId = route.params?.sessionId;
  
  const {
    messages,
    sessionId,
    isLoading,
    error,
    symptomData,
    hasCollectedSymptoms,
    symptomFollowUpQuestions,
    conversationState,
    sendMessage,
    clearSession,
    resetUIStates
  } = useChatMessages(initialSessionId);
  
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [showSymptomSummary, setShowSymptomSummary] = useState(false);

  // Show symptom summary when we have collected symptoms (only once)
  useEffect(() => {
    // Only show the symptom summary when:
    // 1. We have collected symptoms data
    // 2. The conversation has progressed to a meaningful point (at least 6 messages)
    // 3. We haven't shown the summary yet for this session
    // 4. No other modals are currently showing
    // 5. The conversation is in recommendation or severity_assessment stage
    if (hasCollectedSymptoms && 
        symptomData && 
        !showSymptomSummary && 
        !showEmergencyModal && 
        !showHistoryModal &&
        messages.length >= 6 &&
        (conversationState === 'recommendation' || conversationState === 'severity_assessment')) {
      
      console.log('Showing symptom summary modal for first time');
      
      // Add a small delay to avoid immediately showing after a message
      setTimeout(() => {
        setShowSymptomSummary(true);
      }, 1500);
    }
  }, [hasCollectedSymptoms, symptomData, showSymptomSummary, 
      showEmergencyModal, showHistoryModal, messages.length, conversationState]);
  
  // Check for emergency symptoms (high severity)
  useEffect(() => {
    if (symptomData && symptomData.severity === 'urgent' && symptomData.vitalConcerns.length > 0) {
      setShowEmergencyModal(true);
    }
  }, [symptomData]);
  
  // Ensure messages load correctly and debug on screen load
  useEffect(() => {
    if (messages && messages.length === 0 && sessionId && !isLoading) {
      // No messages yet but session exists - just log info, don't send automatic "Hi"
      console.log('AI Chat Screen: No messages yet but session exists. Session ID:', sessionId);
      // Don't automatically send "Hi" message - removed the sendMessage("Hi") call
    }
  }, [sessionId, messages.length, isLoading]);
  
  // Track message changes for debugging
  useEffect(() => {
    console.log(`AIChatScreen: Message count: ${messages.length}`);
  }, [messages.length]);
  
  // Handle navigation back
  const handleBack = () => {
    navigation.goBack();
  };
  
  // Handle starting a new chat
  const handleNewChat = () => {
    clearSession();
  };
  
  // Handle chat history
  const handleShowHistory = () => {
    setShowHistoryModal(true);
  };
  
  // Handle emergency call
  const handleEmergencyCall = () => {
    navigation.navigate('EmergencyContact');
  };
  
  // Handle viewing symptom details
  const handleViewSymptomDetails = () => {
    if (symptomData) {
      navigation.navigate('SymptomDetails', { symptomData });
    } else {
      Toast.show({
        type: 'info',
        text1: 'No symptom data available yet',
        position: 'bottom'
      });
    }
  };
  
  // Handle network test
  const handleNetworkTest = () => {
    navigation.navigate('NetworkTest');
  };
  
  // Render emergency modal
  const renderEmergencyModal = () => (
    <EmergencyCallModal
      visible={showEmergencyModal}
      onClose={() => setShowEmergencyModal(false)}
      onConfirmCall={handleEmergencyCall}
    />
  );
  
  // Render history modal
  const renderHistoryModal = () => (
    <ChatHistoryModal
      visible={showHistoryModal}
      onClose={() => setShowHistoryModal(false)}
      messages={messages}
    />
  );
  
  // Render symptom summary modal
  const renderSymptomSummaryModal = () => (
    <SymptomSummaryModal
      visible={showSymptomSummary}
      symptomData={symptomData}
      onClose={() => setShowSymptomSummary(false)}
      onScheduleAppointment={() => {
        // No-op function since we don't use this functionality anymore
        // but the component still requires it
        console.log('Appointment scheduling removed from AI chat');
        setShowSymptomSummary(false);
        
        // Redirect to appointments screen if needed
        navigation.navigate('Appointments');
      }}
    />
  );
  
  return (
    <SafeAreaView style={styles.container}>
      <ChatHeader
        title="AI Health Assistant"
        showBackButton={true}
        showHistoryButton={true}
        onBack={handleBack}
        onShowHistory={handleShowHistory}
        onStartNewChat={handleNewChat}
      />
      
      <MessagesList
        messages={messages.map(msg => ({
          id: msg.id || `msg-${Date.now()}`,
          content: msg.content,
          role: msg.role,
          timestamp: msg.timestamp || new Date(),
          metadata: msg.metadata
        }))}
        isTyping={isLoading}
        structuredSymptomData={symptomData as StructuredSymptomData}
        onViewSymptomDetails={handleViewSymptomDetails}
      />
      
      <View style={[styles.inputContainer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <MessageInput
          onSendMessage={sendMessage}
          disabled={isLoading}
          placeholder="Type your message..."
        />
      </View>
      
      {/* Render modals */}
      {renderEmergencyModal()}
      {renderHistoryModal()}
      {renderSymptomSummaryModal()}
      
      <Toast />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.gray1,
  },
  suggestionsContainer: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    backgroundColor: '#f0f9ff',
    borderRadius: 8,
  },
  suggestionsTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: COLORS.gray8,
  },
  suggestionChip: {
    backgroundColor: '#e0f2fe',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginVertical: 4,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  suggestionText: {
    color: '#0369a1',
    fontSize: 14,
  },
  bottomActionsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 8,
    paddingHorizontal: 16,
    gap: 12,
  },
  analyzeButton: {
    backgroundColor: COLORS.brand,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  scheduleDirectButton: {
    backgroundColor: '#059669', // green color
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 8,
    marginHorizontal: 16,
  },
  actionButton: {
    backgroundColor: COLORS.brand,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 140,
  },
  scheduleButton: {
    backgroundColor: '#059669',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  analyzeButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  inputContainer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  // Modal styles used by buttons or references outside the modals
  button: {
    backgroundColor: COLORS.brand,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButton: {
    flex: 1,
    marginRight: 8,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.brand,
    flex: 1,
    marginLeft: 8,
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  secondaryButtonText: {
    color: COLORS.brand,
    fontWeight: '600',
    fontSize: 16,
  },
  debugButton: {
    position: 'absolute',
    right: 16,
    bottom: 80,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 100,
  },
  debugButtonText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '500',
    marginLeft: 4,
  },
});

export default AIChatScreen; 