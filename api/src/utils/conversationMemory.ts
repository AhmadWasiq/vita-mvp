import { createLogger } from './logger';

const logger = createLogger('conversationMemory');

/**
 * Conversation memory levels - define how important different types of information are
 */
export enum MemoryPriority {
  CRITICAL = 'CRITICAL',   // Must be preserved (user identity, key symptoms, etc.)
  HIGH = 'HIGH',           // Important context (major complaints, personal details)
  MEDIUM = 'MEDIUM',       // Useful context (preferences, minor symptoms)
  LOW = 'LOW'              // General conversation, can be summarized/removed
}

/**
 * Memory item representing a piece of conversation with metadata
 */
export interface MemoryItem {
  id: string;
  text: string;
  priority: MemoryPriority;
  timestamp: string;
  type: 'symptom' | 'personal_info' | 'preference' | 'general' | 'medical_history' | 'medication';
  metadata?: {
    extracted_entities?: string[];
    related_to?: string[];
    confidence?: number;
  };
}

/**
 * Memory summary for compact representation
 */
export interface MemorySummary {
  key_points: string[];
  main_complaint?: string;
  major_symptoms?: string[];
  user_preferences?: string[];
  medical_history?: string[];
}

/**
 * Interface for memory extraction results
 */
export interface ExtractionResult {
  priority: MemoryPriority;
  type: string;
  entities: string[];
  confidence: number;
}

/**
 * Hierarchical Memory System - manages conversation context with priority-based retention
 */
export class HierarchicalMemory {
  private memoryItems: MemoryItem[] = [];
  private memorySummary: MemorySummary = { key_points: [] };
  private maxMemoryItems: number = 50;
  private userReadingLevel: 'basic' | 'intermediate' | 'advanced' = 'intermediate';

  /**
   * Add a new memory item to the system
   */
  public async addMemoryItem(text: string, extractedInfo?: ExtractionResult[]): Promise<void> {
    // If no extracted info, analyze the text to determine priority and type
    const extractionResults = extractedInfo || await this.extractImportantInformation(text);
    
    if (extractionResults.length === 0) {
      // Default to general low priority if nothing was extracted
      this.memoryItems.push({
        id: `mem_${Date.now()}`,
        text,
        priority: MemoryPriority.LOW,
        timestamp: new Date().toISOString(),
        type: 'general'
      });
      return;
    }
    
    // Sort extraction results by priority (highest first)
    const sortedResults = [...extractionResults].sort((a, b) => {
      const priorityOrder = {
        [MemoryPriority.CRITICAL]: 0,
        [MemoryPriority.HIGH]: 1,
        [MemoryPriority.MEDIUM]: 2,
        [MemoryPriority.LOW]: 3
      };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });
    
    // Use the highest priority result as the primary classification
    const primaryResult = sortedResults[0];
    
    // Create the memory item
    const memoryItem: MemoryItem = {
      id: `mem_${Date.now()}`,
      text,
      priority: primaryResult.priority,
      timestamp: new Date().toISOString(),
      type: primaryResult.type as any,
      metadata: {
        extracted_entities: primaryResult.entities,
        confidence: primaryResult.confidence
      }
    };
    
    // Add the memory item
    this.memoryItems.push(memoryItem);
    
    // Maintain maximum size by removing lowest priority, oldest items
    if (this.memoryItems.length > this.maxMemoryItems) {
      this.pruneMemory();
    }
    
    // Update the memory summary
    await this.updateMemorySummary();
    
    logger.info(`Added memory item: ${memoryItem.id}, priority: ${memoryItem.priority}, type: ${memoryItem.type}`);
  }
  
