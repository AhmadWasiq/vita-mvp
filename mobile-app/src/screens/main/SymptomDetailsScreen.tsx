import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SIZES, SHADOWS } from '../../constants/theme';
import { RootStackParamList } from '../../navigation/types';
import Card from '../../components/Card';

type SymptomDetailsScreenRouteProp = RouteProp<RootStackParamList, 'SymptomDetails'>;

/**
 * SymptomDetailsScreen - Displays the structured symptom data extracted by the LLM
 * 
 * This is mainly for demonstration purposes in the mobile app, as the primary
 * consumer of this data would be healthcare providers in the web app.
 */
const SymptomDetailsScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<SymptomDetailsScreenRouteProp>();
  const { symptomData, sessionId } = route.params;

  // Handle back button press
  const handleBack = () => {
    navigation.goBack();
  };

  // Handle scheduling appointment from symptom details
  const handleScheduleAppointment = () => {
    navigation.navigate('AppointmentSchedulingScreen', {
      symptomData: symptomData,
      sessionId: sessionId
    });
  };

  // Render a section if data exists
  const renderSection = (title: string, data: any, formatter?: (data: any) => React.ReactNode) => {
    if (!data || (Array.isArray(data) && data.length === 0)) {
      return null;
    }

    return (
      <Card style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {formatter ? formatter(data) : (
          <Text style={styles.sectionContent}>
            {typeof data === 'string' ? data : JSON.stringify(data, null, 2)}
          </Text>
        )}
      </Card>
    );
  };

  // Format symptoms array
  const formatSymptoms = (symptoms: any[]) => {
    return (
      <View>
        {symptoms.map((symptom, index) => (
          <View key={index} style={styles.itemContainer}>
            <Text style={styles.itemName}>{symptom.name}</Text>
            {symptom.severity && (
              <View style={styles.severityContainer}>
                <Text style={styles.severityLabel}>Severity: </Text>
                <Text 
                  style={[
                    styles.severityValue,
                    symptom.severity.toLowerCase() === 'severe' ? styles.severeSeverity :
                    symptom.severity.toLowerCase() === 'moderate' ? styles.moderateSeverity :
                    styles.mildSeverity
                  ]}
                >
                  {symptom.severity}
                </Text>
              </View>
            )}
            {symptom.duration && (
              <Text style={styles.itemDetail}>Duration: {symptom.duration}</Text>
            )}
            {symptom.description && (
              <Text style={styles.itemDetail}>Description: {symptom.description}</Text>
            )}
          </View>
        ))}
      </View>
    );
  };

  // Format medications array
  const formatMedications = (medications: string[]) => {
    return (
      <View>
        {medications.map((med, index) => (
          <Text key={index} style={styles.listItem}>• {med}</Text>
        ))}
      </View>
    );
  };

  // Format medical history array
  const formatMedicalHistory = (history: string[]) => {
    return (
      <View>
        {history.map((item, index) => (
          <Text key={index} style={styles.listItem}>• {item}</Text>
        ))}
      </View>
    );
  };

  // Format recommended actions
  const formatRecommendedActions = (actions: string[]) => {
    return (
      <View>
        {actions.map((action, index) => (
          <Text key={index} style={styles.actionItem}>
            <Ionicons name="checkmark-circle" size={16} color={COLORS.brand} /> {action}
          </Text>
        ))}
      </View>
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
          <Text style={styles.title}>Symptom Analysis</Text>
          <View style={styles.placeholderRight} />
        </View>

        {/* Content */}
        <ScrollView style={styles.scrollView}>
          {symptomData ? (
            <View style={styles.content}>
              {/* Chief Complaint */}
              {renderSection('Chief Complaint', symptomData.chiefComplaint)}

              {/* Symptoms */}
              {renderSection('Symptoms', symptomData.symptoms, formatSymptoms)}

              {/* Assessment Summary */}
              {renderSection('Assessment', symptomData.assessmentSummary)}

              {/* Severity */}
              {renderSection('Severity', symptomData.severity, (severity) => (
                <View style={styles.severityContainer}>
                  <Text 
                    style={[
                      styles.severity,
                      severity.toLowerCase() === 'severe' ? styles.severeSeverity :
                      severity.toLowerCase() === 'moderate' ? styles.moderateSeverity :
                      styles.mildSeverity
                    ]}
                  >
                    {severity}
                  </Text>
                </View>
              ))}

              {/* Medications */}
              {renderSection('Current Medications', symptomData.medications, formatMedications)}

              {/* Medical History */}
              {renderSection('Medical History', symptomData.medicalHistory, formatMedicalHistory)}

              {/* Recommended Actions */}
              {renderSection('Recommended Actions', symptomData.recommendedActions, formatRecommendedActions)}

              {/* See Appointment Button if recommended */}
              {symptomData.recommendedActions && 
               symptomData.recommendedActions.some((action: string) => 
                 action.toLowerCase().includes('doctor') || 
                 action.toLowerCase().includes('appointment')
               ) && (
                <TouchableOpacity
                  style={styles.scheduleButton}
                  onPress={handleScheduleAppointment}
                >
                  <Text style={styles.scheduleButtonText}>Schedule Appointment</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="information-circle-outline" size={64} color={COLORS.gray4} />
              <Text style={styles.emptyStateText}>No symptom data available.</Text>
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.brand,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.gray1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.brand,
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
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  sectionCard: {
    marginBottom: 16,
    borderRadius: SIZES.radius,
    backgroundColor: COLORS.white,
    ...SHADOWS.small,
  },
  sectionTitle: {
    ...FONTS.headline,
    color: COLORS.gray8,
    marginBottom: 8,
  },
  sectionContent: {
    ...FONTS.body,
    color: COLORS.gray7,
  },
  itemContainer: {
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  itemName: {
    ...FONTS.headline,
    color: COLORS.gray8,
    marginBottom: 4,
  },
  itemDetail: {
    ...FONTS.body,
    color: COLORS.gray7,
    marginTop: 4,
  },
  severityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  severityLabel: {
    ...FONTS.body,
    color: COLORS.gray7,
  },
  severityValue: {
    ...FONTS.subheadBold,
    marginLeft: 4,
  },
  severity: {
    ...FONTS.subheadBold,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
    overflow: 'hidden',
    textAlign: 'center',
  },
  severeSeverity: {
    color: COLORS.error,
    backgroundColor: COLORS.errorLight,
  },
  moderateSeverity: {
    color: COLORS.warning,
    backgroundColor: COLORS.gray2,
  },
  mildSeverity: {
    color: COLORS.success,
    backgroundColor: COLORS.gray1,
  },
  listItem: {
    ...FONTS.body,
    color: COLORS.gray7,
    marginBottom: 8,
    paddingLeft: 8,
  },
  actionItem: {
    ...FONTS.body,
    color: COLORS.gray8,
    marginBottom: 8,
  },
  scheduleButton: {
    backgroundColor: COLORS.brand,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: SIZES.radius,
    marginTop: 16,
    marginBottom: 32,
    alignItems: 'center',
    ...SHADOWS.small,
  },
  scheduleButtonText: {
    ...FONTS.headline,
    color: COLORS.white,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 48,
  },
  emptyStateText: {
    ...FONTS.body,
    color: COLORS.gray6,
    textAlign: 'center',
    marginTop: 16,
  },
});

export default SymptomDetailsScreen; 