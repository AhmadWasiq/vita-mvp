import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ScrollView, 
  ActivityIndicator, 
  Alert,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

// Import components
import AppointmentSlotPicker from '../../components/AppointmentSlotPicker';
import AppointmentConfirmation from '../../components/AppointmentConfirmation';

// Import services
import * as AppointmentService from '../../services/appointments';

// Import types
import { RootStackParamList } from '../../navigation/types';
import { COLORS, SIZES, FONTS } from '../../constants/theme';

// Navigation types
type AppointmentScreenRouteProp = RouteProp<RootStackParamList, 'AppointmentSchedulingScreen'>;
type AppointmentScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

enum SchedulingStep {
  SELECT_SLOT,
  CONFIRM_APPOINTMENT
}

const AppointmentSchedulingScreen = () => {
  const navigation = useNavigation<AppointmentScreenNavigationProp>();
  const route = useRoute<AppointmentScreenRouteProp>();

  // Get data from navigation params
  const { appointmentData, sessionId } = route.params;

  // State for the scheduling flow
  const [currentStep, setCurrentStep] = useState<SchedulingStep>(SchedulingStep.SELECT_SLOT);
  const [selectedSlot, setSelectedSlot] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Get the specialist type and severity from appointment data
  const specialistType = appointmentData?.recommendedSpecialist || 'General Practitioner';
  const severity = appointmentData?.severity || 'moderate';

  // Handle back navigation
  const handleBack = () => {
    if (currentStep === SchedulingStep.CONFIRM_APPOINTMENT) {
      setCurrentStep(SchedulingStep.SELECT_SLOT);
    } else {
      navigation.goBack();
    }
  };

  // Handle slot selection
  const handleSelectSlot = (slot: any) => {
    setSelectedSlot(slot);
    setCurrentStep(SchedulingStep.CONFIRM_APPOINTMENT);
  };

  // Handle appointment confirmation
  const handleConfirmAppointment = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Simulate booking appointment
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Navigate to appointments tab
      navigation.navigate('Main', { 
        screen: 'Appointments'
      });
      
      // Show success message
      Alert.alert(
        "Appointment Scheduled",
        `Your appointment with a ${specialistType} has been scheduled for ${selectedSlot.date} at ${selectedSlot.time}.`,
        [{ text: "OK" }]
      );
    } catch (err) {
      setError("Failed to book appointment. Please try again.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle cancellation
  const handleCancel = () => {
    if (currentStep === SchedulingStep.CONFIRM_APPOINTMENT) {
      setCurrentStep(SchedulingStep.SELECT_SLOT);
    } else {
      navigation.goBack();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={COLORS.gray8} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {currentStep === SchedulingStep.SELECT_SLOT 
            ? 'Choose Appointment Time' 
            : 'Confirm Appointment'}
        </Text>
        <View style={styles.headerRight} />
      </View>

      {/* Content */}
      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {currentStep === SchedulingStep.SELECT_SLOT ? (
          <>
            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>Appointment Information</Text>
              <Text style={styles.infoText}>
                Type: <Text style={styles.infoHighlight}>{specialistType}</Text>
              </Text>
              <Text style={styles.infoText}>
                Urgency: <Text style={styles.infoHighlight}>{severity.charAt(0).toUpperCase() + severity.slice(1)}</Text>
              </Text>
              {appointmentData?.symptoms && (
                <Text style={styles.infoText}>
                  Symptoms: <Text style={styles.infoHighlight}>{appointmentData.symptoms.join(', ')}</Text>
                </Text>
              )}
            </View>
            
            <AppointmentSlotPicker
              severity={severity}
              onSelectSlot={handleSelectSlot}
              onCancel={handleCancel}
            />
          </>
        ) : (
          <AppointmentConfirmation
            visible={true}
            proposedDateTime={selectedSlot ? `${selectedSlot.date} at ${selectedSlot.time}` : ''}
            specialistType={specialistType}
            symptoms={appointmentData?.symptoms?.join(', ') || ''}
            onConfirm={handleConfirmAppointment}
            onCancel={handleCancel}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.gray1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray3,
  },
  backButton: {
    padding: 8,
    borderRadius: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.gray9,
  },
  headerRight: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  infoCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.gray9,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 16,
    color: COLORS.gray7,
    marginBottom: 4,
  },
  infoHighlight: {
    fontWeight: '600',
    color: COLORS.gray8,
  },
  errorContainer: {
    backgroundColor: '#fee2e2',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 14,
  },
});

export default AppointmentSchedulingScreen; 