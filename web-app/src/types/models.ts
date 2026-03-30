export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'patient' | 'doctor' | 'admin';
  profileImage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Patient extends User {
  role: 'patient';
  medicalHistory?: string[];
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other' | 'prefer-not-to-say';
  contactNumber?: string;
  address?: string;
  lastSymptom?: string;
  lastActivity?: string;
  urgencyLevel?: 'low' | 'medium' | 'high' | 'emergency';
  phone?: string;
}

export interface Doctor extends User {
  role: 'doctor';
  specialization?: string;
  licenseNumber?: string;
  bio?: string;
  yearsOfExperience?: number;
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  profileImageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  doctorId?: string;
  date: string;
  title: string;
  description?: string;
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled';
  specialistType?: string;
  symptoms?: string;
  createdAt: string;
  updatedAt: string;
  time: string;
  notes?: string;
}

export interface ChatSession {
  id: string;
  patientId: string;
  title: string;
  status: 'active' | 'archived';
  createdAt: string;
  lastMessageAt: string;
}

export interface ChatMessage {
  id: string;
  chatSessionId: string;
  content: string;
  sender: 'user' | 'ai';
  createdAt: string;
  metadata?: {
    intent?: 'medical' | 'scheduling' | 'general' | 'unknown';
    modelUsed?: 'palmyra-med' | 'gpt-4o-scheduling' | 'gpt-4o-general' | 'palmyra-med-fallback' | 'gpt-4o-fallback' | 'none';
    confidence?: number;
  };
}

export interface ChatSummary {
  chatSessionId: string;
  patientId: string;
  title: string;
  lastMessageAt: string;
  summaryText: string;
  keySymptoms: string[];
  urgencyLevel: 'low' | 'medium' | 'high' | 'emergency';
  recommendedAction?: string;
  generatedAt: string;
  id: string;
  doctorId: string;
  lastMessage: string;
  lastMessageTimestamp: string;
  unreadCount: number;
}

export interface Conversation {
  id: string;
  participants: {
    id: string;
    firstName: string;
    lastName: string;
    role: 'patient' | 'doctor';
    profileImage?: string;
  }[];
  lastMessage: {
    content: string;
    sender: string;
    createdAt: string;
    isRead: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  timestamp: string;
  status: 'sent' | 'delivered' | 'read';
  type: 'text' | 'image' | 'document';
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'appointment' | 'message' | 'system';
  read: boolean;
  createdAt: string;
}

export interface Prescription {
  id: string;
  patientId: string;
  doctorId: string;
  medications: string[];
  instructions: string;
  dateIssued: string;
  expirationDate: string;
  status: 'active' | 'completed' | 'cancelled';
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  doctorId: string;
  date: string;
  diagnosis: string;
  treatment: string;
  notes?: string;
  attachments?: string[];
}

export interface Dashboard {
  appointmentsToday: number;
  newMessages: number;
  pendingReviews: number;
  totalPatients: number;
  recentActivity: string[];
} 