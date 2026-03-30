import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Linking,
  Alert,
  Platform,
  ScrollView
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SIZES } from '../../constants/theme';
import { RootStackParamList } from '../../navigation/types';

// Define types for emergency service
type EmergencyServiceIcon = 'call-outline' | 'flask-outline' | 'people-outline' | 'medkit-outline';

interface EmergencyService {
  id: string;
  name: string;
  number: string;
  description: string;
  icon: EmergencyServiceIcon;
}

// List of emergency services
const emergencyServices: EmergencyService[] = [
  {
    id: '911',
    name: 'Emergency Services',
    number: '911',
    description: 'For life-threatening emergencies or situations requiring immediate assistance.',
    icon: 'call-outline'
  },
  {
    id: 'poison',
    name: 'Poison Control',
    number: '1-800-222-1222',
    description: 'For exposure to potentially harmful substances or poison information.',
    icon: 'flask-outline'
  },
  {
    id: 'crisis',
    name: 'Crisis Hotline',
    number: '1-800-273-8255',
    description: 'For mental health crises or suicidal thoughts.',
    icon: 'people-outline'
  },
  {
    id: 'nurse',
    name: 'Nurse Advice Line',
    number: '1-800-675-6110',
    description: 'For medical advice from a registered nurse.',
    icon: 'medkit-outline'
  }
];

/**
 * EmergencyCallScreen - Screen for emergency services contact information
 */
const EmergencyCallScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  
  // Handle back button press
  const handleBack = () => {
    navigation.goBack();
  };
  
  // Handle calling emergency service
  const handleCallService = (service: EmergencyService) => {
    Alert.alert(
      `Call ${service.name}`,
      `Are you sure you want to call ${service.name} at ${service.number}?`,
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Call',
          style: 'destructive',
          onPress: () => {
            const phoneNumber = service.number.replace(/[^\d+]/g, '');
            Linking.openURL(`tel:${phoneNumber}`);
          }
        }
      ]
    );
  };
  
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.title}>Emergency Services</Text>
          <View style={styles.placeholderRight} />
        </View>
        
        {/* Warning Banner */}
        <View style={styles.warningBanner}>
          <Ionicons name="warning" size={24} color={COLORS.white} />
          <Text style={styles.warningText}>
            If this is a life-threatening emergency, call 911 immediately.
          </Text>
        </View>
        
        {/* Emergency Services List */}
        <ScrollView style={styles.scrollView}>
          <View style={styles.content}>
            <Text style={styles.sectionTitle}>Available Emergency Services</Text>
            
            {emergencyServices.map((service) => (
              <TouchableOpacity
                key={service.id}
                style={styles.serviceCard}
                onPress={() => handleCallService(service)}
              >
                <View style={styles.serviceIconContainer}>
                  <Ionicons name={service.icon} size={24} color={COLORS.error} />
                </View>
                <View style={styles.serviceInfo}>
                  <Text style={styles.serviceName}>{service.name}</Text>
                  <Text style={styles.serviceNumber}>{service.number}</Text>
                  <Text style={styles.serviceDescription}>{service.description}</Text>
                </View>
                <View style={styles.callIconContainer}>
                  <Ionicons name="call" size={20} color={COLORS.white} />
                </View>
              </TouchableOpacity>
            ))}
            
            <View style={styles.disclaimer}>
              <Ionicons name="information-circle" size={16} color={COLORS.gray6} />
              <Text style={styles.disclaimerText}>
                This app is not a replacement for professional medical help. 
                If you are experiencing a medical emergency, please call 911 or go to your nearest emergency room.
              </Text>
            </View>
          </View>
        </ScrollView>
        
        {/* Return to Chat Button */}
        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={styles.returnButton}
            onPress={handleBack}
          >
            <Text style={styles.returnButtonText}>Return to Chat</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.error,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.gray1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.error,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    padding: 8,
  },
  title: {
    ...FONTS.title3,
    color: COLORS.white,
  },
  placeholderRight: {
    width: 40,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.error,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  warningText: {
    ...FONTS.headline,
    color: COLORS.white,
    marginLeft: 8,
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  sectionTitle: {
    ...FONTS.title3,
    color: COLORS.gray8,
    marginBottom: 16,
  },
  serviceCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  serviceIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.errorLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  serviceInfo: {
    flex: 1,
  },
  serviceName: {
    ...FONTS.headline,
    color: COLORS.gray8,
    marginBottom: 4,
  },
  serviceNumber: {
    ...FONTS.subhead,
    color: COLORS.error,
    fontWeight: '600',
    marginBottom: 4,
  },
  serviceDescription: {
    ...FONTS.footnote,
    color: COLORS.gray7,
  },
  callIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.error,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  disclaimer: {
    flexDirection: 'row',
    backgroundColor: COLORS.gray1,
    padding: 16,
    borderRadius: 8,
    marginTop: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  disclaimerText: {
    ...FONTS.caption,
    color: COLORS.gray6,
    marginLeft: 8,
    flex: 1,
  },
  bottomContainer: {
    padding: 16,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  returnButton: {
    backgroundColor: COLORS.gray1,
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  returnButtonText: {
    ...FONTS.headline,
    color: COLORS.gray7,
  }
});

export default EmergencyCallScreen; 