  /**
   * Extract important information from text
   * This would ideally use sophisticated NLP, but we'll use a placeholder implementation
   */
  private async extractImportantInformation(text: string): Promise<ExtractionResult[]> {
    // This is a placeholder implementation
    // In a real system, this would use a more sophisticated NLP approach
    // or call an external AI service
    
    const results: ExtractionResult[] = [];
    
    // Define important keywords for different categories
    const symptomKeywords = ['pain', 'ache', 'hurt', 'symptom', 'discomfort', 'fever', 'headache'];
    const medicationKeywords = ['medication', 'medicine', 'pill', 'drug', 'prescription'];
    const personalInfoKeywords = ['name', 'age', 'allergic', 'allergy', 'height', 'weight'];
    const pregnancyKeywords = ['pregnant', 'pregnancy', 'trimester', 'expecting', 'baby', 'fetus', 'prenatal'];
    const urgentKeywords = ['severe', 'intense', 'worst', 'unbearable', 'emergency', 'extreme'];
    
    const lowerText = text.toLowerCase();
    
    // Check for pregnancy-related information - always highest priority
    const pregnancyMatches = pregnancyKeywords.filter(kw => lowerText.includes(kw));
    if (pregnancyMatches.length > 0) {
      results.push({
        priority: MemoryPriority.CRITICAL,
        type: 'pregnancy',
        entities: pregnancyMatches,
        confidence: 0.95
      });
    }
    
    // Check for urgent descriptions
    const urgentMatches = urgentKeywords.filter(kw => lowerText.includes(kw));
    const urgencyLevel = urgentMatches.length > 0 ? MemoryPriority.CRITICAL : MemoryPriority.HIGH;
    
    // Check for symptoms
    const symptomMatches = symptomKeywords.filter(kw => lowerText.includes(kw));
    if (symptomMatches.length > 0) {
      results.push({
        priority: urgencyLevel,
        type: 'symptom',
        entities: symptomMatches,
        confidence: 0.8
      });
    }
    
    // Check for medications
    const medicationMatches = medicationKeywords.filter(kw => lowerText.includes(kw));
    if (medicationMatches.length > 0) {
      results.push({
        priority: MemoryPriority.HIGH,
        type: 'medication',
        entities: medicationMatches,
        confidence: 0.8
      });
    }
    
    // Check for personal info
    const personalInfoMatches = personalInfoKeywords.filter(kw => lowerText.includes(kw));
    if (personalInfoMatches.length > 0) {
      results.push({
        priority: MemoryPriority.CRITICAL,
        type: 'personal_info',
        entities: personalInfoMatches,
        confidence: 0.9
      });
    }
    
    // Default to general if nothing specific was found
    if (results.length === 0) {
      results.push({
        priority: MemoryPriority.LOW,
        type: 'general',
        entities: [],
        confidence: 0.5
      });
    }
    
    return results;
  }
  
  /**
   * Prune the memory by removing the lowest priority, oldest items
   */
  private pruneMemory(): void {
    // Sort items by priority and timestamp
    const sortedItems = [...this.memoryItems].sort((a, b) => {
      // First compare by priority
      const priorityOrder = {
        [MemoryPriority.CRITICAL]: 0,
        [MemoryPriority.HIGH]: 1,
        [MemoryPriority.MEDIUM]: 2,
        [MemoryPriority.LOW]: 3
      };
      
      const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
      
      // If same priority, compare by timestamp (older first)
      if (priorityDiff === 0) {
        return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
      }
      
      return priorityDiff;
    });
    
    // Remove the lowest priority items until we're back to the limit
    // Never remove CRITICAL items
    const itemsToKeep = sortedItems.filter((item, index) => {
      if (item.priority === MemoryPriority.CRITICAL) return true;
      return index < this.maxMemoryItems;
    });
    
    this.memoryItems = itemsToKeep;
    logger.info(`Pruned memory items. Kept ${this.memoryItems.length} items.`);
  }
  
