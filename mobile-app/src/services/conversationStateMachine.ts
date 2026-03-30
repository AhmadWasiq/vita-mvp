import memoryService, { ConversationMemory } from './memory';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Define necessary types if not already imported
interface Message {
  sender: 'user' | 'ai';
  content: string;
}

/**
 * This service implements a state machine to guide the conversation flow
 * and ensure a systematic approach to gathering information from patients
 */

// Define the different stages of a medical conversation
export type ConversationStage = 
  | 'initial'       // Opening, general information gathering
  | 'followup'      // Detailed symptom exploration
  | 'assessment'    // Determine severity and potential next steps
  | 'recommendation'; // Provide advice based on assessment

// Define the events that can trigger state transitions
export type ConversationEvent =
  | 'SYMPTOM_MENTIONED'        // Patient mentioned a symptom
  | 'BASIC_INFO_GATHERED'      // We have the primary complaint
  | 'DETAILED_INFO_GATHERED'   // We have enough follow-up information
  | 'SEVERITY_DETERMINED'      // We've assessed the situation
  | 'RESTART';                 // Start over

// Define transitions between states
const stateTransitions: Record<ConversationStage, Partial<Record<ConversationEvent, ConversationStage>>> = {
  initial: {
    SYMPTOM_MENTIONED: 'followup',
    BASIC_INFO_GATHERED: 'followup',
    RESTART: 'initial'
  },
  followup: {
    DETAILED_INFO_GATHERED: 'assessment',
    RESTART: 'initial'
  },
  assessment: {
    SEVERITY_DETERMINED: 'recommendation',
    RESTART: 'initial'
  },
  recommendation: {
    RESTART: 'initial'
  }
};

// Define the prompts for each stage to guide the AI
const stagePrompts: Record<ConversationStage, string> = {
  initial: `You are a friendly healthcare assistant. Greet the user and ask about their main health concern or symptom. 
Be empathetic but professional. Don't provide medical advice yet.`,

  followup: `Ask follow-up questions to gather more information about the user's symptoms.
• Ask about duration (When did it start? Is it constant or intermittent?)
• Ask about severity (On a scale of 1-10, how would you rate the discomfort/pain?)
• Ask about triggers (What makes it worse or better?)
• Ask about associated symptoms (Any other symptoms accompanying the main issue?)
• Ask about medical history (Any existing conditions or relevant health issues?)
• Ask about medications (Are you currently taking any medications?)
• Ask if they've experienced this before

• Ask only ONE or TWO questions at a time to avoid overwhelming the user
• Be conversational and empathetic
• DO NOT provide medical advice at this stage
• Focus on understanding their symptoms fully`,

  assessment: `Based on the information gathered, provide a brief assessment of the user's condition.
Clearly indicate your assessment of the severity level as one of: minor, moderate, or urgent.

Structure your assessment as follows:
1. Briefly summarize the main symptoms reported
2. Mention duration, severity, and any triggers
3. Clearly state the assessed severity level (minor, moderate, or urgent)
4. If urgent (examples: severe chest pain, signs of stroke, difficulty breathing, severe allergic reaction), 
   advise seeking immediate medical attention.

DO NOT diagnose specific conditions or diseases.
DO NOT suggest specific medications.
DO focus on whether the user should:
- Monitor symptoms (for minor issues)
- Consult with a healthcare provider within a few days (for moderate issues)
- Seek immediate medical attention (for urgent issues)`,

  recommendation: `Based on your assessment, provide practical recommendations for the user.

For minor conditions:
- Suggest basic self-care measures relevant to their symptoms
- Advise on when they should consider seeing a doctor if symptoms persist
- Offer general lifestyle suggestions that might help

For moderate conditions:
- Advise consulting with a healthcare provider within the next few days
- Suggest temporary relief measures they might try in the meantime
- Be clear that these are temporary measures only

For urgent conditions:
- Reiterate the need to seek immediate medical attention
- Be clear and direct that they should not delay seeking help
- Do not suggest self-care measures that might delay them seeking care

In all cases:
- Ask if they have any questions about your recommendations
- Remember, you're guiding them on next steps, not replacing professional medical care
- DO NOT suggest specific medications by name`
};

class ConversationStateMachine {
  // Get the current stage for a session
  async getCurrentStage(sessionId: string): Promise<ConversationStage> {
    const memory = await memoryService.getConversationMemory(sessionId);
    return memory.gatheringStage as ConversationStage;
  }
  
