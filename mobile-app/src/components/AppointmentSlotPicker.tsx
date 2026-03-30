import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ActivityIndicator,
  ScrollView,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getAvailableAppointmentSlots, mapSeverityToUrgency } from '../services/appointments';
import { formatTimeString } from '../services/formatting';
import { COLORS, TEXT_COLORS } from '../constants/colors';

interface TimeSlot {
  id: string;
  startTime: string;
  endTime: string;
  available: boolean;
  doctorId?: string;
}

interface AppointmentSlot {
  id: string;
  date: string;
  day: number;
  month: string;
  weekday: string;
  time: string;
  displayText: string;
  doctorId?: string;
}

interface AppointmentSlotPickerProps {
  severity: string;
  onSelectSlot: (slot: AppointmentSlot) => void;
  onCancel: () => void;
}

const AppointmentSlotPicker: React.FC<AppointmentSlotPickerProps> = ({ 
  severity, 
  onSelectSlot, 
  onCancel 
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [availableDays, setAvailableDays] = useState<any[]>([]);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  
  useEffect(() => {
    fetchAvailableSlots();
  }, [severity]);
  
  const fetchAvailableSlots = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Map the severity to urgency level
      const urgency = mapSeverityToUrgency(severity);
      
      // Fetch available slots
      const response = await getAvailableAppointmentSlots(urgency);
      
      console.log('API response for available slots:', JSON.stringify(response, null, 2).substring(0, 500) + '...');
      
      // Check if we have a valid response with available slots
      if (response?.availableSlots?.length > 0) {
        setAvailableDays(response.availableSlots);
        // Select the first day by default
        setSelectedDay(response.availableSlots[0].date);
        console.log('Using real appointment slots from API');
      } else {
        // No slots available - show meaningful message to user
        setAvailableDays([]);
        setError('No available appointment slots found. Please try again later or contact support.');
      }
    } catch (err) {
      console.error('Error fetching appointment slots:', err);
      setError('Could not load appointment slots. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };
  
  const handleSelectSlot = (slot: TimeSlot) => {
    if (!slot.available) {
      Alert.alert('Slot Unavailable', 'This time slot is already booked. Please select another time.');
      return;
    }
    
    const selectedDayData = availableDays.find(day => day.date === selectedDay);
    
    if (selectedDayData) {
      const appointmentSlot: AppointmentSlot = {
        id: slot.id,
        date: selectedDayData.date,
        day: selectedDayData.day,
        month: selectedDayData.month,
        weekday: selectedDayData.weekday,
        time: slot.startTime,
        displayText: `${selectedDayData.weekday}, ${selectedDayData.month} ${selectedDayData.day} at ${formatTimeString(slot.startTime)}`,
        doctorId: slot.doctorId
      };
      
      onSelectSlot(appointmentSlot);
    }
  };
  
  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Available Appointments</Text>
          <TouchableOpacity onPress={onCancel} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={TEXT_COLORS.primary} />
          </TouchableOpacity>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.brand} />
          <Text style={styles.loadingText}>Loading available appointments...</Text>
        </View>
      </View>
    );
  }
  
  if (error || availableDays.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Available Appointments</Text>
          <TouchableOpacity onPress={onCancel} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={TEXT_COLORS.primary} />
          </TouchableOpacity>
        </View>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={48} color={COLORS.error} />
          <Text style={styles.errorText}>{error || 'No appointment slots are currently available.'}</Text>
          <TouchableOpacity 
            style={styles.retryButton}
            onPress={fetchAvailableSlots}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }
  
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Available Appointments</Text>
        <TouchableOpacity onPress={onCancel} style={styles.closeButton}>
          <Ionicons name="close" size={24} color={TEXT_COLORS.primary} />
        </TouchableOpacity>
      </View>
      
      {/* Day selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.daySelector}>
        {availableDays.map(day => (
          <TouchableOpacity
            key={day.date}
            style={[
              styles.dayButton,
              selectedDay === day.date && styles.selectedDayButton
            ]}
            onPress={() => setSelectedDay(day.date)}
          >
            <Text style={[
              styles.dayName,
              selectedDay === day.date && styles.selectedDayText
            ]}>
              {day.weekday}
            </Text>
            <Text style={[
              styles.dayDate,
              selectedDay === day.date && styles.selectedDayText
            ]}>
              {day.month} {day.day}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      
      {/* Time slots */}
      <ScrollView style={styles.timeSlotContainer}>
        {selectedDay && availableDays.find(day => day.date === selectedDay)?.slots.map((slot: TimeSlot) => (
          <TouchableOpacity
            key={slot.id}
            style={[
              styles.timeSlot,
              !slot.available && styles.unavailableTimeSlot
            ]}
            onPress={() => handleSelectSlot(slot)}
            disabled={!slot.available}
          >
            <Text style={[
              styles.timeText,
              !slot.available && styles.unavailableTimeText
            ]}>
              {formatTimeString(slot.startTime)} - {formatTimeString(slot.endTime)}
            </Text>
            {!slot.available && (
              <Text style={styles.bookedText}>Booked</Text>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    maxHeight: '80%',
    width: '90%',
    alignSelf: 'center'
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: TEXT_COLORS.primary
  },
  closeButton: {
    padding: 4
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24
  },
  loadingText: {
    marginTop: 12,
    color: TEXT_COLORS.primary,
    fontSize: 16
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24
  },
  errorText: {
    marginTop: 12,
    color: COLORS.error,
    fontSize: 16,
    textAlign: 'center'
  },
  retryButton: {
    marginTop: 16,
    backgroundColor: COLORS.brand,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: 'bold'
  },
  daySelector: {
    flexDirection: 'row',
    marginBottom: 16
  },
  dayButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 8,
    backgroundColor: '#f0f0f0'
  },
  selectedDayButton: {
    backgroundColor: COLORS.brand
  },
  dayName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: TEXT_COLORS.primary
  },
  dayDate: {
    fontSize: 12,
    color: TEXT_COLORS.light
  },
  selectedDayText: {
    color: '#fff'
  },
  timeSlotContainer: {
    maxHeight: 300
  },
  timeSlot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 8,
    borderRadius: 8,
    backgroundColor: '#f8f8f8',
    borderWidth: 1,
    borderColor: '#e0e0e0'
  },
  unavailableTimeSlot: {
    backgroundColor: '#f0f0f0',
    borderColor: '#e0e0e0'
  },
  timeText: {
    fontSize: 16,
    color: TEXT_COLORS.primary
  },
  unavailableTimeText: {
    color: TEXT_COLORS.light
  },
  bookedText: {
    fontSize: 12,
    color: COLORS.error,
    fontWeight: 'bold'
  }
});

export default AppointmentSlotPicker; 