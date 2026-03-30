import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * MemoryService - Handles advanced memory management for AI conversations
 * 
 * This service maintains two types of memory:
 * 1. General memory: Long-term memory across all conversations (medical history, known conditions, etc.)
 * 2. Conversation memory: Specific to the current conversation session
 */

// Types for memory structure
export interface PatientGeneralMemory {
  knownConditions: string[];           // Conditions mentioned across conversations
  medications: string[];               // Medications mentioned across conversations
  allergies: string[];                 // Known allergies
  symptomHistory: {                    // History of symptoms 
    symptom: string;                   // What symptom
    lastReported: string;              // When it was last mentioned
    frequency: number;                 // How many times mentioned
    severity?: string;                 // Last reported severity
  }[];
  personalDetails?: {                  // Optional personal context
    age?: number;
    gender?: string;
    lifestyle?: string[];              // Exercise habits, diet, etc.
  };
  lastUpdated: string;                 // Timestamp of last update
}

export interface ConversationMemory {
  mentionedSymptoms: string[];         // Symptoms mentioned in this conversation
  answeredQuestions: {                 // Track questions already asked
    question: string;
    answer: string;
  }[];
  currentFocus?: string;               // What the conversation is currently focusing on
  gatheringStage: 'initial' | 'followup' | 'assessment' | 'recommendation';
  conversationContext: string;         // A summary of the conversation so far
  lastUpdated: string;                 // Timestamp of last update
  askedQuestions: string[];            // Questions that have been asked
  unansweredQuestions: string[];       // Questions waiting for answers 
  conversationSummary?: string;        // AI-generated summary of the conversation
  symptoms: string[];                  // Structured symptom list
  metaData: {                          // Additional metadata for the conversation
    hasSymptoms: boolean;
    primaryComplaint?: string;
    assessmentResult?: string;
    stage?: string;
    appointmentRecommended?: boolean;
    sessionTitle?: string;             // Title for the chat session
  };
}

// Initialize default general memory
const defaultGeneralMemory: PatientGeneralMemory = {
  knownConditions: [],
  medications: [],
  allergies: [],
  symptomHistory: [],
  lastUpdated: new Date().toISOString()
};

// Initialize default conversation memory
const defaultConversationMemory: ConversationMemory = {
  mentionedSymptoms: [],
  answeredQuestions: [],
  gatheringStage: 'initial',
  conversationContext: '',
  lastUpdated: new Date().toISOString(),
  askedQuestions: [],
  unansweredQuestions: [],
  conversationSummary: '',
  symptoms: [],
  metaData: {
    hasSymptoms: false,
    primaryComplaint: '',
    assessmentResult: '',
    stage: '',
    appointmentRecommended: false
  }
};

/**
 * Memory Service
 */
class MemoryService {
  // Storage keys
  private GENERAL_MEMORY_KEY = 'patient_general_memory';
  private CONVERSATION_PREFIX = 'conversation_memory_';
  
  // Get general memory for the patient
  async getGeneralMemory(): Promise<PatientGeneralMemory> {
    try {
      const memoryString = await AsyncStorage.getItem(this.GENERAL_MEMORY_KEY);
      if (memoryString) {
        return JSON.parse(memoryString);
      }
      return defaultGeneralMemory;
    } catch (error) {
      console.error('Error getting general memory:', error);
      return defaultGeneralMemory;
    }
  }
  
  // Save general memory
  async updateGeneralMemory(memory: Partial<PatientGeneralMemory>): Promise<void> {
    try {
      const currentMemory = await this.getGeneralMemory();
      const updatedMemory = {
        ...currentMemory,
        ...memory,
        lastUpdated: new Date().toISOString()
      };
      
      await AsyncStorage.setItem(
        this.GENERAL_MEMORY_KEY, 
        JSON.stringify(updatedMemory)
      );
      
      console.log('General memory updated');
    } catch (error) {
      console.error('Error updating general memory:', error);
    }
  }
  
  // Get conversation memory for a specific session
  async getConversationMemory(sessionId: string): Promise<ConversationMemory> {
    try {
      const memoryString = await AsyncStorage.getItem(
        `${this.CONVERSATION_PREFIX}${sessionId}`
      );
      if (memoryString) {
        return JSON.parse(memoryString);
      }
      return defaultConversationMemory;
    } catch (error) {
      console.error('Error getting conversation memory:', error);
      return defaultConversationMemory;
    }
  }
  
