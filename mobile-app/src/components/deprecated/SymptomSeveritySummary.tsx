/**
 * DEPRECATED: This component is no longer used in the main application.
 * It has been replaced by silent background symptom analysis. 
 * Preserved for reference in case similar functionality is needed in the future.
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS, FONTS, SIZES, SHADOWS } from '../../../constants/theme';

interface SymptomSeveritySummaryProps {
  severity: 'minor' | 'moderate' | 'urgent';
  chiefComplaint: string;
  onRequestDetails?: () => void;
}

const SymptomSeveritySummary: React.FC<SymptomSeveritySummaryProps> = ({ 
  severity,
  chiefComplaint,
  onRequestDetails
}) => {
  // Get severity color
  const getSeverityColor = () => {
    switch (severity) {
      case 'urgent':
        return COLORS.error;
      case 'moderate':
        return COLORS.warning;
      case 'minor':
        return COLORS.success;
      default:
        return COLORS.gray;
    }
  };
  
  // Get severity label
  const getSeverityLabel = () => {
    switch (severity) {
      case 'urgent':
        return 'Urgent Attention Needed';
      case 'moderate':
        return 'Moderate Concern';
      case 'minor':
        return 'Minor Issue';
      default:
        return 'Assessment Complete';
    }
  };
  
  return (
    <View style={styles.container}>
      <View style={[styles.severityBadge, { backgroundColor: getSeverityColor() }]}>
        <Text style={styles.severityText}>{getSeverityLabel()}</Text>
      </View>
      
      <Text style={styles.complaintText}>{chiefComplaint}</Text>
      
      <Text style={styles.infoText}>
        Based on our conversation, your symptoms have been assessed as {severity}.
      </Text>
      
      {onRequestDetails && (
        <TouchableOpacity 
          style={styles.detailsButton} 
          onPress={onRequestDetails}
        >
          <Text style={styles.detailsButtonText}>See Detailed Assessment</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: SIZES.medium,
    marginVertical: SIZES.medium,
    marginHorizontal: SIZES.padding,
    ...SHADOWS.medium,
  },
  severityBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: SIZES.small,
    paddingVertical: SIZES.tiny,
    borderRadius: SIZES.radius - 4,
    marginBottom: SIZES.small,
  },
  severityText: {
    ...FONTS.h4,
    color: COLORS.white,
  },
  complaintText: {
    ...FONTS.h3,
    color: COLORS.gray8,
    marginBottom: SIZES.small,
  },
  infoText: {
    ...FONTS.body,
    color: COLORS.gray7,
    marginBottom: SIZES.medium,
  },
  detailsButton: {
    backgroundColor: COLORS.brandLight,
    borderRadius: SIZES.radius - 4,
    padding: SIZES.small,
    alignItems: 'center',
  },
  detailsButtonText: {
    ...FONTS.body3,
    color: COLORS.brand,
    fontWeight: '600',
  },
});

export default SymptomSeveritySummary; 