import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../../navigation/AppNavigator';

type Props = BottomTabScreenProps<MainTabParamList, 'Home'>;

const HomeScreen = ({ navigation }: Props) => {
  // Mock data for upcoming appointments
  const upcomingAppointments = [
    {
      id: '1',
      doctorName: 'Dr. Sarah Johnson',
      specialty: 'Cardiologist',
      date: 'May 15, 2023',
      time: '10:00 AM',
      imageUrl: 'https://randomuser.me/api/portraits/women/44.jpg',
    },
    {
      id: '2',
      doctorName: 'Dr. Michael Chen',
      specialty: 'Dermatologist',
      date: 'May 18, 2023',
      time: '2:30 PM',
      imageUrl: 'https://randomuser.me/api/portraits/men/32.jpg',
    },
  ];

  // Mock data for health tips
  const healthTips = [
    {
      id: '1',
      title: 'Stay Hydrated',
      description: 'Drink at least 8 glasses of water daily to maintain optimal health.',
      icon: '💧',
    },
    {
      id: '2',
      title: 'Regular Exercise',
      description: 'Aim for at least 30 minutes of moderate exercise 5 days a week.',
      icon: '🏃',
    },
    {
      id: '3',
      title: 'Balanced Diet',
      description: 'Include fruits, vegetables, whole grains, and lean proteins in your meals.',
      icon: '🥗',
    },
  ];

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Hello, John</Text>
        <Text style={styles.subGreeting}>How are you feeling today?</Text>
      </View>

      {/* Quick Actions */}
      <View style={styles.quickActionsContainer}>
        <TouchableOpacity 
          style={styles.quickActionButton}
          onPress={() => navigation.navigate('Appointments')}
        >
          <View style={styles.quickActionIcon}>
            <Text style={styles.iconText}>📅</Text>
          </View>
          <Text style={styles.quickActionText}>Book Appointment</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.quickActionButton}
          onPress={() => navigation.navigate('Chat')}
        >
          <View style={styles.quickActionIcon}>
            <Text style={styles.iconText}>💬</Text>
          </View>
          <Text style={styles.quickActionText}>Chat with Doctor</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.quickActionButton}
          onPress={() => {/* TODO: Implement */}}
        >
          <View style={styles.quickActionIcon}>
            <Text style={styles.iconText}>💊</Text>
          </View>
          <Text style={styles.quickActionText}>Medications</Text>
        </TouchableOpacity>
      </View>

      {/* Upcoming Appointments */}
      <View style={styles.sectionContainer}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Upcoming Appointments</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Appointments')}>
            <Text style={styles.seeAllText}>See All</Text>
          </TouchableOpacity>
        </View>

        {upcomingAppointments.length > 0 ? (
          upcomingAppointments.map(appointment => (
            <View key={appointment.id} style={styles.appointmentCard}>
              <Image 
                source={{ uri: appointment.imageUrl }} 
                style={styles.doctorImage} 
              />
              <View style={styles.appointmentInfo}>
                <Text style={styles.doctorName}>{appointment.doctorName}</Text>
                <Text style={styles.appointmentSpecialty}>{appointment.specialty}</Text>
                <View style={styles.appointmentTimeContainer}>
                  <Text style={styles.appointmentDate}>{appointment.date}</Text>
                  <Text style={styles.appointmentTime}>{appointment.time}</Text>
                </View>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.noAppointmentsText}>No upcoming appointments</Text>
        )}
      </View>

      {/* Health Tips */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Health Tips</Text>
        
        {healthTips.map(tip => (
          <View key={tip.id} style={styles.tipCard}>
            <Text style={styles.tipIcon}>{tip.icon}</Text>
            <View style={styles.tipContent}>
              <Text style={styles.tipTitle}>{tip.title}</Text>
              <Text style={styles.tipDescription}>{tip.description}</Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 20,
    backgroundColor: '#4a90e2',
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  subGreeting: {
    fontSize: 16,
    color: '#e6e6e6',
    marginTop: 5,
  },
  quickActionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 15,
    backgroundColor: '#fff',
    borderRadius: 10,
    margin: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  quickActionButton: {
    alignItems: 'center',
    flex: 1,
  },
  quickActionIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f0f7ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconText: {
    fontSize: 24,
  },
  quickActionText: {
    fontSize: 12,
    textAlign: 'center',
    color: '#333',
  },
  sectionContainer: {
    backgroundColor: '#fff',
    borderRadius: 10,
    margin: 15,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  seeAllText: {
    color: '#4a90e2',
    fontSize: 14,
  },
  appointmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  doctorImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 15,
  },
  appointmentInfo: {
    flex: 1,
  },
  doctorName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  appointmentSpecialty: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  appointmentTimeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  appointmentDate: {
    fontSize: 14,
    color: '#4a90e2',
  },
  appointmentTime: {
    fontSize: 14,
    color: '#4a90e2',
  },
  noAppointmentsText: {
    textAlign: 'center',
    color: '#666',
    fontStyle: 'italic',
    padding: 10,
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
  },
  tipIcon: {
    fontSize: 30,
    marginRight: 15,
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  tipDescription: {
    fontSize: 14,
    color: '#666',
  },
});

export default HomeScreen; 