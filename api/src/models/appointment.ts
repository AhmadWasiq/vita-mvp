import db from '../config/database';
import { v4 as uuidv4 } from 'uuid';

export interface Appointment {
  id: string;
  userId: string;
  doctorId?: string;
  title: string;
  description?: string;
  date: string; // ISO string
  status: 'scheduled' | 'completed' | 'cancelled';
  specialistType?: string;
  symptoms?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Get all appointments for a user
 */
const findByUserId = async (userId: string): Promise<Appointment[]> => {
  return new Promise((resolve, reject) => {
    db.all(
      'SELECT * FROM appointments WHERE user_id = ? ORDER BY date DESC',
      [userId],
      (err, rows) => {
        if (err) {
          reject(err);
          return;
        }
        
        const appointments: Appointment[] = rows.map(row => ({
          id: row.id,
          userId: row.user_id,
          doctorId: row.doctor_id,
          title: row.title,
          description: row.description,
          date: row.date,
          status: row.status,
          specialistType: row.specialist_type,
          symptoms: row.symptoms,
          createdAt: row.created_at,
          updatedAt: row.updated_at
        }));
        
        resolve(appointments);
      }
    );
  });
};

/**
 * Find appointments by doctor ID
 */
const findByDoctorId = async (doctorId: string): Promise<Appointment[]> => {
  return new Promise((resolve, reject) => {
    db.all(
      'SELECT * FROM appointments WHERE doctor_id = ? ORDER BY date DESC',
      [doctorId],
      (err, rows) => {
        if (err) {
          reject(err);
          return;
        }
        
        const appointments: Appointment[] = rows.map(row => ({
          id: row.id,
          userId: row.user_id,
          doctorId: row.doctor_id,
          title: row.title,
          description: row.description,
          date: row.date,
          status: row.status,
          specialistType: row.specialist_type,
          symptoms: row.symptoms,
          createdAt: row.created_at,
          updatedAt: row.updated_at
        }));
        
        resolve(appointments);
      }
    );
  });
};

/**
 * Create a new appointment
 */
const create = async (
  userId: string,
  title: string,
  date: string,
  doctorId?: string,
  description?: string,
  specialistType?: string,
  symptoms?: string
): Promise<Appointment> => {
  return new Promise((resolve, reject) => {
    const id = `appointment_${uuidv4().replace(/-/g, '')}`;
    const now = new Date().toISOString();
    const status = 'scheduled';
    
    db.run(
      `INSERT INTO appointments (
        id, user_id, doctor_id, title, description, date, status, 
        specialist_type, symptoms, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, userId, doctorId, title, description, date, status, 
        specialistType, symptoms, now, now
      ],
      function(err) {
        if (err) {
          reject(err);
          return;
        }
        
        const appointment: Appointment = {
          id,
          userId,
          doctorId,
          title,
          description,
          date,
          status,
          specialistType,
          symptoms,
          createdAt: now,
          updatedAt: now
        };
        
        resolve(appointment);
      }
    );
  });
};

/**
 * Update appointment status
 */
const updateStatus = async (
  id: string,
  status: 'scheduled' | 'completed' | 'cancelled'
): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    const now = new Date().toISOString();
    
    db.run(
      'UPDATE appointments SET status = ?, updated_at = ? WHERE id = ?',
      [status, now, id],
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

/**
 * Get appointment by ID
 */
const findById = async (id: string): Promise<Appointment | null> => {
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT * FROM appointments WHERE id = ?',
      [id],
      (err, row) => {
        if (err) {
          reject(err);
          return;
        }
        
        if (!row) {
          resolve(null);
          return;
        }
        
        const appointment: Appointment = {
          id: row.id,
          userId: row.user_id,
          doctorId: row.doctor_id,
          title: row.title,
          description: row.description,
          date: row.date,
          status: row.status,
          specialistType: row.specialist_type,
          symptoms: row.symptoms,
          createdAt: row.created_at,
          updatedAt: row.updated_at
        };
        
        resolve(appointment);
      }
    );
  });
};

/**
 * Check if a doctor has a conflicting appointment
 * @param doctorId The doctor's ID
 * @param date The appointment date string (ISO format)
 * @param durationMinutes The appointment duration in minutes (default 30)
 * @returns True if there's a conflict, false otherwise
 */
const hasConflictingAppointment = async (
  doctorId: string,
  date: string,
  durationMinutes: number = 30
): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    // Convert the appointment date to a Date object
    const appointmentDate = new Date(date);
    const startTime = appointmentDate.getTime();
    
    // Calculate the end time based on duration
    const endTime = new Date(startTime + durationMinutes * 60 * 1000).getTime();
    
    // Get all appointments for this doctor on the same day
    const appointmentDateOnly = date.split('T')[0];
    
    db.all(
      `SELECT * FROM appointments 
       WHERE doctor_id = ? 
       AND date LIKE ? 
       AND status = 'scheduled'`,
      [doctorId, `${appointmentDateOnly}%`],
      (err, rows) => {
        if (err) {
          reject(err);
          return;
        }
        
        // Check if any existing appointments overlap with the proposed time
        const hasConflict = rows.some((row: any) => {
          const existingDate = new Date(row.date);
          const existingStartTime = existingDate.getTime();
          const existingEndTime = existingStartTime + durationMinutes * 60 * 1000;
          
          // Check for overlap
          return (
            (startTime >= existingStartTime && startTime < existingEndTime) || // New start during existing
            (endTime > existingStartTime && endTime <= existingEndTime) || // New end during existing
            (startTime <= existingStartTime && endTime >= existingEndTime) // New encompasses existing
          );
        });
        
        resolve(hasConflict);
      }
    );
  });
};

/**
 * Find appointments for a doctor on a specific date
 * @param doctorId The doctor's ID
 * @param date Date string in YYYY-MM-DD format
 * @returns Array of appointments on the specified date
 */
const findByDoctorIdAndDate = async (
  doctorId: string,
  date: string
): Promise<Appointment[]> => {
  return new Promise((resolve, reject) => {
    db.all(
      'SELECT * FROM appointments WHERE doctor_id = ? AND date LIKE ? AND status = ?',
      [doctorId, `${date}%`, 'scheduled'],
      (err, rows) => {
        if (err) {
          reject(err);
          return;
        }
        
        const appointments: Appointment[] = rows.map(row => ({
          id: row.id,
          userId: row.user_id,
          doctorId: row.doctor_id,
          title: row.title,
          description: row.description,
          date: row.date,
          status: row.status,
          specialistType: row.specialist_type,
          symptoms: row.symptoms,
          createdAt: row.created_at,
          updatedAt: row.updated_at
        }));
        
        resolve(appointments);
      }
    );
  });
};

export default {
  findByUserId,
  findByDoctorId,
  create,
  updateStatus,
  findById,
  hasConflictingAppointment,
  findByDoctorIdAndDate
}; 