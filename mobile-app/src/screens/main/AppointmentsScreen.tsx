import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
  Platform,
  Image,
  Animated,
  Easing,
  Alert,
  DeviceEventEmitter
} from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../../navigation/types';
import { COLORS, FONTS, SIZES, SHADOWS } from '../../constants/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';
import { getAvailableAppointmentSlots } from '../../services/appointments';
import { format } from 'date-fns';
import AsyncStorage from '@react-native-async-storage/async-storage';

// @ts-ignore - This type reference will be corrected when navigation types are fully defined
type Props = BottomTabScreenProps<MainTabParamList, 'Appointments'>;

type Appointment = {
  id: string;
  title: string;
  date: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  specialistType?: string;
  description?: string;
  symptoms?: string;
  animValue?: Animated.Value;
  doctorId?: string;
  time?: string;
  notes?: string;
};

interface Doctor {
  id: string;
  first_name: string;
  last_name: string;
  name?: string;
  specialty?: string;
  imageUrl?: string;
  rating?: number;
  experience?: string;
}

interface TimeSlot {
  id: string;
  startTime: string;
  endTime: string;
  available: boolean;
  doctorId?: string;
}

interface AvailableDay {
  date: string;
  day: number;
  month: string;
  weekday: string;
  slots: TimeSlot[];
}

