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

// Web app specific types for viewing/managing symptom collections
export interface SymptomCollectionWithPatient extends SymptomCollection {
  patient: {
    id: string;
    name: string;
    age: number;
    gender: string;
    profileImage?: string;
  };
}

export interface SymptomCollectionFilters {
  severity?: SymptomSeverity;
  startDate?: string;
  endDate?: string;
  patientId?: string;
  recommendedAction?: RecommendedAction;
}

export interface DoctorNote {
  id: string;
  doctorId: string;
  symptomCollectionId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface SymptomCollectionService {
  getSymptomCollections(filters?: SymptomCollectionFilters): Promise<SymptomCollectionWithPatient[]>;
  getSymptomCollectionById(id: string): Promise<SymptomCollectionWithPatient | null>;
  addDoctorNote(symptomCollectionId: string, note: string): Promise<DoctorNote>;
  updateTreatmentPlan(symptomCollectionId: string, treatmentPlan: string): Promise<void>;
} 