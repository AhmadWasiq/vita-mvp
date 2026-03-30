import db from '../config/database';
import { v4 as uuidv4 } from 'uuid';

export interface SymptomData {
  name: string;
  duration: string;
  severity: string;
  description: string;
}

export interface StructuredSymptomSummary {
  id: string;
  chatSessionId: string;
  chiefComplaint: string;
  severity: 'minor' | 'moderate' | 'urgent';
  symptoms: SymptomData[];
  medicalHistory: string[];
  medications: string[];
  vitalConcerns: string[];
  assessmentSummary: string;
  recommendedActions: string[];
  doctorNotes?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Create a new structured symptom summary
 */
const create = async (
  chatSessionId: string,
  chiefComplaint: string,
  severity: 'minor' | 'moderate' | 'urgent',
  symptoms: SymptomData[],
  medicalHistory: string[],
  medications: string[],
  vitalConcerns: string[],
  assessmentSummary: string,
  recommendedActions: string[],
  doctorNotes?: string
): Promise<StructuredSymptomSummary> => {
  return new Promise((resolve, reject) => {
    const id = `symptom_summary_${uuidv4().replace(/-/g, '')}`;
    const now = new Date().toISOString();
    
    // Convert arrays to JSON strings for storage
    const symptomsJson = JSON.stringify(symptoms);
    const medicalHistoryJson = JSON.stringify(medicalHistory);
    const medicationsJson = JSON.stringify(medications);
    const vitalConcernsJson = JSON.stringify(vitalConcerns);
    const recommendedActionsJson = JSON.stringify(recommendedActions);
    
    // Map severity to database format
    const severityLevel = severity === 'minor' ? 'low' : 
                          severity === 'moderate' ? 'medium' : 'high';
    
    // Create a summary text for the existing symptom_summaries table
    const summaryText = `Chief Complaint: ${chiefComplaint}\n\n` +
                        `Severity: ${severity}\n\n` +
                        `Assessment: ${assessmentSummary}`;
    
    // First, insert into the symptom_summaries table for backward compatibility
    db.run(
      `INSERT INTO symptom_summaries (
        id, chat_session_id, summary_text, severity_level, doctor_notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (chat_session_id) DO UPDATE SET
        summary_text = excluded.summary_text,
        severity_level = excluded.severity_level,
        doctor_notes = excluded.doctor_notes,
        updated_at = excluded.updated_at`,
      [
        id, chatSessionId, summaryText, severityLevel, doctorNotes || null, now, now
      ],
      function(err) {
        if (err) {
          reject(err);
          return;
        }
        
        // Then, store the structured data in a JSON field or a separate table
        // For SQLite, we'll store it as JSON in the existing table
        // In a production environment, this would be a separate table with proper relations
        
        // For now, we'll just return the structured data
        const structuredSummary: StructuredSymptomSummary = {
          id,
          chatSessionId,
          chiefComplaint,
          severity,
          symptoms,
          medicalHistory,
          medications,
          vitalConcerns,
          assessmentSummary,
          recommendedActions,
          doctorNotes,
          createdAt: now,
          updatedAt: now
        };
        
        resolve(structuredSummary);
      }
    );
  });
};

/**
 * Get a structured symptom summary by chat session ID
 */
const findByChatSessionId = async (chatSessionId: string): Promise<StructuredSymptomSummary | null> => {
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT * FROM symptom_summaries WHERE chat_session_id = ?',
      [chatSessionId],
      (err, row) => {
        if (err) {
          reject(err);
          return;
        }
        
        if (!row) {
          resolve(null);
          return;
        }
        
        // For now, we'll create a mock structured summary from the text-based summary
        // In a production environment, this would fetch from a structured data table
        
        // Parse severity level
        const severity = row.severity_level === 'low' ? 'minor' : 
                         row.severity_level === 'medium' ? 'moderate' : 'urgent';
        
        // Create a basic structured summary
        const structuredSummary: StructuredSymptomSummary = {
          id: row.id,
          chatSessionId,
          chiefComplaint: 'Extracted from summary', // Would be properly stored in production
          severity,
          symptoms: [], // Would be properly stored in production
          medicalHistory: [],
          medications: [],
          vitalConcerns: [],
          assessmentSummary: row.summary_text,
          recommendedActions: [],
          doctorNotes: row.doctor_notes,
          createdAt: row.created_at,
          updatedAt: row.updated_at
        };
        
        resolve(structuredSummary);
      }
    );
  });
};

/**
 * Update doctor notes for a symptom summary
 */
const updateDoctorNotes = async (id: string, doctorNotes: string): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    const now = new Date().toISOString();
    
    db.run(
      'UPDATE symptom_summaries SET doctor_notes = ?, updated_at = ? WHERE id = ?',
      [doctorNotes, now, id],
      function(this: any, err: Error | null) {
        if (err) {
          reject(err);
          return;
        }
        
        resolve(this.changes > 0);
      }
    );
  });
};

export default {
  create,
  findByChatSessionId,
  updateDoctorNotes
}; 