const AppointmentsScreen = ({ navigation }: Props) => {
  // State for appointments
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // State for doctors and appointment slots
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [availableDays, setAvailableDays] = useState<AvailableDay[]>([]);
  const [isLoadingDoctors, setIsLoadingDoctors] = useState(false);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  
  // Animation for FAB
  const fabScaleAnim = useRef(new Animated.Value(1)).current;
  
  // Setup FAB animation
  useEffect(() => {
    // Create pulsating animation
    const pulseAnimation = Animated.sequence([
      Animated.timing(fabScaleAnim, {
        toValue: 1.1,
        duration: 800,
        useNativeDriver: true,
        easing: Easing.inOut(Easing.ease)
      }),
      Animated.timing(fabScaleAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
        easing: Easing.inOut(Easing.ease)
      })
    ]);
    
    // Loop the animation
    Animated.loop(pulseAnimation).start();
    
    return () => {
      // Clean up animation when component unmounts
      fabScaleAnim.stopAnimation();
    };
  }, []);
  
  // Fetch appointments on mount
  useEffect(() => {
    const fetchAppointments = async () => {
      setIsLoading(true);
      try {
        const response = await api.appointments.getAll();
        
        console.log('Appointments API response:', JSON.stringify(response, null, 2).substring(0, 200) + '...');
        console.log('Response success:', response.success);
        console.log('Response data keys:', response.data ? Object.keys(response.data) : 'no data');
        
        // Check if we have an authentication error
        if (!response.success && response.error && response.error.includes('Authentication')) {
          setError(response.error);
          setAppointments([]);
          setIsLoading(false);
          
          // Show alert to user
          Alert.alert(
            'Authentication Error',
            'Your session has expired. Please log in again.',
            [
              { 
                text: 'OK', 
                onPress: async () => {
                  // Clear the auth token and go back to login
                  await AsyncStorage.removeItem('authToken');
                  await AsyncStorage.removeItem('userId');
                  await AsyncStorage.removeItem('userRole');
                  
                  // Trigger auth check in app navigator
                  await AsyncStorage.setItem('auth_token_timestamp', '');
                }
              }
            ]
          );
          return;
        }
        
        // Debugging
        if (response && response.data && response.data.appointments) {
          console.log(`Found ${response.data.appointments.length} appointments in response`);
        }
        
        // Sometimes the API returns data in a nested format { data: { appointments: [] } }
        // And sometimes directly { appointments: [] }
        const appointmentsData = 
          (response.data?.appointments) || 
          (response.data?.data?.appointments) || 
          [];
        
        if (appointmentsData && appointmentsData.length > 0) {
          // Convert to our Appointment type and add animation values
          const fetchedAppointments = appointmentsData.map((appointment: any) => {
            console.log('Processing appointment:', JSON.stringify(appointment));
            // Ensure the appointment object has all required fields
            const formattedAppointment = {
              id: appointment.id || `temp-${Date.now()}`,
              title: appointment.title || 'Appointment',
              date: appointment.date || new Date().toISOString().split('T')[0],
              time: appointment.time || '12:00',
              status: appointment.status || 'scheduled',
              specialistType: appointment.specialistType || 'Doctor',
              description: appointment.description || '',
              symptoms: appointment.symptoms || '',
              doctorId: appointment.doctorId || '',
              animValue: new Animated.Value(1) // Start visible
            };
            
            return formattedAppointment;
          });
          
          console.log(`Loaded ${fetchedAppointments.length} appointments from API`);
          setAppointments(fetchedAppointments);
          setError(null);
        } else {
          console.log('No appointments found in API response');
          setAppointments([]);
        }
      } catch (error) {
        console.error('Error fetching appointments:', error);
        setError('Error connecting to server. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };
    
    // Fetch doctors for appointment booking
    const fetchDoctors = async () => {
      setIsLoadingDoctors(true);
      try {
        // Use the API to get real doctors
        const response = await api.user.getDoctors();
        
        if (response && response.success && Array.isArray(response.data?.doctors)) {
          console.log(`Loaded ${response.data.doctors.length} doctors from API`);
          setDoctors(response.data.doctors);
        } else {
          console.error('Invalid doctors response format:', response);
          // Fallback to empty doctors array
          setDoctors([]);
        }
      } catch (error) {
        console.error('Error fetching doctors:', error);
        setDoctors([]);
      } finally {
        setIsLoadingDoctors(false);
      }
    };
    
    // Initial data fetch
    fetchAppointments();
    fetchDoctors();
    
    // Set up auto-refresh every 30 seconds
    const refreshInterval = setInterval(() => {
      fetchAppointments();
    }, 30000);
    
    // Listen for appointment created events from the chat
    const appointmentCreatedListener = DeviceEventEmitter.addListener(
      'APPOINTMENT_CREATED',
      (data) => {
        console.log('Received APPOINTMENT_CREATED event:', data);
        // Refresh appointments list when a new appointment is created
        fetchAppointments();
      }
    );
    
    return () => {
      // Clean up the event listener when component unmounts
      appointmentCreatedListener.remove();
      // Clear the refresh interval
      clearInterval(refreshInterval);
    };
  }, []);
  
  // Animate appointments in when they load
  useEffect(() => {
    if (appointments && appointments.length > 0) {
      // Stagger animations for each appointment card
      appointments.forEach((appointment, index) => {
        if (appointment.animValue) {
          Animated.timing(appointment.animValue, {
            toValue: 1,
            duration: 300,
            delay: index * 150,
            useNativeDriver: true,
            easing: Easing.out(Easing.ease)
          }).start();
        }
      });
    }
  }, [appointments]);

  // State for appointments and filter
  const [filteredAppointments, setFilteredAppointments] = useState<Appointment[]>([]);
  const [activeFilter, setActiveFilter] = useState<'scheduled' | 'completed'>('scheduled');
  
  // Modal states
  const [isBookingModalVisible, setIsBookingModalVisible] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [appointmentReason, setAppointmentReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Animated value for list items
  const fadeAnim = useRef(new Animated.Value(1)).current;

  // Filter appointments based on selected filter
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setFilteredAppointments(
        appointments.filter(appointment => appointment.status === activeFilter)
      );
      
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });
  }, [activeFilter, appointments]);

  // Format date string to a more readable format
  const formatDate = (dateString: string) => {
    const options: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-US', options);
  };

  // Update the useEffect to fetch available slots when the booking modal opens
  useEffect(() => {
    const fetchAvailableSlots = async () => {
      if (!isBookingModalVisible) return;
      
      setIsLoadingSlots(true);
      try {
        console.log('Fetching available slots for appointment booking...');
        const response = await getAvailableAppointmentSlots('minor');
        console.log('API response for slots:', JSON.stringify(response).substring(0, 200) + '...');
        
        if (response.availableSlots && response.availableSlots.length > 0) {
          console.log(`Found ${response.availableSlots.length} days with available slots`);
          console.log('First day:', response.availableSlots[0].date);
          console.log('First day slots:', response.availableSlots[0].slots.length);
          
          setAvailableDays(response.availableSlots);
          
          // Select the first day by default if none is selected
          if (!selectedDate) {
            console.log('Setting default selected date:', response.availableSlots[0].date);
            setSelectedDate(response.availableSlots[0].date);
          }
          
          // Select the first doctor by default if none is selected
          if (doctors.length > 0 && !selectedDoctor) {
            console.log('Setting default doctor:', doctors[0].first_name, doctors[0].last_name);
            setSelectedDoctor(doctors[0]);
          }
        } else {
          console.log('No available slots found for appointments');
          setAvailableDays([]);
        }
      } catch (error) {
        console.error('Error fetching available slots:', error);
      } finally {
        setIsLoadingSlots(false);
      }
    };
    
    fetchAvailableSlots();
  }, [isBookingModalVisible, doctors]); // Run when modal opens or doctors change

  // Handle booking an appointment
  const handleBookAppointment = async () => {
    if (!selectedDate || !selectedTime) {
      Alert.alert("Error", "Please select a date and time.");
      return;
    }

    setIsSubmitting(true);

    try {
      // If no doctor is selected, try to use the first one from the list
      const effectiveDoctor = selectedDoctor || (doctors.length > 0 ? doctors[0] : null);
      
      if (!effectiveDoctor) {
        console.log('No doctor available, using a default doctor');
      }
      
      // Format the data for the API - keep it simple to ensure compatibility
      const appointmentData = {
        title: appointmentReason || "Medical appointment",
        reason: appointmentReason || "Regular checkup",
        doctorId: effectiveDoctor?.id || "default_doctor",
        date: `${selectedDate}T${selectedTime}:00`, // Combine date and time in ISO format
        specialistType: effectiveDoctor?.specialty || 'General Practitioner'
      };
      
      console.log('Booking appointment with data:', appointmentData);
      
      // Call the API to create the appointment
      const response = await api.appointments.create(appointmentData);
      
      if (response && response.success) {
        console.log('Appointment booked successfully:', response.data.appointment);
        
        // Add the new appointment to the list with animation
        const newAppointment: Appointment = {
          ...(response.data.appointment || {}),
          animValue: new Animated.Value(0)
        };
        
        // Update the appointments list
        setAppointments(prev => [...prev, newAppointment]);
        
        // Animate the new appointment
        if (newAppointment.animValue) {
          Animated.timing(newAppointment.animValue, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
            easing: Easing.out(Easing.ease)
          }).start();
        }
        
        // Reset form and close modal
        setSelectedDoctor(null);
        setSelectedDate('');
        setSelectedTime('');
        setAppointmentReason('');
        setIsBookingModalVisible(false);
        
        // Show success notification
        Alert.alert(
          "Success",
          `Appointment booked for ${formatDate(selectedDate)} at ${selectedTime}.`,
          [{ 
            text: "OK",
            onPress: async () => {
              // Refresh the appointments list to ensure we have the latest data
              try {
                const refreshResponse = await api.appointments.getAll();
                if (refreshResponse && refreshResponse.success && refreshResponse.data?.appointments) {
                  const refreshedAppointments = refreshResponse.data.appointments.map((appointment: any) => ({
                    ...appointment,
                    animValue: new Animated.Value(1)
                  }));
                  setAppointments(refreshedAppointments);
                }
              } catch (refreshError) {
                console.error('Error refreshing appointments:', refreshError);
              }
            }
          }]
        );
      } else {
        throw new Error(response?.error || 'Failed to book appointment');
      }
    } catch (error) {
      console.error('Error booking appointment:', error);
      Alert.alert("Error", "Could not book appointment. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle canceling an appointment
  const handleCancelAppointment = async (id: string) => {
    Alert.alert(
      "Cancel Appointment",
      "Are you sure you want to cancel this appointment?",
      [
        { text: "No", style: "cancel" },
        { 
          text: "Yes", 
          style: "destructive",
          onPress: async () => {
            try {
              // Call the API to cancel the appointment
              const response = await api.appointments.cancel(id);
              
              if (response && response.success) {
                // Update the appointment status locally
                setAppointments(prevAppointments => 
                  prevAppointments.map(app => 
                    app.id === id ? { ...app, status: 'cancelled' } : app
                  )
                );
                
                Alert.alert("Success", "Appointment cancelled successfully.");
              } else {
                throw new Error(response?.error || 'Failed to cancel appointment');
              }
            } catch (error) {
              console.error('Error cancelling appointment:', error);
              Alert.alert("Error", "Could not cancel appointment. Please try again.");
            }
          } 
        }
      ]
    );
  };

  // Handle rescheduling an appointment
  const handleRescheduleAppointment = (appointment: Appointment) => {
    // Find the doctor for this appointment
    const doctor = doctors.find(doc => doc.id === appointment.doctorId);
    
    if (doctor) {
      setSelectedDoctor(doctor);
      setSelectedDate(appointment.date);
      setSelectedTime(appointment.time || '');
      setAppointmentReason(appointment.notes || '');
      setIsBookingModalVisible(true);
    } else {
      Alert.alert("Error", "Could not find the doctor for this appointment.");
    }
  };

  // Available appointment times from a selected day
  const getAvailableTimesForSelectedDay = () => {
    if (!selectedDate) {
      console.log('No selected date');
      return [];
    }
    
    console.log('Selected date:', selectedDate);
    console.log('Available days:', availableDays.map(day => day.date));
    
    const selectedDayData = availableDays.find(day => day.date === selectedDate);
    if (!selectedDayData) {
      console.log('No matching day found for selected date:', selectedDate);
      return [];
    }
    
    console.log('Found matching day, slot count:', selectedDayData.slots.length);
    const availableSlots = selectedDayData.slots.filter(slot => slot.available);
    console.log('Available slots count:', availableSlots.length);
    
    return availableSlots.map(slot => ({
      time: slot.startTime,
      displayText: formatTimeString(slot.startTime)
    }));
  };
  
  // Format time string for display (e.g. "09:00" -> "9:00 AM")
  const formatTimeString = (timeStr: string) => {
    try {
      console.log('Formatting time string:', timeStr);
      // Handle different time formats
      if (!timeStr) return '';
      
      let hour = 0;
      let minute = '00';
      
      // Handle different time formats: HH:MM, HH:MM:SS, etc.
      if (timeStr.includes(':')) {
        const parts = timeStr.split(':');
        hour = parseInt(parts[0]);
        minute = parts[1].padStart(2, '0');
      } else {
        // Try to parse as a number of hours
        hour = parseInt(timeStr);
      }
      
      if (isNaN(hour)) return timeStr;
      
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const hour12 = hour % 12 || 12;
      return `${hour12}:${minute} ${ampm}`;
    } catch (e) {
      console.error('Error formatting time:', e);
      return timeStr;
    }
  };

  // Replace the getAvailableDates function with one that uses the API data
  const getAvailableDates = () => {
    // If we have availability data from the API, use those dates
    if (availableDays && availableDays.length > 0) {
      return availableDays.map(day => ({
        date: day.date,
        day: new Date(day.date).getDate(),
        month: day.month.substring(0, 3), // Get first 3 chars of month name
        weekday: day.weekday.substring(0, 3) // Get first 3 chars of weekday
      }));
    }
    
    // Fallback to generated dates if no API data is available
    const dates = [];
    const today = new Date();
    
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      dates.push({
        date: date.toISOString().split('T')[0],
        day: date.getDate(),
        month: date.toLocaleDateString('en-US', { month: 'short' }),
        weekday: date.toLocaleDateString('en-US', { weekday: 'short' })
      });
    }
    
    return dates;
  };

  // Ensure selected date and date from API are in same format
  const onSelectDate = (date: string) => {
    console.log('Date selected:', date);
    setSelectedDate(date);
    setSelectedTime(''); // Clear selected time when date changes
  };

  // Render date selection
  const renderDateItem = ({ item }: { item: any }) => {
    console.log('Rendering date item:', item);
    return (
      <TouchableOpacity
        style={[
          styles.dateCard,
          selectedDate === item.date && styles.selectedDateCard
        ]}
        onPress={() => onSelectDate(item.date)}
        disabled={isSubmitting}
      >
        <Text style={[
          styles.dateWeekday,
          selectedDate === item.date && styles.selectedDateText
        ]}>
          {item.weekday}
        </Text>
        <Text style={[
          styles.dateDay,
          selectedDate === item.date && styles.selectedDateText
        ]}>
          {item.day}
        </Text>
        <Text style={[
          styles.dateMonth,
          selectedDate === item.date && styles.selectedDateText
        ]}>
          {item.month}
        </Text>
      </TouchableOpacity>
    );
  };

  // Update the renderItem for doctor selection to display correct names
  const renderDoctorItem = ({ item }: { item: Doctor }) => {
    // Create display name from first_name and last_name
    const displayName = `Dr. ${item.first_name} ${item.last_name}`;
    
    return (
      <TouchableOpacity
        style={[
          styles.doctorCard,
          selectedDoctor?.id === item.id && styles.selectedDoctorCard
        ]}
        onPress={() => setSelectedDoctor(item)}
        disabled={isSubmitting}
      >
        <View style={styles.doctorImagePlaceholder}>
          <Text style={styles.doctorInitials}>
            {item.first_name.charAt(0)}{item.last_name.charAt(0)}
          </Text>
        </View>
        <Text style={styles.doctorCardName}>{displayName}</Text>
        <Text style={styles.doctorCardSpecialty}>{item.specialty || 'General Practitioner'}</Text>
      </TouchableOpacity>
    );
  };

  // Render appointment item
  const renderAppointmentItem = ({ item }: { item: Appointment }) => {
    const isScheduled = item.status === 'scheduled';
    const isCompleted = item.status === 'completed';
    const isCancelled = item.status === 'cancelled';
    
    // Animations
    const animatedStyle = {
      opacity: item.animValue,
      transform: [
        {
          translateY: item.animValue?.interpolate({
            inputRange: [0, 1],
            outputRange: [50, 0]
          }) || 0
        }
      ]
    };
    
    // Format date
    const appointmentDate = new Date(item.date);
    const formattedDate = format(appointmentDate, 'EEEE, MMMM d, yyyy');
    
    // Extract time from the ISO date string
    const formattedTime = format(appointmentDate, 'h:mm a');
    
    return (
      <Animated.View style={[styles.appointmentCard, animatedStyle]}>
        <View style={styles.cardHeader}>
          <View style={styles.doctorInfo}>
            {/* Doctor image placeholder */}
            <View style={styles.doctorImagePlaceholder}>
              <Text style={styles.doctorInitials}>
                {item.specialistType ? item.specialistType.charAt(0) : 'D'}
              </Text>
            </View>
            
            <View style={styles.doctorDetails}>
              <Text style={styles.doctorName}>{item.title}</Text>
              <Text style={styles.doctorSpecialty}>{item.specialistType || 'General Practitioner'}</Text>
            </View>
          </View>
          
          <View style={styles.statusContainer}>
            <View style={[
              styles.statusIndicator,
              isScheduled ? styles.scheduledStatus : isCompleted ? styles.completedStatus : styles.cancelledStatus
            ]} />
            <Text style={[
              styles.statusText,
              isScheduled ? styles.scheduledStatusText : isCompleted ? styles.completedStatusText : styles.cancelledStatusText
            ]}>
              {isScheduled ? 'Scheduled' : isCompleted ? 'Completed' : 'Cancelled'}
            </Text>
          </View>
        </View>
        
        <View style={styles.cardBody}>
          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={18} color={COLORS.brand} />
            <Text style={styles.infoText}>{formattedDate}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Ionicons name="time-outline" size={18} color={COLORS.brand} />
            <Text style={styles.infoText}>{formattedTime}</Text>
          </View>
          
          {item.description && (
            <View style={styles.infoRow}>
              <Ionicons name="document-text-outline" size={18} color={COLORS.brand} />
              <Text style={styles.infoText}>{item.description}</Text>
            </View>
          )}
        </View>
        
        {isScheduled && (
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.rescheduleButton]}
              onPress={() => handleRescheduleAppointment(item)}
            >
              <Text style={styles.actionButtonText}>Reschedule</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.actionButton, styles.cancelButton]}
              onPress={() => handleCancelAppointment(item.id)}
            >
              <Text style={styles.actionButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        )}
      </Animated.View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Appointments</Text>
      </View>

      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            activeFilter === 'scheduled' && styles.activeFilterButton
          ]}
          onPress={() => setActiveFilter('scheduled')}
        >
          <Text style={[
            styles.filterText,
            activeFilter === 'scheduled' && styles.activeFilterText
          ]}>
            Scheduled
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterButton,
            activeFilter === 'completed' && styles.activeFilterButton
          ]}
          onPress={() => setActiveFilter('completed')}
        >
          <Text style={[
            styles.filterText,
            activeFilter === 'completed' && styles.activeFilterText
          ]}>
            Completed
          </Text>
        </TouchableOpacity>
      </View>

      <Animated.View style={[styles.listContainer, { opacity: fadeAnim }]}>
        <FlatList
          data={filteredAppointments}
          renderItem={renderAppointmentItem}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          ListEmptyComponent={() => (
            <View style={styles.emptyContainer}>
              <Ionicons name="calendar-outline" size={60} color={COLORS.gray4} />
              <Text style={styles.emptyText}>No appointments found</Text>
              <Text style={styles.emptySubtext}>
                {activeFilter === 'scheduled'
                  ? "You don't have any scheduled appointments."
                  : "You don't have any completed appointments."}
              </Text>
            </View>
          )}
        />
      </Animated.View>
      
      {/* Floating Action Button for booking */}
      <Animated.View
        style={[
          styles.fabButton,
          {
            transform: [{ scale: fabScaleAnim }]
          }
        ]}
      >
        <TouchableOpacity
          style={styles.fabTouchable}
          onPress={() => {
            // Create a quick feedback animation
            Animated.sequence([
              Animated.timing(fabScaleAnim, {
                toValue: 0.8,
                duration: 100,
                useNativeDriver: true
              }),
              Animated.timing(fabScaleAnim, {
                toValue: 1,
                duration: 100,
                useNativeDriver: true
              })
            ]).start(() => {
              // Then show the modal
              setIsBookingModalVisible(true);
            });
          }}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={[COLORS.brandLight, COLORS.brand]}
            style={styles.fabGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Ionicons name="add" size={26} color={COLORS.white} />
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>

      {/* Booking Modal */}
      <Modal
        visible={isBookingModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsBookingModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <LinearGradient
              colors={[COLORS.brandLight, COLORS.brand]}
              style={styles.modalHeader}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.modalTitle}>Book Appointment</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setIsBookingModalVisible(false)}
                disabled={isSubmitting}
              >
                <Ionicons name="close" size={24} color={COLORS.white} />
              </TouchableOpacity>
            </LinearGradient>

            <ScrollView 
              style={styles.modalBody}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Select Doctor</Text>
                <FlatList
                  data={doctors}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  renderItem={renderDoctorItem}
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={styles.doctorList}
                />
              </View>

              <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Select Date</Text>
                <FlatList
                  data={getAvailableDates()}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  renderItem={renderDateItem}
                  keyExtractor={(item) => item.date}
                  contentContainerStyle={styles.dateList}
                />
              </View>

              <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Select Time</Text>
                <View style={styles.timeGrid}>
                  {getAvailableTimesForSelectedDay().map(({ time, displayText }) => (
                    <TouchableOpacity
                      key={time}
                      style={[
                        styles.timeCard,
                        selectedTime === time && styles.selectedTimeCard
                      ]}
                      onPress={() => setSelectedTime(time)}
                      disabled={isSubmitting}
                    >
                      <Text style={[
                        styles.timeText,
                        selectedTime === time && styles.selectedTimeText
                      ]}>
                        {displayText}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Reason for Visit</Text>
                <TextInput
                  style={styles.reasonInput}
                  placeholder="Briefly describe your reason for the visit"
                  placeholderTextColor={COLORS.gray5}
                  multiline
                  numberOfLines={3}
                  value={appointmentReason}
                  onChangeText={setAppointmentReason}
                  editable={!isSubmitting}
                />
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[
                  styles.confirmButton,
                  (!selectedDoctor || !selectedDate || !selectedTime) && styles.disabledButton,
                  isSubmitting && styles.loadingButton
                ]}
                onPress={handleBookAppointment}
                disabled={!selectedDoctor || !selectedDate || !selectedTime || isSubmitting}
              >
                <Text style={styles.confirmButtonText}>
                  {isSubmitting ? 'Booking...' : 'Confirm Appointment'}
                </Text>
                {isSubmitting && (
                  <Ionicons name="time-outline" size={20} color={COLORS.white} style={styles.loadingIcon} />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.gray1,
  },
  header: {
    ...SHADOWS.small,
    shadowColor: COLORS.brand,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    paddingHorizontal: SIZES.medium,
    paddingTop: SIZES.xl,
    paddingBottom: SIZES.medium,
    backgroundColor: COLORS.white,
  },
  title: {
    ...FONTS.title1,
    color: COLORS.gray8,
  },
  subtitle: {
    ...FONTS.body,
    color: COLORS.gray7,
    marginTop: 4,
  },
  content: {
    flex: 1,
    padding: SIZES.medium,
  },
  appointmentCard: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    marginBottom: SIZES.medium,
    overflow: 'hidden',
    ...SHADOWS.small,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SIZES.medium,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray2,
  },
  doctorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  doctorImagePlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.gray2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  doctorInitials: {
    ...FONTS.title3,
    color: COLORS.brand,
  },
  doctorDetails: {
    flex: 1,
    marginLeft: SIZES.small,
  },
  doctorName: {
    ...FONTS.title3,
    color: COLORS.gray8,
  },
  doctorSpecialty: {
    ...FONTS.body,
    color: COLORS.gray7,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 5,
  },
  scheduledStatus: {
    backgroundColor: COLORS.brand,
  },
  completedStatus: {
    backgroundColor: COLORS.success,
  },
  cancelledStatus: {
    backgroundColor: COLORS.error,
  },
  statusText: {
    ...FONTS.caption,
  },
  scheduledStatusText: {
    color: COLORS.brand,
  },
  completedStatusText: {
    color: COLORS.success,
  },
  cancelledStatusText: {
    color: COLORS.error,
  },
  cardBody: {
    padding: SIZES.medium,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.small,
  },
  infoText: {
    ...FONTS.body,
    color: COLORS.gray7,
    marginLeft: 8,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: SIZES.small,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray2,
  },
  actionButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SIZES.small,
    borderRadius: SIZES.radiusSmall,
    marginHorizontal: SIZES.small / 2,
  },
  rescheduleButton: {
    backgroundColor: COLORS.brand,
  },
  cancelButton: {
    backgroundColor: COLORS.error,
  },
  actionButtonText: {
    ...FONTS.subhead,
    color: COLORS.white,
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.xl,
  },
  emptyText: {
    ...FONTS.title3,
    color: COLORS.gray7,
    textAlign: 'center',
    marginBottom: SIZES.small,
  },
  emptySubtext: {
    ...FONTS.body,
    color: COLORS.gray6,
    textAlign: 'center',
    marginBottom: SIZES.large,
  },
  addButton: {
    backgroundColor: COLORS.brand,
    paddingHorizontal: SIZES.large,
    paddingVertical: SIZES.medium,
    borderRadius: SIZES.radius,
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButtonText: {
    ...FONTS.subhead,
    color: COLORS.white,
    marginLeft: SIZES.small,
  },
  filterContainer: {
    flexDirection: 'row',
    marginBottom: SIZES.medium,
  },
  filterButton: {
    paddingVertical: SIZES.small,
    paddingHorizontal: SIZES.medium,
    marginRight: SIZES.small,
    borderRadius: SIZES.radiusSmall,
    backgroundColor: COLORS.gray2,
  },
  activeFilterButton: {
    backgroundColor: COLORS.brand,
  },
  filterText: {
    ...FONTS.subhead,
    color: COLORS.gray7,
  },
  activeFilterText: {
    color: COLORS.white,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingIcon: {
    marginBottom: SIZES.medium,
  },
  bookButton: {
    borderRadius: SIZES.radius,
    overflow: 'hidden',
  },
  bookButtonGradient: {
    flexDirection: 'row',
    paddingHorizontal: SIZES.medium,
    paddingVertical: SIZES.small,
    borderRadius: SIZES.radius,
    alignItems: 'center',
  },
  bookButtonText: {
    ...FONTS.subheadBold,
    color: COLORS.white,
    marginLeft: 5,
  },
  listContainer: {
    flex: 1,
  },
  list: {
    padding: SIZES.padding,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: SIZES.radius,
    borderTopRightRadius: SIZES.radius,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopLeftRadius: SIZES.radius,
    borderTopRightRadius: SIZES.radius,
    paddingVertical: SIZES.medium,
    paddingHorizontal: SIZES.padding,
  },
  modalTitle: {
    ...FONTS.title3,
    color: COLORS.white,
  },
  closeButton: {
    padding: SIZES.small,
  },
  modalBody: {
    maxHeight: '60%',
  },
  sectionContainer: {
    padding: SIZES.padding,
  },
  sectionTitle: {
    ...FONTS.bodyBold,
    color: COLORS.gray8,
    marginBottom: SIZES.small,
  },
  doctorList: {
    paddingVertical: SIZES.small,
  },
  doctorCard: {
    width: 120,
    backgroundColor: COLORS.gray1,
    padding: SIZES.small,
    marginRight: SIZES.small,
    borderRadius: SIZES.radiusSmall,
    alignItems: 'center',
  },
  selectedDoctorCard: {
    backgroundColor: COLORS.brandLight,
    borderWidth: 1,
    borderColor: COLORS.brand,
  },
  doctorCardImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginBottom: SIZES.small,
  },
  doctorCardName: {
    ...FONTS.subheadBold,
    color: COLORS.gray8,
    textAlign: 'center',
    marginBottom: 2,
  },
  doctorCardSpecialty: {
    ...FONTS.caption,
    color: COLORS.gray6,
    textAlign: 'center',
    marginBottom: SIZES.small,
  },
  doctorCardRating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  doctorCardRatingText: {
    ...FONTS.caption,
    color: COLORS.gray7,
    marginLeft: 3,
  },
  dateList: {
    paddingVertical: SIZES.small,
  },
  dateCard: {
    width: 70,
    height: 90,
    backgroundColor: COLORS.gray1,
    marginRight: SIZES.small,
    borderRadius: SIZES.radiusSmall,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedDateCard: {
    backgroundColor: COLORS.brandLight,
    borderWidth: 1,
    borderColor: COLORS.brand,
  },
  dateWeekday: {
    ...FONTS.caption,
    color: COLORS.gray7,
    marginBottom: 4,
  },
  dateDay: {
    ...FONTS.title2,
    color: COLORS.gray8,
  },
  dateMonth: {
    ...FONTS.caption,
    color: COLORS.gray7,
    marginTop: 4,
  },
  selectedDateText: {
    color: COLORS.brand,
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -SIZES.small,
  },
  timeCard: {
    width: '31%',
    backgroundColor: COLORS.gray1,
    padding: SIZES.small,
    margin: '1%',
    borderRadius: SIZES.radiusSmall,
    alignItems: 'center',
  },
  selectedTimeCard: {
    backgroundColor: COLORS.brandLight,
    borderWidth: 1,
    borderColor: COLORS.brand,
  },
  timeText: {
    ...FONTS.subhead,
    color: COLORS.gray7,
  },
  selectedTimeText: {
    color: COLORS.brand,
    ...FONTS.subheadBold,
  },
  reasonInput: {
    ...FONTS.body,
    backgroundColor: COLORS.gray1,
    borderRadius: SIZES.radiusSmall,
    padding: SIZES.medium,
    height: 100,
    textAlignVertical: 'top',
    color: COLORS.gray8,
  },
  modalFooter: {
    padding: SIZES.padding,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray2,
  },
  confirmButton: {
    backgroundColor: COLORS.brand,
    paddingVertical: SIZES.medium,
    borderRadius: SIZES.radius,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  disabledButton: {
    backgroundColor: COLORS.gray4,
  },
  loadingButton: {
    backgroundColor: COLORS.brandLight,
  },
  confirmButtonText: {
    ...FONTS.subheadBold,
    color: COLORS.white,
  },
  fabButton: {
    position: 'absolute',
    bottom: SIZES.padding,
    right: SIZES.padding,
    width: 60,
    height: 60,
    borderRadius: 30,
    overflow: 'hidden',
    ...SHADOWS.medium,
    shadowColor: COLORS.brand,
    elevation: 8,
    backgroundColor: COLORS.white,
  },
  fabTouchable: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default AppointmentsScreen; 