  // Add a message to the conversation and update memory
  async addMessage(message: any): Promise<void> {
    try {
      // Ensure we have a valid message with required properties
      if (!message || !message.sender || !message.text) {
        console.error('Invalid message format for addMessage');
        return;
      }
      
      // Convert to the internal message format expected by other functions
      const internalMessage = {
        sender: message.sender,
        content: message.text
      };
      
      // Get the session ID from the message or use a default
      const sessionId = message.sessionId || message.session || 'default-session';
      
      // Store the message in AsyncStorage for history
      try {
        // Get existing messages
        const existingMessagesStr = await AsyncStorage.getItem(`${sessionId}_messages`);
        let messages = existingMessagesStr ? JSON.parse(existingMessagesStr) : [];
        
        // Add new message
        messages.push({
          ...message,
          timestamp: message.timestamp || new Date().toISOString()
        });
        
        // Save updated messages
        await AsyncStorage.setItem(`${sessionId}_messages`, JSON.stringify(messages));
        console.log(`Saved message for session ${sessionId}`);
        
        // If we have both user and AI messages, process them for memory
        if (message.sender === 'ai' && messages.length >= 2) {
          const lastUserMessage = messages.filter((m: any) => m.sender === 'user').pop();
          if (lastUserMessage) {
            await this.processMessageForMemory(
              sessionId,
              lastUserMessage.text,
              message.text
            );
          }
        }
      } catch (storageError) {
        console.error('Error saving message to AsyncStorage:', storageError);
      }
      
      // Trigger stage transition if needed
      await this.evaluateStageTransition(sessionId);
    } catch (error) {
      console.error('Error in addMessage:', error);
    }
  }
  
  // Process a pair of messages to update memory
  private async processMessageForMemory(
    sessionId: string,
    userText: string,
    aiText: string
  ): Promise<void> {
    try {
      // Get current memory for this session
      const memory = await memoryService.getConversationMemory(sessionId);
      
      // Update answered questions if this was a question-answer pair
      if (aiText.includes('?')) {
        // Check if the AI asked a question and the user answered it
        memory.answeredQuestions.push({
          question: aiText,
          answer: userText
        });
      }
      
      // Update the context with the current AI understanding
      memory.conversationContext = `${memory.conversationContext}\nAI: ${aiText}`;
      
      // Rely on the LLM to identify symptoms and update memory via symptomCollection service
      // The explicit symptom detection logic has been removed to avoid duplication
      
      // Save the updated memory
      await memoryService.saveConversationMemory(sessionId, memory);
    } catch (error) {
      console.error('Error processing message for memory:', error);
    }
  }
  
  // Evaluate if a stage transition should occur
  private async evaluateStageTransition(sessionId: string): Promise<void> {
    // Get current memory and stage
    const memory = await memoryService.getConversationMemory(sessionId);
    const currentStage = memory.gatheringStage as ConversationStage;
    
    // For now, we'll rely on the LLM to determine state transitions through
    // the symptomCollection service. This simplifies our code and avoids duplication.
    
    // Advanced stage transitions will be handled by the unified LLM-based approach
  }
  
  // Get the system prompt for the current conversation stage
  async getSystemPromptForStage(sessionId: string): Promise<string> {
    try {
      // Get the current stage
      const currentStage = await this.getCurrentStage(sessionId);
      
      // Return the appropriate system prompt for this stage
      return stagePrompts[currentStage];
    } catch (error) {
      console.error('Error getting system prompt for stage:', error);
      // Return the initial stage prompt as a fallback
      return stagePrompts.initial;
    }
  }
  
  // Get the memory for a conversation
  async getConversationMemory(sessionId: string): Promise<ConversationMemory> {
    return memoryService.getConversationMemory(sessionId);
  }
  
  // Transition to a specific stage
  async transitionToStage(sessionId: string, stage: ConversationStage): Promise<void> {
    try {
    const memory = await memoryService.getConversationMemory(sessionId);
      memory.gatheringStage = stage;
      await memoryService.saveConversationMemory(sessionId, memory);
      console.log(`Transitioned session ${sessionId} to stage: ${stage}`);
    } catch (error) {
      console.error('Error transitioning stage:', error);
      }
    }
    
  // Restart the conversation by resetting the stage and memory
  async restartConversation(sessionId: string): Promise<void> {
    try {
      // Clear the messages
      await AsyncStorage.removeItem(`${sessionId}_messages`);
      
      // Reset the memory
      await memoryService.resetConversationMemory(sessionId);
    
      // Set the stage back to initial
      const memory = await memoryService.getConversationMemory(sessionId);
      memory.gatheringStage = 'initial';
      await memoryService.saveConversationMemory(sessionId, memory);
      
      console.log(`Restarted conversation for session ${sessionId}`);
  } catch (error) {
      console.error('Error restarting conversation:', error);
    }
  }
}

export default new ConversationStateMachine(); 