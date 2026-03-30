import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SIZES } from '../../constants/theme';
import { StructuredSymptomData } from '../../hooks/useChatMessages';

interface SymptomDataCardProps {
  symptomData: StructuredSymptomData;
  onDismiss?: () => void;
  onViewDetails?: () => void;
}

/**
 * A card component to display the structured symptom data extracted by the LLM
 */
const SymptomDataCard: React.FC<SymptomDataCardProps> = ({
  symptomData,
  onDismiss,
  onViewDetails,
}) => {
  // Get appropriate severity color
  const getSeverityColor = (severity: 'minor' | 'moderate' | 'urgent') => {
    switch (severity) {
      case 'urgent':
        return COLORS.error;
      case 'moderate':
        return COLORS.warning;
      case 'minor':
        return COLORS.success;
      default:
        return COLORS.gray6;
    }
  };
  
  // Get appropriate severity icon
  const getSeverityIcon = (severity: 'minor' | 'moderate' | 'urgent') => {
    switch (severity) {
      case 'urgent':
        return 'warning';
      case 'moderate':
        return 'alert-circle';
      case 'minor':
        return 'information-circle';
      default:
        return 'help-circle';
    }
  };
  
  // Format the severity text for display
  const formatSeverity = (severity: 'minor' | 'moderate' | 'urgent') => {
    return severity.charAt(0).toUpperCase() + severity.slice(1);
  };
  
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Symptom Analysis</Text>
        {onDismiss && (
          <TouchableOpacity onPress={onDismiss} style={styles.closeButton}>
            <Ionicons name="close" size={20} color={COLORS.gray7} />
          </TouchableOpacity>
        )}
      </View>
      
      <View style={styles.content}>
        {/* Chief complaint */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Chief Complaint</Text>
          <Text style={styles.sectionContent}>{symptomData.chiefComplaint}</Text>
        </View>
        
        {/* Severity indicator */}
        <View style={[styles.severityContainer, { borderColor: getSeverityColor(symptomData.severity) }]}>
          <Ionicons 
            name={getSeverityIcon(symptomData.severity)} 
            size={20} 
            color={getSeverityColor(symptomData.severity)} 
          />
          <Text style={[styles.severityText, { color: getSeverityColor(symptomData.severity) }]}>
            {formatSeverity(symptomData.severity)} Severity
          </Text>
        </View>
        
        {/* Symptoms list */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Reported Symptoms</Text>
          <ScrollView style={styles.symptomsScroll} nestedScrollEnabled>
            {symptomData.symptoms.length > 0 ? (
              symptomData.symptoms.map((symptom, index) => (
                <View key={`symptom-${index}`} style={styles.symptomItem}>
                  <Text style={styles.symptomName}>{symptom.name}</Text>
                  {symptom.duration !== "Not specified" && (
                    <Text style={styles.symptomDetail}>Duration: {symptom.duration}</Text>
                  )}
                  {symptom.severity !== "Not specified" && (
                    <Text style={styles.symptomDetail}>Intensity: {symptom.severity}</Text>
                  )}
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>No specific symptoms extracted</Text>
            )}
          </ScrollView>
        </View>
        
        {/* Recommendations */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recommendations</Text>
          {symptomData.recommendedActions.length > 0 ? (
            symptomData.recommendedActions.map((action, index) => (
              <View key={`action-${index}`} style={styles.recommendationItem}>
                <Ionicons name="checkmark-circle" size={16} color={COLORS.brand} />
                <Text style={styles.recommendationText}>{action}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No specific recommendations</Text>
          )}
        </View>
      </View>
      
      {onViewDetails && (
        <TouchableOpacity style={styles.viewDetailsButton} onPress={onViewDetails}>
          <Text style={styles.viewDetailsText}>View Full Report</Text>
          <Ionicons name="chevron-forward" size={16} color={COLORS.brand} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginVertical: 8,
    marginHorizontal: 16,
    shadowColor: COLORS.gray8,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.gray1,
  },
  title: {
    ...FONTS.subhead,
    color: COLORS.gray8,
    fontWeight: '600',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    padding: 16,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    ...FONTS.footnote,
    fontWeight: '600',
    color: COLORS.gray7,
    marginBottom: 8,
  },
  sectionContent: {
    ...FONTS.body,
    color: COLORS.gray8,
  },
  severityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: COLORS.white,
    marginBottom: 16,
  },
  severityText: {
    ...FONTS.subhead,
    fontWeight: '600',
    marginLeft: 8,
  },
  symptomsScroll: {
    maxHeight: 120,
  },
  symptomItem: {
    padding: 12,
    backgroundColor: COLORS.gray1,
    borderRadius: 8,
    marginBottom: 8,
  },
  symptomName: {
    ...FONTS.subhead,
    color: COLORS.gray8,
    fontWeight: '600',
    marginBottom: 4,
  },
  symptomDetail: {
    ...FONTS.caption,
    color: COLORS.gray7,
    marginTop: 2,
  },
  recommendationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  recommendationText: {
    ...FONTS.body,
    color: COLORS.gray8,
    marginLeft: 8,
    flex: 1,
  },
  emptyText: {
    ...FONTS.body,
    color: COLORS.gray5,
    fontStyle: 'italic',
  },
  viewDetailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.gray1,
  },
  viewDetailsText: {
    ...FONTS.subhead,
    color: COLORS.brand,
    fontWeight: '600',
    marginRight: 4,
  },
});

export default SymptomDataCard; 