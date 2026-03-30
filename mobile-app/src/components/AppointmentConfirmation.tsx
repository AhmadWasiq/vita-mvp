import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ActivityIndicator,
  Modal,
  ScrollView,
  Animated,
  Easing,
  TextInput,
  Alert,
  Linking,
  Platform
} from 'react-native';
import { format } from 'date-fns';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../services/api';
import { COLORS, FONTS, SIZES, SHADOWS } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { scheduleAppointmentReminder } from '../services/notifications';
import { addAppointmentToCalendar, formatAppointmentDateTime } from '../utils/calendarUtils';
import { validateAppointmentDateTime } from '../utils/appointmentValidation';
import PermissionRequest from './PermissionRequest';

interface AppointmentConfirmationProps {
  visible: boolean;
  proposedDateTime: string;
  specialistType?: string;
  symptoms?: string;
  conversationSummary?: string;
  messageHistory?: any[];
  onConfirm: (confirmationMessage?: string) => void;
  onCancel: (cancellationMessage?: string) => void;
}

const AppointmentConfirmation: React.FC<AppointmentConfirmationProps> = ({
  visible,
  proposedDateTime,
  specialistType,
  symptoms,
  conversationSummary,
  messageHistory = [],
  onConfirm,
  onCancel
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appointmentTitle, setAppointmentTitle] = useState<string>('');
  const [validatedDateTime, setValidatedDateTime] = useState<string | null>(proposedDateTime);
  const [addedToCalendar, setAddedToCalendar] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [showPermissionRequest, setShowPermissionRequest] = useState(false);
  const slideAnim = new Animated.Value(0);
  const fadeAnim = new Animated.Value(0);
  
  // Format date for display
  const formattedDate = proposedDateTime ? 
    (new Date(proposedDateTime).toString() !== 'Invalid Date' ?
      format(new Date(proposedDateTime), 'EEEE, MMMM d, yyyy') : 
      proposedDateTime) : 'Next available';
  
  // Format time for display
  const formattedTime = proposedDateTime ? 
    (new Date(proposedDateTime).toString() !== 'Invalid Date' ?
      format(new Date(proposedDateTime), 'h:mm a') : 
      'Time to be confirmed') : 'Time to be confirmed';
  
  // Set default title when specialist type changes
  useEffect(() => {
    if (specialistType) {
      setAppointmentTitle(`Appointment with ${specialistType}`);
    }
  }, [specialistType]);
  
  // Validate date when proposedDateTime changes
  useEffect(() => {
    // Check if the date is valid
    const dateObj = new Date(proposedDateTime);
    if (dateObj.toString() === 'Invalid Date') {
      setValidatedDateTime(null);
      setError('Invalid appointment date. Please select a valid date.');
    } else {
      setValidatedDateTime(proposedDateTime);
      setError(null);
    }
  }, [proposedDateTime]);
  
  // Animate modal entrance and exit
  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
          easing: Easing.out(Easing.ease)
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true
        })
      ]).start();
    } else {
      // Reset animations when modal is hidden
      slideAnim.setValue(0);
      fadeAnim.setValue(0);
    }
  }, [visible]);
  
  // Validate if all required fields are present
  const validateAppointment = (): boolean => {
    // Check if title is provided
    if (!appointmentTitle || appointmentTitle.trim() === '') {
      setError('Please enter an appointment title');
      return false;
    }
    
    // Check if date is valid
    if (!validatedDateTime) {
      setError('Please select a valid appointment date');
      return false;
    }
    
    // All validations passed
    return true;
  };
  
  const handleConfirm = async () => {
    try {
      // Generate a unique appointment ID
      const appointmentId = Date.now().toString();
      
      // Schedule notifications if enabled
      if (notificationsEnabled) {
        const success = await scheduleAppointmentReminder(
          proposedDateTime,
          specialistType || 'Doctor',
          appointmentId
        );
        
        if (success) {
          console.log('Appointment reminders scheduled successfully');
        } else {
          console.log('Failed to schedule appointment reminders');
        }
      }
      
      // Call the original onConfirm
      onConfirm?.(getConfirmationMessage());
      
      // Reset states
      resetForm();
    } catch (error) {
      console.error('Error confirming appointment:', error);
      Alert.alert(
        "Error",
        "There was a problem confirming your appointment. Please try again."
      );
    }
  };
  
  // Update the addToCalendar function to use our utility
  const addToCalendar = async (appointmentDate: string, specialistType: string, symptoms: string) => {
    try {
      // Format the appointment details
      const startDate = new Date(appointmentDate);
      const endDate = new Date(startDate.getTime() + 30 * 60000); // 30 minutes appointment
      
      // Format title and description
      const title = `${specialistType} Appointment`;
      const notes = `Reason: ${symptoms || 'General checkup'}`;
      
      // Use our calendar utility to add the appointment
      const result = await addAppointmentToCalendar(
        title,
        startDate,
        endDate,
        notes,
        notificationsEnabled
      );
      
      // Check if we need to show the custom permission UI
      if (!result.permissionResult.granted && result.permissionResult.shouldShowCustomUI) {
        setShowPermissionRequest(true);
        return false;
      }
      
      // If we have an event ID, the calendar addition was successful
      if (result.eventId) {
        setAddedToCalendar(true);
        Alert.alert(
          "Success",
          "Appointment added to your calendar successfully!",
          [{ text: "OK" }]
        );
        return true;
      } else {
        Alert.alert(
          "Calendar Error",
          "Could not add to calendar. Please check your calendar app.",
          [{ text: "OK" }]
        );
        return false;
      }
    } catch (error) {
      console.error('Error adding to calendar:', error);
      Alert.alert(
        "Calendar Error",
        "An error occurred while adding to calendar.",
        [{ text: "OK" }]
      );
      return false;
    }
  };
  
  // Update the getConfirmationMessage function to use formatAppointmentDateTime
  const getConfirmationMessage = () => {
    const dateObj = new Date(proposedDateTime);
    const formattedDateTime = formatAppointmentDateTime(dateObj);
    
    return `Your appointment with ${specialistType || 'Doctor'} has been scheduled for ${formattedDateTime}.`;
  };
  
  // Add helper function to reset form
  const resetForm = () => {
    setAddedToCalendar(false);
    setNotificationsEnabled(false);
    // Any other state that needs to be reset
  };
  
  const animatedOverlayStyle = {
    opacity: fadeAnim
  };
  
  const animatedContainerStyle = {
    transform: [
      {
        translateY: slideAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [300, 0]
        })
      }
    ],
    opacity: fadeAnim
  };
  
  // Add a function to handle permission settings
  const openSettings = () => {
    if (Platform.OS === 'ios') {
      Linking.openURL('app-settings:');
    } else {
      Linking.openSettings();
    }
  };
  
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
    >
      <Animated.View style={[styles.overlay, animatedOverlayStyle]}>
        <Animated.View style={[styles.container, animatedContainerStyle]}>
          <LinearGradient
            colors={[COLORS.brand, COLORS.brandDark]}
            style={styles.gradientHeader}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.title}>Confirm Your Appointment</Text>
            <TouchableOpacity 
              style={styles.closeButton} 
              onPress={() => {
                // Pass a cancellation message to display in the chat
                onCancel("I understand you'd rather not schedule an appointment right now. Is there anything else I can help with?");
              }}
              hitSlop={{ top: 20, right: 20, bottom: 20, left: 20 }}
            >
              <Ionicons name="close" size={24} color={COLORS.white} />
            </TouchableOpacity>
          </LinearGradient>
          
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {/* Display error message if any */}
            {error && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}
            
            {/* Appointment Title Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Appointment Title*</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Enter appointment title"
                value={appointmentTitle}
                onChangeText={setAppointmentTitle}
                autoCapitalize="sentences"
              />
            </View>
            
            {/* Appointment Details */}
            <View style={styles.detailItem}>
              <View style={styles.iconContainer}>
                <Ionicons name="calendar-outline" size={24} color={COLORS.brand} />
              </View>
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Date:</Text>
                <Text style={[
                  styles.detailValue,
                  !validatedDateTime && styles.invalidValue
                ]}>
                  {formattedDate}
                  {!validatedDateTime && ' (Invalid date)'}
                </Text>
              </View>
            </View>
            
            <View style={styles.detailItem}>
              <View style={styles.iconContainer}>
                <Ionicons name="time-outline" size={24} color={COLORS.brand} />
              </View>
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Time:</Text>
                <Text style={styles.detailValue}>{formattedTime}</Text>
              </View>
            </View>
            
            <View style={styles.detailItem}>
              <View style={styles.iconContainer}>
                <Ionicons name="medkit-outline" size={24} color={COLORS.brand} />
              </View>
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Specialist:</Text>
                <Text style={styles.detailValue}>{specialistType || 'General Practitioner'}</Text>
              </View>
            </View>
            
            <View style={styles.detailItem}>
              <View style={styles.iconContainer}>
                <Ionicons name="document-text-outline" size={24} color={COLORS.brand} />
              </View>
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Symptoms:</Text>
                <Text style={styles.detailValue}>{symptoms || 'Health concerns from conversation'}</Text>
              </View>
            </View>
            
            <View style={styles.note}>
              <Ionicons name="information-circle-outline" size={18} color={COLORS.gray7} style={styles.infoIcon} />
              <Text style={styles.noteText}>
                Fields marked with * are required to schedule your appointment.
              </Text>
            </View>
            
            {/* Add a notification toggle */}
            <View style={styles.settingRow}>
              <Text style={styles.settingLabel}>Enable reminders</Text>
              <TouchableOpacity
                style={[
                  styles.toggleButton,
                  notificationsEnabled ? styles.toggleActive : styles.toggleInactive
                ]}
                onPress={() => setNotificationsEnabled(!notificationsEnabled)}
              >
                <View style={[
                  styles.toggleHandle,
                  notificationsEnabled ? styles.toggleHandleActive : styles.toggleHandleInactive
                ]} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.buttonsContainer}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={() => onCancel("I'd like to choose a different time.")}
                disabled={isLoading}
              >
                <Text style={styles.buttonText}>Change Time</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.button, styles.confirmButton]}
                onPress={handleConfirm}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.buttonText}>Confirm</Text>
                )}
              </TouchableOpacity>
            </View>
            
            {/* Add to Calendar Button */}
            <TouchableOpacity
              style={[
                styles.calendarButton,
                addedToCalendar && styles.calendarButtonDisabled
              ]}
              onPress={() => addToCalendar(proposedDateTime, specialistType || 'Doctor', symptoms || 'Checkup')}
              disabled={addedToCalendar || isLoading}
            >
              <Ionicons name="calendar-outline" size={18} color={addedToCalendar ? COLORS.gray4 : COLORS.brand} />
              <Text style={[
                styles.calendarButtonText,
                addedToCalendar && styles.calendarButtonTextDisabled
              ]}>
                {addedToCalendar ? "Added to Calendar" : "Add to Calendar"}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </Animated.View>
      </Animated.View>
      <PermissionRequest
        visible={showPermissionRequest}
        title="Calendar Access"
        message="To add appointments to your calendar, Vita needs permission to access your calendar. You can grant this permission in your device settings."
        iconName="calendar-outline"
        onAllow={() => {
          setShowPermissionRequest(false);
          openSettings();
        }}
        onDeny={() => {
          setShowPermissionRequest(false);
        }}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: SIZES.radius * 2,
    borderTopRightRadius: SIZES.radius * 2,
    overflow: 'hidden',
    maxHeight: '80%', // Maximum modal height
  },
  gradientHeader: {
    padding: SIZES.padding,
    paddingTop: SIZES.base * 2,
    paddingBottom: SIZES.base * 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    ...FONTS.title2,
    color: COLORS.white,
    flex: 1,
    textAlign: 'center',
    marginRight: 24, // to balance the close button width
  },
  closeButton: {
    position: 'absolute',
    right: SIZES.padding,
    top: SIZES.base * 2,
    zIndex: 1,
  },
  scrollContent: {
    padding: SIZES.padding,
  },
  errorContainer: {
    backgroundColor: COLORS.errorLight,
    padding: SIZES.base,
    borderRadius: SIZES.radius,
    marginBottom: SIZES.base * 2,
  },
  errorText: {
    ...FONTS.body,
    color: COLORS.error,
  },
  inputGroup: {
    marginBottom: SIZES.padding,
  },
  inputLabel: {
    ...FONTS.bodyBold,
    color: COLORS.gray8,
    marginBottom: SIZES.base,
  },
  textInput: {
    backgroundColor: COLORS.gray1,
    borderRadius: SIZES.radius,
    padding: SIZES.base * 1.5,
    ...FONTS.body,
    color: COLORS.gray8,
    borderWidth: 1,
    borderColor: COLORS.gray3,
  },
  detailItem: {
    flexDirection: 'row',
    marginBottom: SIZES.base * 2,
    backgroundColor: COLORS.gray1,
    borderRadius: SIZES.radius,
    padding: SIZES.base,
    ...SHADOWS.small,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(14, 165, 233, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SIZES.base,
  },
  detailContent: {
    flex: 1,
    justifyContent: 'center',
  },
  detailLabel: {
    ...FONTS.body,
    color: COLORS.gray7,
    marginBottom: 2,
  },
  detailValue: {
    ...FONTS.bodyBold,
    color: COLORS.gray8,
  },
  invalidValue: {
    color: COLORS.error,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.success + '10', // Light info background with 10% opacity
    borderRadius: SIZES.radius,
    padding: SIZES.base * 1.5,
    marginVertical: SIZES.base * 2,
  },
  infoIcon: {
    marginRight: SIZES.base,
    marginTop: 2,
  },
  noteText: {
    ...FONTS.body,
    color: COLORS.gray8,
    flex: 1,
  },
  buttonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SIZES.base,
  },
  button: {
    flex: 1,
    height: 50,
    borderRadius: SIZES.radius,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.medium,
  },
  cancelButton: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.gray1,
    marginRight: SIZES.base,
  },
  buttonText: {
    ...FONTS.bodyBold,
    color: COLORS.gray8,
  },
  confirmButton: {
    backgroundColor: COLORS.brand,
    marginLeft: SIZES.base,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: SIZES.base,
    paddingHorizontal: SIZES.base,
  },
  settingLabel: {
    ...FONTS.body,
    color: COLORS.gray8,
  },
  toggleButton: {
    width: 50,
    height: 24,
    borderRadius: 12,
    padding: 2,
  },
  toggleActive: {
    backgroundColor: COLORS.brand,
  },
  toggleInactive: {
    backgroundColor: COLORS.gray4,
  },
  toggleHandle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.white,
  },
  toggleHandleActive: {
    transform: [{ translateX: 26 }],
  },
  toggleHandleInactive: {
    transform: [{ translateX: 0 }],
  },
  calendarButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: COLORS.brandLighter,
    borderRadius: 8,
    marginTop: 12,
    ...SHADOWS.small,
  },
  calendarButtonDisabled: {
    backgroundColor: COLORS.gray2,
  },
  calendarButtonText: {
    ...FONTS.body,
    color: COLORS.brand,
    marginLeft: 8,
  },
  calendarButtonTextDisabled: {
    color: COLORS.gray4,
  },
});

export default AppointmentConfirmation; 