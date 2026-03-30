import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Animated,
  Easing,
  ActivityIndicator,
  FlatList,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { COLORS, FONTS, SIZES } from '../constants/theme';
import { AppointmentRecommendation } from '../hooks/useChatMessages';
import { getAvailableAppointmentSlots, mapSeverityToUrgency, AvailableDay, TimeSlot } from '../services/appointments';
import { formatTimeString } from '../services/formatting';

interface AppointmentRecommendationModalProps {
  visible: boolean;
  recommendation: AppointmentRecommendation | null;
  onClose: () => void;
  onSchedule: (dateTime: string) => void;
}

const AppointmentRecommendationModal: React.FC<AppointmentRecommendationModalProps> = ({
  visible,
  recommendation,
  onClose,
  onSchedule
}) => {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<TimeSlot | null>(null);
  const [availableDays, setAvailableDays] = useState<AvailableDay[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const slideAnim = new Animated.Value(0);
  const fadeAnim = new Animated.Value(0);
  
  // Fetch appointment slots when modal becomes visible
  useEffect(() => {
    if (visible) {
      fetchAvailableSlots();
    }
  }, [visible, recommendation]);
  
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
      
      // Reset selections
      setSelectedDate(null);
      setSelectedTimeSlot(null);
    }
  }, [visible]);
  
  // Fetch available slots from the API
  const fetchAvailableSlots = async () => {
    if (!recommendation) return;
    
    try {
      setIsLoading(true);
      setError(null);
      
      // Map the urgency level from recommendation
      const urgency = mapSeverityToUrgency(recommendation.urgencyLevel);
      
      // Call the API service to get available slots
      const response = await getAvailableAppointmentSlots(urgency);
      
      if (response && response.availableSlots && response.availableSlots.length > 0) {
        setAvailableDays(response.availableSlots);
        console.log(`Found ${response.availableSlots.length} available days with slots`);
      } else {
        setError('No available appointment slots found. Please try again later or contact support.');
      }
    } catch (err) {
      console.error('Error fetching appointment slots:', err);
      setError('Failed to load available appointment times. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Handle date selection
  const handleSelectDate = (date: string) => {
    setSelectedDate(date);
    setSelectedTimeSlot(null); // Reset time slot when date changes
  };
  
  // Handle time slot selection
  const handleSelectTimeSlot = (slot: TimeSlot) => {
    setSelectedTimeSlot(slot);
  };
  
  // Handle schedule confirmation
  const handleSchedule = () => {
    if (!selectedDate || !selectedTimeSlot) return;
    
    setIsLoading(true);
    
    try {
      // Find the selected day to get the date
      const selectedDay = availableDays.find(day => day.date === selectedDate);
      if (!selectedDay) {
        throw new Error('Selected date not found');
      }
      
      // Create proper date-time string in ISO format
      const dateStr = selectedDay.date; // YYYY-MM-DD
      const timeStr = selectedTimeSlot.startTime; // HH:MM:SS
      
      // Create a full ISO date-time string
      const dateTimeString = `${dateStr}T${timeStr}`;
      
      console.log('Scheduling appointment for:', dateTimeString);
      
      // First close the modal to prevent UI freezing
      onClose();
      
      // Call onSchedule callback
      onSchedule(dateTimeString);
      
    } catch (error) {
      console.error('Error scheduling appointment:', error);
      setIsLoading(false);
      
      // Alert the user of the error
      Alert.alert(
        'Error',
        'There was a problem scheduling your appointment. Please try again.',
        [{ text: 'OK' }]
      );
    }
  };
  
  // Format date for display
  const formatDate = (date: string) => {
    const dateObj = new Date(date);
    return format(dateObj, 'EEE, MMM d');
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
  
  // Empty state component for when there are no slots
  const renderEmptyState = () => (
    <View style={styles.emptyStateContainer}>
      <Ionicons name="calendar-outline" size={48} color={COLORS.gray4} />
      <Text style={styles.emptyStateTitle}>No Available Slots</Text>
      <Text style={styles.emptyStateDescription}>
        {error || 'No appointment slots are currently available. Please try again later or contact support.'}
      </Text>
      <TouchableOpacity style={styles.retryButton} onPress={fetchAvailableSlots}>
        <Text style={styles.retryButtonText}>Retry</Text>
      </TouchableOpacity>
    </View>
  );
  
  if (!recommendation) return null;
  
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
    >
      <Animated.View style={[styles.overlay, animatedOverlayStyle]}>
        <Animated.View style={[styles.modalContainer, animatedContainerStyle]}>
          <View style={styles.header}>
            <Text style={styles.title}>Schedule Appointment</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={COLORS.gray8} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.content}>
            {/* Recommendation Card */}
            {recommendation.specialistType !== 'General Practitioner' && (
              <View style={styles.recommendationCard}>
                <View style={styles.recommendationHeader}>
                  <Ionicons name="medkit" size={24} color={COLORS.brand} />
                  <Text style={styles.recommendationTitle}>Recommended Care</Text>
                </View>
                
                <Text style={styles.specialistText}>
                  <Text style={styles.label}>Specialist: </Text>
                  <Text style={styles.value}>{recommendation.specialistType}</Text>
                </Text>
                
                {recommendation.timeframe && recommendation.timeframe !== 'At your convenience' && (
                  <Text style={styles.timeframeText}>
                    <Text style={styles.label}>Timeframe: </Text>
                    <Text style={styles.value}>{recommendation.timeframe}</Text>
                  </Text>
                )}
                
                <Text style={styles.reasonText}>
                  <Text style={styles.label}>Reason: </Text>
                  <Text style={styles.value}>{recommendation.reason}</Text>
                </Text>
              </View>
            )}
            
            {isLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.brand} />
                <Text style={styles.loadingText}>Loading available appointments...</Text>
              </View>
            ) : error || availableDays.length === 0 ? (
              renderEmptyState()
            ) : (
              <>
                {/* Select Date Section */}
                <Text style={styles.sectionTitle}>Select a Date</Text>
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false} 
                  style={styles.dateSelector}
                  contentContainerStyle={styles.dateSelectorContent}
                >
                  {availableDays.map((day, index) => (
                    <TouchableOpacity
                      key={day.date}
                      style={[
                        styles.dateCard,
                        selectedDate === day.date ? styles.selectedDateCard : {}
                      ]}
                      onPress={() => handleSelectDate(day.date)}
                    >
                      <Text style={[
                        styles.dateText,
                        selectedDate === day.date ? styles.selectedDateText : {}
                      ]}>
                        {formatDate(day.date)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                
                {/* Select Time Section */}
                {selectedDate && (
                  <>
                    <Text style={styles.sectionTitle}>Select a Time</Text>
                    <View style={styles.timeSlotGrid}>
                      {availableDays
                        .find(day => day.date === selectedDate)?.slots
                        .filter(slot => slot.available)
                        .map((slot, index) => (
                          <TouchableOpacity
                            key={slot.id}
                            style={[
                              styles.timeSlotCard,
                              selectedTimeSlot?.id === slot.id ? styles.selectedTimeSlotCard : {}
                            ]}
                            onPress={() => handleSelectTimeSlot(slot)}
                          >
                            <Text style={[
                              styles.timeSlotText,
                              selectedTimeSlot?.id === slot.id ? styles.selectedTimeSlotText : {}
                            ]}>
                              {formatTimeString(slot.startTime)}
                            </Text>
                          </TouchableOpacity>
                        ))}
                    </View>
                  </>
                )}
              </>
            )}
          </ScrollView>
          
          <View style={styles.footer}>
            <TouchableOpacity 
              style={[styles.button, styles.secondaryButton]} 
              onPress={onClose}
            >
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[
                styles.button, 
                styles.primaryButton,
                (!selectedDate || !selectedTimeSlot || isLoading) ? styles.disabledButton : {}
              ]} 
              onPress={handleSchedule}
              disabled={!selectedDate || !selectedTimeSlot || isLoading}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryButtonText}>Confirm Appointment</Text>
              )}
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center'
  },
  modalContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    width: '90%',
    maxHeight: '80%',
    overflow: 'hidden'
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray3
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.gray9
  },
  closeButton: {
    padding: 4
  },
  content: {
    padding: 16
  },
  recommendationCard: {
    backgroundColor: COLORS.gray1,
    borderRadius: 8,
    padding: 16,
    marginBottom: 20
  },
  recommendationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12
  },
  recommendationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.gray9,
    marginLeft: 8
  },
  specialistText: {
    fontSize: 15,
    marginBottom: 8
  },
  timeframeText: {
    fontSize: 15,
    marginBottom: 8
  },
  reasonText: {
    fontSize: 15
  },
  label: {
    fontWeight: '600',
    color: COLORS.gray8
  },
  value: {
    color: COLORS.gray7
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.gray9,
    marginBottom: 12,
    marginTop: 4
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32
  },
  loadingText: {
    marginTop: 12,
    color: COLORS.gray7,
    fontSize: 16
  },
  emptyStateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.gray8,
    marginTop: 12,
    marginBottom: 8
  },
  emptyStateDescription: {
    fontSize: 14,
    textAlign: 'center',
    color: COLORS.gray7,
    marginBottom: 16
  },
  retryButton: {
    backgroundColor: COLORS.brand,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 4
  },
  retryButtonText: {
    color: 'white',
    fontWeight: '500'
  },
  dateSelector: {
    marginBottom: 16
  },
  dateSelectorContent: {
    paddingRight: 16
  },
  dateCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.gray3,
    minWidth: 100,
    alignItems: 'center'
  },
  selectedDateCard: {
    borderColor: COLORS.brand,
    backgroundColor: COLORS.brand + '10' // 10% opacity
  },
  dateText: {
    fontSize: 14,
    color: COLORS.gray8
  },
  selectedDateText: {
    color: COLORS.brand,
    fontWeight: '600'
  },
  timeSlotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between'
  },
  timeSlotCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.gray3,
    width: '48%',
    alignItems: 'center'
  },
  selectedTimeSlotCard: {
    borderColor: COLORS.brand,
    backgroundColor: COLORS.brand + '10' // 10% opacity
  },
  timeSlotText: {
    fontSize: 14,
    color: COLORS.gray8
  },
  selectedTimeSlotText: {
    color: COLORS.brand,
    fontWeight: '600'
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray3
  },
  button: {
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    marginHorizontal: 4
  },
  primaryButton: {
    backgroundColor: '#059669' // green color to match other buttons
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.brand
  },
  disabledButton: {
    backgroundColor: COLORS.gray4,
    borderColor: COLORS.gray4
  },
  primaryButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 15
  },
  secondaryButtonText: {
    color: COLORS.brand,
    fontWeight: '600',
    fontSize: 15
  }
});

export default AppointmentRecommendationModal; 