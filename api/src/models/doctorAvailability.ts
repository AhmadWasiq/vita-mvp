import db from '../config/database';
import { v4 as uuidv4 } from 'uuid';

export interface DoctorAvailability {
  id: string;
  doctorId: string;
  dayOfWeek: number; // 0-6 (Sunday-Saturday)
  startTime: string; // HH:MM format
  endTime: string; // HH:MM format
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Get all availability slots for a doctor
 */
const findByDoctorId = async (doctorId: string): Promise<DoctorAvailability[]> => {
  return new Promise((resolve, reject) => {
    db.all(
      'SELECT * FROM doctor_availability WHERE doctor_id = ? ORDER BY day_of_week, start_time',
      [doctorId],
      (err, rows) => {
        if (err) {
          reject(err);
          return;
        }
        
        // Convert snake_case to camelCase
        const availability = rows.map((row: any) => ({
          id: row.id,
          doctorId: row.doctor_id,
          dayOfWeek: row.day_of_week,
          startTime: row.start_time,
          endTime: row.end_time,
          isAvailable: Boolean(row.is_available),
          createdAt: row.created_at,
          updatedAt: row.updated_at
        }));
        
        resolve(availability);
      }
    );
  });
};

/**
 * Add a new availability slot for a doctor
 */
const create = async (
  doctorId: string,
  dayOfWeek: number,
  startTime: string,
  endTime: string,
  isAvailable: boolean = true
): Promise<DoctorAvailability> => {
  return new Promise((resolve, reject) => {
    const id = `availability_${uuidv4().replace(/-/g, '')}`;
    const now = new Date().toISOString();
    
    db.run(
      `INSERT INTO doctor_availability (
        id, doctor_id, day_of_week, start_time, end_time,
        is_available, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, doctorId, dayOfWeek, startTime, endTime,
        isAvailable ? 1 : 0, now, now
      ],
      function(err) {
        if (err) {
          reject(err);
          return;
        }
        
        const availability: DoctorAvailability = {
          id,
          doctorId,
          dayOfWeek,
          startTime,
          endTime,
          isAvailable,
          createdAt: now,
          updatedAt: now
        };
        
        resolve(availability);
      }
    );
  });
};

/**
 * Update an availability slot
 */
const update = async (
  id: string,
  updates: Partial<DoctorAvailability>
): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    const now = new Date().toISOString();
    const validUpdates: Record<string, any> = {};
    
    // Add valid fields to update
    if ('dayOfWeek' in updates) validUpdates.day_of_week = updates.dayOfWeek;
    if ('startTime' in updates) validUpdates.start_time = updates.startTime;
    if ('endTime' in updates) validUpdates.end_time = updates.endTime;
    if ('isAvailable' in updates) validUpdates.is_available = updates.isAvailable ? 1 : 0;
    
    // Always update the updated_at timestamp
    validUpdates.updated_at = now;
    
    // Build the SQL SET clause
    const setClause = Object.keys(validUpdates)
      .map(key => `${key} = ?`)
      .join(', ');
    
    // Extract values
    const values = [...Object.values(validUpdates), id];
    
    db.run(
      `UPDATE doctor_availability SET ${setClause} WHERE id = ?`,
      values,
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
 * Delete an availability slot
 */
const remove = async (id: string): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    db.run(
      'DELETE FROM doctor_availability WHERE id = ?',
      [id],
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
 * Get all available doctors for a specific day and time
 */
const findAvailableDoctors = async (
  dayOfWeek: number,
  startTime: string,
  specialistType?: string
): Promise<string[]> => {
  return new Promise((resolve, reject) => {
    let query = `
      SELECT da.doctor_id
      FROM doctor_availability da
      JOIN users u ON da.doctor_id = u.id
      LEFT JOIN doctor_profiles dp ON u.id = dp.user_id
      WHERE da.day_of_week = ?
      AND da.start_time <= ?
      AND da.end_time > ?
      AND da.is_available = 1
      AND u.role = 'doctor'
    `;
    
    const params = [dayOfWeek, startTime, startTime];
    
    // Add specialty filter if provided
    if (specialistType) {
      query += ' AND dp.specialty = ?';
      params.push(specialistType);
    }
    
    db.all(query, params, (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      
      // Extract doctor IDs
      const doctorIds = rows.map((row: any) => row.doctor_id);
      resolve(doctorIds);
    });
  });
};

/**
 * Check if a doctor has any availability
 */
const hasDoctorAvailability = async (doctorId: string): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT COUNT(*) as count FROM doctor_availability WHERE doctor_id = ?',
      [doctorId],
      (err, row: any) => {
        if (err) {
          reject(err);
          return;
        }
        
        resolve(row.count > 0);
      }
    );
  });
};

/**
 * Create default availability for a doctor (9 AM - 5 PM, Monday-Friday)
 */
const createDefaultAvailability = async (doctorId: string): Promise<void> => {
  return new Promise(async (resolve, reject) => {
    try {
      // Create availability for Monday-Friday (1-5)
      for (let day = 1; day <= 5; day++) {
        // Morning slot: 9 AM - 12 PM
        await create(doctorId, day, '09:00', '12:00');
        
        // Afternoon slot: 1 PM - 5 PM
        await create(doctorId, day, '13:00', '17:00');
      }
      
      resolve();
    } catch (error) {
      reject(error);
    }
  });
};

export default {
  findByDoctorId,
  create,
  update,
  remove,
  findAvailableDoctors,
  hasDoctorAvailability,
  createDefaultAvailability
}; 