  /**
   * Update the memory summary based on current memory items
   */
  private async updateMemorySummary(): Promise<void> {
    // This is a simplified implementation
    // In a real system, this would use more sophisticated summarization techniques
    // or call an external AI service
    
    // Reset summary
    this.memorySummary = { key_points: [] };
    
    // Get all symptom items
    const symptomItems = this.memoryItems.filter(item => item.type === 'symptom');
    if (symptomItems.length > 0) {
      this.memorySummary.major_symptoms = symptomItems.map(item => item.text);
    }
    
    // Get medical history items
    const historyItems = this.memoryItems.filter(item => item.type === 'medical_history');
    if (historyItems.length > 0) {
      this.memorySummary.medical_history = historyItems.map(item => item.text);
    }
    
    // Get preference items
    const preferenceItems = this.memoryItems.filter(item => item.type === 'preference');
    if (preferenceItems.length > 0) {
      this.memorySummary.user_preferences = preferenceItems.map(item => item.text);
    }
    
    // Set main complaint (the highest priority symptom)
    const highPrioritySymptoms = symptomItems.filter(
      item => item.priority === MemoryPriority.CRITICAL || item.priority === MemoryPriority.HIGH
    );
    
    if (highPrioritySymptoms.length > 0) {
      this.memorySummary.main_complaint = highPrioritySymptoms[0].text;
    }
    
    // Generate key points (all critical and high items)
    const importantItems = this.memoryItems.filter(
      item => item.priority === MemoryPriority.CRITICAL || item.priority === MemoryPriority.HIGH
    );
    
    this.memorySummary.key_points = importantItems.map(item => item.text);
    
    logger.info('Memory summary updated');
  }
  
  /**
   * Get a summary of the most important memory items
   */
  public getMemorySummary(): MemorySummary {
    return this.memorySummary;
  }
  
  /**
   * Get all memory items (for full context if needed)
   */
  public getAllMemoryItems(): MemoryItem[] {
    return [...this.memoryItems];
  }
  
  /**
   * Get important conversation context for the AI
   */
  public getContextForAI(): string {
    const summary = this.getMemorySummary();
    
    let contextText = 'Conversation Context:\n';
    
    if (summary.main_complaint) {
      contextText += `Main complaint: ${summary.main_complaint}\n`;
    }
    
    if (summary.major_symptoms && summary.major_symptoms.length > 0) {
      contextText += `Major symptoms: ${summary.major_symptoms.join(', ')}\n`;
    }
    
    if (summary.medical_history && summary.medical_history.length > 0) {
      contextText += `Medical history: ${summary.medical_history.join(', ')}\n`;
    }
    
    if (summary.key_points.length > 0) {
      contextText += `Key information: ${summary.key_points.join('; ')}\n`;
    }
    
    return contextText;
  }
  
  /**
   * Set the detected user reading/comprehension level
   */
  public setUserReadingLevel(level: 'basic' | 'intermediate' | 'advanced'): void {
    this.userReadingLevel = level;
    logger.info(`User reading level set to: ${level}`);
  }
  
  /**
   * Get the current user reading/comprehension level
   */
  public getUserReadingLevel(): string {
    return this.userReadingLevel;
  }
  
  /**
   * Generate follow-up questions based on current memory state
   */
  public generateFollowUpQuestions(): string[] {
    // This is a simplified implementation
    // In a real system, this would use more sophisticated question generation
    
    const questions: string[] = [];
    
    // Check symptoms without detailed information
    const symptomItems = this.memoryItems.filter(item => item.type === 'symptom');
    if (symptomItems.length > 0) {
      questions.push("How long have you been experiencing these symptoms?");
      questions.push("On a scale of 1-10, how would you rate the severity?");
    }
    
    // Check for missing personal information
    const hasPersonalInfo = this.memoryItems.some(item => item.type === 'personal_info');
    if (!hasPersonalInfo) {
      questions.push("Have you had any previous medical conditions?");
    }
    
    // Check for medication information
    const hasMedication = this.memoryItems.some(item => item.type === 'medication');
    if (!hasMedication) {
      questions.push("Are you currently taking any medications?");
    }
    
    return questions;
  }
}

// Create a singleton instance for use throughout the application
export const conversationMemory = new HierarchicalMemory();

export default conversationMemory; 