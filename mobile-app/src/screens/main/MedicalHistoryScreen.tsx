import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MainTabParamList } from '../../navigation/types';
import { COLORS, FONTS, SIZES, SHADOWS } from '../../constants/theme';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import api from '../../services/api';
import memoryService from '../../services/memory';

// Define a type for the navigation prop using the tab navigator
type ProfileScreenNavigationProp = NativeStackNavigationProp<MainTabParamList, 'Profile'>;

type Props = {
  navigation: ProfileScreenNavigationProp;
};

type MedicalHistoryItem = {
  name: string;
  date: string;
  details?: string;
  frequency?: number;
  source?: string;
};

type MedicalHistory = {
  conditions: MedicalHistoryItem[];
  symptoms: MedicalHistoryItem[];
  medications: MedicalHistoryItem[];
  allergies: MedicalHistoryItem[];
  lastUpdated: string;
};

// Define a type for structured data items
interface StructuredSymptomItem {
  name: string;
  severity?: string;
  description?: string;
}

const MedicalHistoryScreen = ({ navigation }: Props) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [medicalHistory, setMedicalHistory] = useState<MedicalHistory>({
    conditions: [],
    symptoms: [],
    medications: [],
    allergies: [],
    lastUpdated: '',
  });

  // Load medical history on component mount
  useEffect(() => {
    loadMedicalHistory();
  }, []);

  // Function to load medical history from memory service and chat history
  const loadMedicalHistory = async () => {
    try {
      setLoading(true);
      
      // First, get data from memory service (long-term memory)
      const patientMemory = await memoryService.getGeneralMemory();
      
      // Start building our medical history object
      const history: MedicalHistory = {
        conditions: patientMemory.knownConditions.map(condition => ({
          name: condition,
          date: patientMemory.lastUpdated,
          source: 'Memory Service'
        })),
        medications: patientMemory.medications.map(medication => ({
          name: medication,
          date: patientMemory.lastUpdated,
          source: 'Memory Service'
        })),
        allergies: patientMemory.allergies.map(allergy => ({
          name: allergy,
          date: patientMemory.lastUpdated,
          source: 'Memory Service'
        })),
        symptoms: patientMemory.symptomHistory.map(symptom => ({
          name: symptom.symptom,
          date: symptom.lastReported,
          frequency: symptom.frequency,
          details: symptom.severity,
          source: 'Memory Service'
        })),
        lastUpdated: patientMemory.lastUpdated
      };
      
      // Next, get chat sessions to extract additional medical information
      const sessionsResponse = await api.chat.getSessions();
      
      if (sessionsResponse.success && sessionsResponse.data && sessionsResponse.data.sessions) {
        // Process each session to extract structured medical data
        const chatSessions = sessionsResponse.data.sessions;
        
        // Sort sessions by most recent first
        const sortedSessions = chatSessions.sort((a: any, b: any) => {
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        });
        
        // Process up to the 5 most recent sessions for efficiency
        const recentSessions = sortedSessions.slice(0, 5);
        
        for (const session of recentSessions) {
          try {
            // Get messages for this session
            const messagesResponse = await api.chat.getMessages(session.id);
            
            if (messagesResponse.success && messagesResponse.data && messagesResponse.data.messages) {
              // Extract structured data from this conversation
              const extractedData = await extractMedicalDataFromConversation(
                session.id,
                messagesResponse.data.messages
              );
              
              // Merge the extracted data with our history object
              mergeMedicalData(history, extractedData);
            }
          } catch (error) {
            console.error(`Error processing session ${session.id}:`, error);
          }
        }
      }
      
      // Update state with merged medical history
      setMedicalHistory(history);
    } catch (error) {
      console.error('Error loading medical history:', error);
      Alert.alert('Error', 'Could not load medical history. Please try again later.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Function to extract medical data from a conversation
  const extractMedicalDataFromConversation = async (sessionId: string, messages: any[]): Promise<Partial<MedicalHistory>> => {
    try {
      // Convert messages to a format suitable for API processing
      const messageHistory = messages.map(msg => ({
        role: msg.sender === 'user' ? 'user' : 'assistant',
        content: msg.content || msg.text || ''
      }));
      
      // Get structured medical data from API using the LLM-based approach
      const structuredDataResponse = await api.extractStructuredSymptomData(messageHistory);
      
      if (structuredDataResponse && structuredDataResponse.data && structuredDataResponse.data.structuredSummary) {
        const summary = structuredDataResponse.data.structuredSummary;
        const sessionDate = new Date(messages[0]?.createdAt || new Date()).toISOString();
        
        // Build a partial medical history object from the extracted data
        const extractedHistory: Partial<MedicalHistory> = {
          conditions: [],
          symptoms: [],
          medications: [],
          allergies: []
        };
        
        // Extract symptoms
        if (summary.symptoms && Array.isArray(summary.symptoms)) {
          extractedHistory.symptoms = summary.symptoms.map((s: StructuredSymptomItem) => ({
            name: s.name,
            date: sessionDate,
            details: s.severity || s.description,
            source: `Chat: ${sessionId}`
          }));
        }
        
        // Extract medications
        if (summary.medications && Array.isArray(summary.medications)) {
          extractedHistory.medications = summary.medications.map((med: string) => ({
            name: med,
            date: sessionDate,
            source: `Chat: ${sessionId}`
          }));
        }
        
        // Extract medical history as conditions
        if (summary.medicalHistory && Array.isArray(summary.medicalHistory)) {
          extractedHistory.conditions = summary.medicalHistory.map((condition: string) => ({
            name: condition,
            date: sessionDate,
            source: `Chat: ${sessionId}`
          }));
        }
        
        return extractedHistory;
      }
      
      // If structured data API fails, fallback to basic keyword extraction
      return extractKeywordBasedMedicalData(messageHistory, sessionId);
    } catch (error) {
      console.error('Error extracting medical data from conversation:', error);
      return {};
    }
  };

  // Fallback function to extract medical data based on keywords
  const extractKeywordBasedMedicalData = (messages: any[], sessionId: string): Partial<MedicalHistory> => {
    const extractedData: Partial<MedicalHistory> = {
      conditions: [],
      symptoms: [],
      medications: [],
      allergies: []
    };
    
    const sessionDate = new Date().toISOString();
    
    // Common medical terms for each category
    const symptomTerms = [
      'headache', 'pain', 'fever', 'cough', 'rash', 'nausea', 
      'vomiting', 'dizziness', 'fatigue', 'tired', 'sore throat'
    ];
    
    const conditionTerms = [
      'diabetes', 'hypertension', 'asthma', 'depression', 'anxiety',
      'arthritis', 'migraine', 'cancer', 'allergy'
    ];
    
    const medicationPatterns = [
      /\b\w+\s+\d+\s*mg\b/i,  // e.g., "Lisinopril 10mg"
      /\b\w+\s+\d+\s*mcg\b/i, // e.g., "Synthroid 75mcg"
      /\b\w+\s+\d+\s*ml\b/i,  // e.g., "Nyquil 30ml"
    ];
    
    const allergyPatterns = [
      /allergic to (\w+)/i,
      /(\w+) allergy/i
    ];
    
    // Extract user messages only
    const userMessages = messages
      .filter(m => m.role === 'user')
      .map(m => m.content);
    
    // Join all user messages
    const allUserText = userMessages.join(' ').toLowerCase();
    
    // Extract symptoms
    symptomTerms.forEach(symptom => {
      if (allUserText.includes(symptom)) {
        if (!extractedData.symptoms) extractedData.symptoms = [];
        extractedData.symptoms.push({
          name: symptom,
          date: sessionDate,
          source: `Chat: ${sessionId}`
        });
      }
    });
    
    // Extract conditions
    conditionTerms.forEach(condition => {
      if (allUserText.includes(condition)) {
        if (!extractedData.conditions) extractedData.conditions = [];
        extractedData.conditions.push({
          name: condition,
          date: sessionDate,
          source: `Chat: ${sessionId}`
        });
      }
    });
    
    // Extract medications using regex
    userMessages.forEach(message => {
      medicationPatterns.forEach(pattern => {
        const matches = message.match(pattern);
        if (matches) {
          if (!extractedData.medications) extractedData.medications = [];
          extractedData.medications.push({
            name: matches[0],
            date: sessionDate,
            source: `Chat: ${sessionId}`
          });
        }
      });
    });
    
    // Extract allergies using regex
    userMessages.forEach(message => {
      allergyPatterns.forEach(pattern => {
        const matches = message.match(pattern);
        if (matches && matches[1]) {
          if (!extractedData.allergies) extractedData.allergies = [];
          extractedData.allergies.push({
            name: matches[1],
            date: sessionDate,
            source: `Chat: ${sessionId}`
          });
        }
      });
    });
    
    return extractedData;
  };

  // Function to merge new medical data with existing data, avoiding duplicates
  const mergeMedicalData = (existing: MedicalHistory, newData: Partial<MedicalHistory>) => {
    // Helper function to check if an item already exists
    const itemExists = (arr: MedicalHistoryItem[], name: string) => {
      return arr.some(item => item.name.toLowerCase() === name.toLowerCase());
    };
    
    // Add new conditions if they don't already exist
    if (newData.conditions) {
      newData.conditions.forEach(condition => {
        if (!itemExists(existing.conditions, condition.name)) {
          existing.conditions.push(condition);
        }
      });
    }
    
    // Add new symptoms if they don't already exist
    if (newData.symptoms) {
      newData.symptoms.forEach(symptom => {
        if (!itemExists(existing.symptoms, symptom.name)) {
          existing.symptoms.push(symptom);
        }
      });
    }
    
    // Add new medications if they don't already exist
    if (newData.medications) {
      newData.medications.forEach(medication => {
        if (!itemExists(existing.medications, medication.name)) {
          existing.medications.push(medication);
        }
      });
    }
    
    // Add new allergies if they don't already exist
    if (newData.allergies) {
      newData.allergies.forEach(allergy => {
        if (!itemExists(existing.allergies, allergy.name)) {
          existing.allergies.push(allergy);
        }
      });
    }
    
    // Update last updated time
    existing.lastUpdated = new Date().toISOString();
  };

  // Handle pull-to-refresh
  const onRefresh = () => {
    setRefreshing(true);
    loadMedicalHistory();
  };

  // Render a section of medical history
  const renderSection = (title: string, items: MedicalHistoryItem[]) => (
    <Card style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {items.length > 0 ? (
        items.map((item, index) => (
          <View key={`${item.name}-${index}`} style={styles.itemContainer}>
            <Text style={styles.itemName}>{item.name}</Text>
            {item.details && (
              <Text style={styles.itemDetails}>{item.details}</Text>
            )}
            <Text style={styles.itemDate}>
              {new Date(item.date).toLocaleDateString()}
              {item.frequency && ` • Mentioned ${item.frequency} times`}
            </Text>
          </View>
        ))
      ) : (
        <Text style={styles.emptyText}>No {title.toLowerCase()} recorded</Text>
      )}
    </Card>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.brand} />
        <Text style={styles.loadingText}>Loading medical history...</Text>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={[COLORS.brand]}
        />
      }
    >
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Medical History</Text>
      </View>
      
      <Text style={styles.lastUpdated}>
        Last updated: {new Date(medicalHistory.lastUpdated).toLocaleString()}
      </Text>
      
      <Text style={styles.description}>
        Your medical history is automatically compiled from your conversations with Vita.
        This information helps provide more personalized care.
      </Text>
      
      {renderSection('Conditions', medicalHistory.conditions)}
      {renderSection('Symptoms', medicalHistory.symptoms)}
      {renderSection('Medications', medicalHistory.medications)}
      {renderSection('Allergies', medicalHistory.allergies)}
      
      <Button 
        label="Refresh Medical History" 
        onPress={loadMedicalHistory}
        style={styles.refreshButton}
      />
      
      <View style={styles.footer}>
        <Text style={styles.disclaimer}>
          This information is extracted from your conversations and may not be complete.
          Please consult with a healthcare professional for a comprehensive medical history.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingTop: 0,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  loadingText: {
    ...FONTS.body,
    marginTop: SIZES.padding,
    color: COLORS.brand,
  },
  header: {
    backgroundColor: COLORS.brand,
    paddingVertical: SIZES.padding,
    paddingHorizontal: SIZES.padding,
    flexDirection: 'row',
    alignItems: 'center',
    ...SHADOWS.medium,
  },
  backButton: {
    padding: SIZES.base,
    marginRight: SIZES.padding,
  },
  headerTitle: {
    ...FONTS.title2,
    color: COLORS.white,
    flex: 1,
  },
  lastUpdated: {
    ...FONTS.body,
    color: COLORS.gray6,
    textAlign: 'right',
    marginHorizontal: SIZES.padding,
    marginTop: SIZES.padding,
  },
  description: {
    ...FONTS.body,
    color: COLORS.gray7,
    marginHorizontal: SIZES.padding,
    marginVertical: SIZES.padding,
  },
  sectionCard: {
    marginHorizontal: SIZES.padding,
    marginBottom: SIZES.padding,
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    backgroundColor: COLORS.white,
    ...SHADOWS.medium,
  },
  sectionTitle: {
    ...FONTS.title3,
    color: COLORS.brand,
    marginBottom: SIZES.padding,
  },
  itemContainer: {
    marginBottom: SIZES.padding,
    paddingBottom: SIZES.padding,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  itemName: {
    ...FONTS.headline,
    color: COLORS.black,
  },
  itemDetails: {
    ...FONTS.body,
    color: COLORS.gray7,
    marginTop: SIZES.base / 2,
  },
  itemDate: {
    ...FONTS.footnote,
    color: COLORS.gray6,
    marginTop: SIZES.base,
  },
  emptyText: {
    ...FONTS.body,
    color: COLORS.gray6,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: SIZES.padding,
  },
  refreshButton: {
    marginHorizontal: SIZES.padding,
    marginVertical: SIZES.padding,
  },
  footer: {
    padding: SIZES.padding,
    marginBottom: SIZES.padding,
  },
  disclaimer: {
    ...FONTS.footnote,
    color: COLORS.gray6,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default MedicalHistoryScreen; 