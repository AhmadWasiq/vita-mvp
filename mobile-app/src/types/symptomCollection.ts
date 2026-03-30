// Types for the symptom collection feature

export interface Symptom {
  name: string;
  severity: SymptomSeverity;
  duration?: string;
  frequency?: string;
  description?: string;
  location?: string; // body location
  triggers?: string[]; // what triggers or worsens the symptom
  relievingFactors?: string[]; // what helps relieve the symptom
}

export enum SymptomSeverity {
  MINOR = "minor",
  MODERATE = "moderate",
  SEVERE = "severe",
  URGENT = "urgent"
}

export interface SymptomCollection {
  patientId: string;
  symptoms: Symptom[];
  vitalConcerns: string[]; // any urgent medical concerns
  context: string; // additional context about patient's situation
  recommendedAction?: RecommendedAction;
  conversationHistory: Message[];
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export enum RecommendedAction {
  SELF_CARE = "selfCare",
  APPOINTMENT = "scheduleAppointment",
  URGENT_CARE = "seekUrgentCare",
  EMERGENCY = "seekEmergency"
}

export interface Message {
  id: string;
  content: string;
  role: "user" | "assistant";
  timestamp: string; // ISO string
}

export interface SymptomCollectionRequest {
  message: string; 
  patientId: string;
  conversationId?: string;
}

export interface SymptomCollectionResponse {
  message: string;
  symptomCollection?: SymptomCollection;
  conversationId: string;
  isComplete: boolean; // indicates if symptom collection is complete
}

export interface SymptomCollectionService {
  processMessage(request: SymptomCollectionRequest): Promise<SymptomCollectionResponse>;
  getSymptomCollection(conversationId: string): Promise<SymptomCollection | null>;
} 