  // Save conversation memory
  async updateConversationMemory(
    sessionId: string, 
    memory: Partial<ConversationMemory>
  ): Promise<void> {
    try {
      const currentMemory = await this.getConversationMemory(sessionId);
      const updatedMemory = {
        ...currentMemory,
        ...memory,
        lastUpdated: new Date().toISOString()
      };
      
      await AsyncStorage.setItem(
        `${this.CONVERSATION_PREFIX}${sessionId}`,
        JSON.stringify(updatedMemory)
      );
      
      console.log(`Conversation memory updated for session ${sessionId}`);
    } catch (error) {
      console.error('Error updating conversation memory:', error);
    }
  }
  
  // Save conversation memory directly - alias for updateConversationMemory to simplify code
  async saveConversationMemory(
    sessionId: string, 
    memory: ConversationMemory
  ): Promise<void> {
    return this.updateConversationMemory(sessionId, memory);
  }
  
  // Reset conversation memory to defaults
  async resetConversationMemory(sessionId: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(`${this.CONVERSATION_PREFIX}${sessionId}`);
      console.log(`Conversation memory reset for session ${sessionId}`);
    } catch (error) {
      console.error('Error resetting conversation memory:', error);
    }
  }
  
  // Update symptom in general memory
  async recordSymptom(symptom: string, severity?: string): Promise<void> {
    try {
      const generalMemory = await this.getGeneralMemory();
      const now = new Date().toISOString();
      
      // Find if the symptom already exists
      const existingSymptomIndex = generalMemory.symptomHistory.findIndex(
        s => s.symptom.toLowerCase() === symptom.toLowerCase()
      );
      
      if (existingSymptomIndex >= 0) {
        // Update existing symptom
        generalMemory.symptomHistory[existingSymptomIndex] = {
          ...generalMemory.symptomHistory[existingSymptomIndex],
          lastReported: now,
          frequency: generalMemory.symptomHistory[existingSymptomIndex].frequency + 1,
          severity: severity || generalMemory.symptomHistory[existingSymptomIndex].severity
        };
      } else {
        // Add new symptom
        generalMemory.symptomHistory.push({
          symptom,
          lastReported: now,
          frequency: 1,
          severity
        });
      }
      
      await this.updateGeneralMemory({ symptomHistory: generalMemory.symptomHistory });
    } catch (error) {
      console.error('Error recording symptom:', error);
    }
  }
  
  // Record a medication in general memory
  async recordMedication(medication: string): Promise<void> {
    try {
      const generalMemory = await this.getGeneralMemory();
      
      if (!generalMemory.medications.includes(medication)) {
        generalMemory.medications.push(medication);
        await this.updateGeneralMemory({ medications: generalMemory.medications });
      }
    } catch (error) {
      console.error('Error recording medication:', error);
    }
  }
  
  // Record condition in general memory
  async recordCondition(condition: string): Promise<void> {
    try {
      const generalMemory = await this.getGeneralMemory();
      
      if (!generalMemory.knownConditions.includes(condition)) {
        generalMemory.knownConditions.push(condition);
        await this.updateGeneralMemory({ knownConditions: generalMemory.knownConditions });
      }
    } catch (error) {
      console.error('Error recording condition:', error);
    }
  }
  
  // Record allergy in general memory
  async recordAllergy(allergy: string): Promise<void> {
    try {
      const generalMemory = await this.getGeneralMemory();
      
      if (!generalMemory.allergies.includes(allergy)) {
        generalMemory.allergies.push(allergy);
        await this.updateGeneralMemory({ allergies: generalMemory.allergies });
      }
    } catch (error) {
      console.error('Error recording allergy:', error);
    }
  }
  
  // Add a question and answer to conversation memory
  async recordQA(
    sessionId: string, 
    question: string, 
    answer: string
  ): Promise<void> {
    try {
      const conversationMemory = await this.getConversationMemory(sessionId);
      
      conversationMemory.answeredQuestions.push({ question, answer });
      
      await this.updateConversationMemory(sessionId, {
        answeredQuestions: conversationMemory.answeredQuestions
      });
    } catch (error) {
      console.error('Error recording Q&A:', error);
    }
  }
  
  // Update the conversation stage
  async updateConversationStage(
    sessionId: string,
    stage: 'initial' | 'followup' | 'assessment' | 'recommendation'
  ): Promise<void> {
    try {
      await this.updateConversationMemory(sessionId, { gatheringStage: stage });
    } catch (error) {
      console.error('Error updating conversation stage:', error);
    }
  }
  
  // Set the current focus of the conversation
  async setConversationFocus(sessionId: string, focus: string): Promise<void> {
    try {
      await this.updateConversationMemory(sessionId, { currentFocus: focus });
    } catch (error) {
      console.error('Error setting conversation focus:', error);
    }
  }
  
  // Update the conversation context summary
  async updateContextSummary(sessionId: string, summary: string): Promise<void> {
    try {
      await this.updateConversationMemory(sessionId, { conversationContext: summary });
    } catch (error) {
      console.error('Error updating context summary:', error);
    }
  }
  
  // Clear a specific conversation memory
  async clearConversationMemory(sessionId: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(`${this.CONVERSATION_PREFIX}${sessionId}`);
    } catch (error) {
      console.error('Error clearing conversation memory:', error);
    }
  }
  
  // Extract insights from conversation and update general memory
  async syncConversationToGeneralMemory(sessionId: string): Promise<void> {
    try {
      const conversationMemory = await this.getConversationMemory(sessionId);
      
      // Sync mentioned symptoms to general memory
      for (const symptom of conversationMemory.mentionedSymptoms) {
        await this.recordSymptom(symptom);
      }
      
      // Look for medications, conditions, or allergies in the conversation context
      // This is simplified - in a real app, you would use NLP to extract these entities
      const context = conversationMemory.conversationContext.toLowerCase();
      
      // Check for medications
      const medicationIndicators = ['taking', 'medication', 'medicine', 'prescribed', 'pills'];
      if (medicationIndicators.some(indicator => context.includes(indicator))) {
        // Extract medications using NLP or patterns (simplified here)
        // In a real app, you would use a more sophisticated approach
      }
      
      // Similar checks could be done for conditions and allergies
    } catch (error) {
      console.error('Error syncing conversation to general memory:', error);
    }
  }
  
  // Generate a prompt for the AI that includes relevant memory
  async generateEnhancedPrompt(sessionId: string, maxLength?: number): Promise<string> {
    try {
      const generalMemory = await this.getGeneralMemory();
      const conversationMemory = await this.getConversationMemory(sessionId);
      
      // Build context from general memory
      let generalContext = '';
      
      if (generalMemory.knownConditions.length > 0) {
        generalContext += `Patient has these medical conditions: ${generalMemory.knownConditions.join(', ')}.\n`;
      }
      
      if (generalMemory.medications.length > 0) {
        generalContext += `Patient is taking these medications: ${generalMemory.medications.join(', ')}.\n`;
      }
      
      if (generalMemory.allergies.length > 0) {
        generalContext += `Patient has these allergies: ${generalMemory.allergies.join(', ')}.\n`;
      }
      
      if (generalMemory.symptomHistory.length > 0) {
        const recentSymptoms = generalMemory.symptomHistory
          .sort((a, b) => new Date(b.lastReported).getTime() - new Date(a.lastReported).getTime())
          .slice(0, 3); // Reduced from 5 to 3 to keep context smaller
          
        generalContext += `Patient's history of symptoms: ${recentSymptoms.map(s => 
          `${s.symptom} (mentioned ${s.frequency} times, last reported ${new Date(s.lastReported).toLocaleDateString()}${s.severity ? `, described as ${s.severity}` : ''})`
        ).join('; ')}.\n`;
      }
      
      // Add personal details if available
      if (generalMemory.personalDetails) {
        const { age, gender, lifestyle } = generalMemory.personalDetails;
        generalContext += 'Personal details: ';
        if (age) generalContext += `Age: ${age}; `;
        if (gender) generalContext += `Gender: ${gender}; `;
        if (lifestyle && lifestyle.length > 0) {
          generalContext += `Lifestyle factors: ${lifestyle.join(', ')}; `;
        }
        if (generalContext.endsWith('; ')) {
          generalContext = generalContext.slice(0, -2) + '\n';
        }
      }
      
      // Build context from conversation memory
      let conversationContext = '';
      
      if (conversationMemory.currentFocus) {
        conversationContext += `Current focus of the conversation: ${conversationMemory.currentFocus}.\n`;
      }
      
      if (conversationMemory.mentionedSymptoms.length > 0) {
        conversationContext += `Symptoms mentioned in this conversation: ${conversationMemory.mentionedSymptoms.join(', ')}.\n`;
      }
      
      // Include answered questions as context to avoid repetition
      if (conversationMemory.answeredQuestions.length > 0) {
        conversationContext += `Important information already gathered:\n`;
        const recentQAs = conversationMemory.answeredQuestions.slice(-5); // Only include most recent 5
        recentQAs.forEach(qa => {
          conversationContext += `- ${qa.question} → ${qa.answer}\n`;
        });
      }
      
      // Create the complete context
      let finalContext = '';
      
      // First add a header
      finalContext += `PATIENT CONTEXT (Only use this if relevant to the current question):\n`;
      
      // Then add the actual context, truncating if needed
      if (generalContext && conversationContext) {
        finalContext += generalContext + '\n' + conversationContext;
      } else if (generalContext) {
        finalContext += generalContext;
      } else if (conversationContext) {
        finalContext += conversationContext;
      } else {
        finalContext += `No prior context available for this patient.\n`;
      }
      
      // If maxLength is specified, truncate the context
      if (maxLength && finalContext.length > maxLength) {
        console.log(`Truncating context from ${finalContext.length} to ${maxLength} characters`);
        
        // First, try to keep the header and essential information
        const header = "PATIENT CONTEXT (Only use this if relevant to the current question):\n";
        const remainingLength = maxLength - header.length;
        
        if (remainingLength > 0) {
          // Prioritize conversation context over general memory if we need to truncate
          if (conversationContext.length <= remainingLength) {
            // If conversation context fits, include it all and take as much general context as fits
            const availableForGeneral = remainingLength - conversationContext.length;
            const truncatedGeneral = generalContext.substring(0, availableForGeneral);
            finalContext = header + truncatedGeneral + conversationContext;
          } else {
            // If we can't fit all conversation context, take the most recent parts
            const truncatedConversation = conversationContext.substring(conversationContext.length - remainingLength);
            finalContext = header + truncatedConversation;
          }
        } else {
          // If we can't even fit the header properly
          finalContext = "PATIENT CONTEXT: Limited context due to size constraints.";
        }
      }
      
      return finalContext;
    } catch (error) {
      console.error('Error generating enhanced prompt:', error);
      return 'Error retrieving patient context.';
    }
  }

  // Get all past conversation sessions
  async getAllConversationSessions(): Promise<Array<{
    id: string;
    date: Date;
    preview: string;
    title: string;
  }>> {
    try {
      // Get all keys from AsyncStorage
      const allKeys = await AsyncStorage.getAllKeys();
      
      // Filter keys to find conversation sessions
      const sessionKeys = allKeys.filter(key => 
        key.startsWith(this.CONVERSATION_PREFIX)
      );

      // If no sessions found, return empty array
      if (sessionKeys.length === 0) {
        return [];
      }

      // Get all session data
      const sessionsData = await AsyncStorage.multiGet(sessionKeys);
      const sessions = [];

      // Process each session
      for (const [key, value] of sessionsData) {
        if (!value) continue;
        
        try {
          // Parse the session data
          const sessionData = JSON.parse(value) as ConversationMemory;
          const sessionId = key.replace(this.CONVERSATION_PREFIX, '');
          
          // Get conversation topic for title - prioritize saved session title if available
          let title = 'Chat session';
          
          // Use the stored session title if available
          if (sessionData.metaData?.sessionTitle) {
            title = sessionData.metaData.sessionTitle;
          }
          // Otherwise try to extract a meaningful title from the data:
          // 1. Primary complaint is best if available
          else if (sessionData.metaData?.primaryComplaint) {
            title = sessionData.metaData.primaryComplaint;
          } 
          // 2. First symptom if available
          else if (sessionData.mentionedSymptoms && sessionData.mentionedSymptoms.length > 0) {
            title = sessionData.mentionedSymptoms[0].charAt(0).toUpperCase() + sessionData.mentionedSymptoms[0].slice(1);
          }
          // 3. Use assessment result if available
          else if (sessionData.metaData?.assessmentResult) {
            title = sessionData.metaData.assessmentResult;
          }
          // 4. Extract topic from conversation summary if available
          else if (sessionData.conversationSummary) {
            // Try to get first sentence or first 30 chars
            const firstSentence = sessionData.conversationSummary.split('.')[0];
            title = firstSentence.length > 30 ? 
                    firstSentence.substring(0, 30) + '...' : 
                    firstSentence;
          }
          
          // Create a preview from conversation summary or context
          const preview = sessionData.conversationSummary || 
                         sessionData.conversationContext || 
                         sessionData.metaData.primaryComplaint ||
                         'Previous conversation';
          
          // Create session object
          sessions.push({
            id: sessionId,
            date: new Date(sessionData.lastUpdated),
            preview: preview.substring(0, 100), // Limit preview length
            title: title.charAt(0).toUpperCase() + title.slice(1) // Capitalize first letter
          });
        } catch (error) {
          console.error('Error parsing session data:', error);
          // Continue to next session if there's an error
        }
      }

      // Sort sessions by date (newest first)
      return sessions.sort((a, b) => b.date.getTime() - a.date.getTime());
    } catch (error) {
      console.error('Error getting all conversation sessions:', error);
      return [];
    }
  }

  // Add a method to generate a better title for a conversation session
  async updateSessionTitle(sessionId: string): Promise<string> {
    try {
      // Get the conversation memory
      const sessionMemory = await this.getConversationMemory(sessionId);
      
      // Try to generate a meaningful title
      let title = 'Chat';
      
      // Use primary complaint if available - keep it short
      if (sessionMemory.metaData?.primaryComplaint) {
        // Extract just the main symptom/condition
        const words = sessionMemory.metaData.primaryComplaint.split(' ');
        title = words[0]; // Just use the first word
        
        // If it's too short, add the second word
        if (title.length < 4 && words.length > 1) {
          title = `${words[0]} ${words[1]}`;
        }
      } 
      // Or use first symptom if available
      else if (sessionMemory.mentionedSymptoms && sessionMemory.mentionedSymptoms.length > 0) {
        title = sessionMemory.mentionedSymptoms[0].split(' ')[0]; // Just the first word
      }
      // Or use assessment result if available - keep it short
      else if (sessionMemory.metaData?.assessmentResult) {
        // Just get the first few words
        const words = sessionMemory.metaData.assessmentResult.split(' ');
        title = words.slice(0, 2).join(' '); // First two words
      }
      // Or extract from conversation summary - keep it very brief
      else if (sessionMemory.conversationSummary) {
        // Extract just 1-2 key words
        const summary = sessionMemory.conversationSummary.split('.')[0];
        const words = summary.split(' ');
        
        // Use first 2 words, or just first if it's descriptive enough
        if (words[0].length > 5) {
          title = words[0];
        } else {
          title = words.slice(0, 2).join(' ');
        }
      }
      // Or extract from symptoms if available
      else if (sessionMemory.symptoms && sessionMemory.symptoms.length > 0) {
        title = sessionMemory.symptoms[0].split(' ')[0]; // Just the first word
      }
      // Or extract from conversation context
      else if (sessionMemory.conversationContext) {
        // Extract a mention of symptom or condition from context
        const contextLower = sessionMemory.conversationContext.toLowerCase();
        const medicalTerms = ['headache', 'pain', 'fever', 'cough', 'cold', 'flu', 'rash', 
                             'injury', 'condition', 'symptom', 'discomfort', 'check-up'];
        
        const foundTerm = medicalTerms.find(term => contextLower.includes(term));
        if (foundTerm) {
          title = foundTerm; // Just use the term itself
        }
      }
      
      // Capitalize the first letter
      title = title.charAt(0).toUpperCase() + title.slice(1);
      
      // Limit to 15 characters max
      if (title.length > 15) {
        title = title.substring(0, 15);
      }
      
      // Update the conversation memory with this title
      await this.updateConversationMemory(sessionId, {
        metaData: {
          ...sessionMemory.metaData,
          sessionTitle: title
        }
      });
      
      return title;
    } catch (error) {
      console.error('Error updating session title:', error);
      return 'Chat session';
    }
  }
}

export default new MemoryService(); 