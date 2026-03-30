import React from 'react';
import { 
  View, 
  Text, 
  Modal, 
  StyleSheet, 
  TouchableOpacity,
  ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS } from '../constants/theme';
import { StructuredSymptomData, AppointmentRecommendation } from '../hooks/useChatMessages';

interface SymptomSummaryModalProps {
  visible: boolean;
  onClose: () => void;
  symptomData: StructuredSymptomData | null;
  onScheduleAppointment: () => void;
}

const SymptomSummaryModal: React.FC<SymptomSummaryModalProps> = ({ 
  visible, 
  onClose,
  symptomData,
  onScheduleAppointment
}) => {
  if (!symptomData) return null;
  
  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'urgent': return styles.urgentSeverity;
      case 'moderate': return styles.moderateSeverity;
      case 'minor': return styles.mildSeverity;
      default: return styles.mildSeverity;
    }
  };
  
  const getSeverityDescription = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'urgent': return 'Requires timely medical attention';
      case 'moderate': return 'Should be evaluated by a healthcare provider';
      case 'minor': return 'May be manageable with self-care';
      default: return '';
    }
  };
  
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.headerContainer}>
            <Text style={styles.modalTitle}>Symptom Summary</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={COLORS.gray7} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.summaryScrollView}>
            {/* Overall Assessment Section */}
            <View style={styles.assessmentContainer}>
              <View style={[styles.severityBadge, getSeverityColor(symptomData.severity)]}>
                <Text style={styles.severityText}>{symptomData.severity.toUpperCase()}</Text>
              </View>
              <Text style={styles.assessmentDescription}>
                {getSeverityDescription(symptomData.severity)}
              </Text>
            </View>
            
            {/* Main Complaint */}
            {symptomData.chiefComplaint && (
              <View style={styles.summarySection}>
                <Text style={styles.sectionTitle}>Chief Complaint</Text>
                <Text style={styles.summaryItem}>{symptomData.chiefComplaint}</Text>
              </View>
            )}
            
            {/* Symptoms */}
            {symptomData.symptoms && symptomData.symptoms.length > 0 && (
              <View style={styles.summarySection}>
                <Text style={styles.sectionTitle}>Symptoms</Text>
                {symptomData.symptoms.map((symptomItem, index) => (
                  <View key={index} style={styles.symptomCard}>
                    <Text style={styles.symptomName}>{symptomItem.name}</Text>
                    <View style={styles.symptomDetails}>
                      {symptomItem.duration && (
                        <View style={styles.symptomAttribute}>
                          <Text style={styles.attributeLabel}>Duration:</Text>
                          <Text style={styles.attributeValue}>{symptomItem.duration}</Text>
                        </View>
                      )}
                      {symptomItem.severity && (
                        <View style={styles.symptomAttribute}>
                          <Text style={styles.attributeLabel}>Severity:</Text>
                          <Text style={styles.attributeValue}>{symptomItem.severity}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            )}
            
            {/* Medical History */}
            {symptomData.medicalHistory && symptomData.medicalHistory.length > 0 && (
              <View style={styles.summarySection}>
                <Text style={styles.sectionTitle}>Medical History</Text>
                {symptomData.medicalHistory.map((item, index) => (
                  <Text key={index} style={styles.summaryItem}>• {item}</Text>
                ))}
              </View>
            )}
            
            {/* Recommendations */}
            {symptomData.recommendedActions && symptomData.recommendedActions.length > 0 && (
              <View style={styles.summarySection}>
                <Text style={styles.sectionTitle}>Recommendations</Text>
                {symptomData.recommendedActions.map((action, index) => (
                  <Text key={index} style={styles.summaryItem}>• {action}</Text>
                ))}
              </View>
            )}
          </ScrollView>
          
          <View style={styles.summaryActions}>
            <TouchableOpacity 
              style={[styles.button, styles.primaryButton]} 
              onPress={onScheduleAppointment}
            >
              <Ionicons name="calendar" size={18} color="white" style={styles.buttonIcon} />
              <Text style={styles.buttonText}>Schedule Appointment</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.button, styles.secondaryButton]} 
              onPress={onClose}
            >
              <Text style={styles.secondaryButtonText}>Continue Chat</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    width: '100%',
    maxHeight: '80%',
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.gray8,
  },
  closeButton: {
    padding: 5,
  },
  summaryScrollView: {
    maxHeight: 400,
    marginBottom: 20,
  },
  assessmentContainer: {
    backgroundColor: COLORS.gray1,
    borderRadius: 10,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
  },
  severityBadge: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginBottom: 8,
  },
  severityText: {
    fontWeight: 'bold',
    fontSize: 16,
    color: 'white',
  },
  assessmentDescription: {
    fontSize: 14,
    textAlign: 'center',
    color: COLORS.gray7,
  },
  summarySection: {
    marginBottom: 16,
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.gray2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    color: COLORS.gray8,
  },
  summaryItem: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.gray8,
    marginBottom: 4,
  },
  symptomCard: {
    marginBottom: 12,
    padding: 10,
    backgroundColor: COLORS.gray1,
    borderRadius: 8,
  },
  symptomName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.gray8,
    marginBottom: 4,
  },
  symptomDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  symptomAttribute: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  attributeLabel: {
    fontSize: 14,
    color: COLORS.gray7,
    marginRight: 4,
  },
  attributeValue: {
    fontSize: 14,
    color: COLORS.gray8,
    fontWeight: '500',
  },
  mildSeverity: {
    backgroundColor: '#10b981', // green
  },
  moderateSeverity: {
    backgroundColor: '#f59e0b', // yellow/amber
  },
  urgentSeverity: {
    backgroundColor: '#ef4444', // red
  },
  summaryActions: {
    flexDirection: 'column',
    gap: 12,
  },
  button: {
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  primaryButton: {
    backgroundColor: '#059669', // green
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.brand,
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  buttonIcon: {
    marginRight: 8,
  },
  secondaryButtonText: {
    color: COLORS.brand,
    fontWeight: '600',
    fontSize: 16,
  },
});

export default SymptomSummaryModal; 