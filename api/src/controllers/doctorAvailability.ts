import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import sqlite3 from 'sqlite3';
import { v4 as uuidv4 } from 'uuid';

const db = new sqlite3.Database('db.sqlite');

interface TimeSlot {
  id: string;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

interface DayAvailability {
  date: string;
  slots: TimeSlot[];
}

interface DoctorAvailabilityRow {
  id: string;
  doctor_id: string;
  date: string;
  start_time: string;
  end_time: string;
  is_available: number;
  created_at: string;
  updated_at: string;
}

export const setDoctorAvailability = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user || !req.user.id) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    const { date, slots } = req.body as DayAvailability;

    // Delete existing slots for this date
    db.run('DELETE FROM doctor_availability WHERE doctor_id = ? AND date = ?', 
      [req.user.id, date], 
      (err) => {
        if (err) {
          console.error('Error deleting existing slots:', err);
          res.status(500).json({ success: false, error: 'Error updating availability' });
          return;
        }

        // Insert new slots
        const stmt = db.prepare(`
          INSERT INTO doctor_availability (id, doctor_id, date, start_time, end_time, is_available)
          VALUES (?, ?, ?, ?, ?, ?)
        `);

        slots.forEach(slot => {
          stmt.run([
            uuidv4(),
            req.user.id,
            date,
            slot.startTime,
            slot.endTime,
            slot.isAvailable ? 1 : 0
          ]);
        });

        stmt.finalize();
        res.json({ success: true });
      }
    );
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getDoctorAvailability = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user || !req.user.id) {
      res.status(401).json({ success: false, error: 'User not authenticated' });
      return;
    }

    const { date } = req.query;

    if (!date) {
      res.status(400).json({ success: false, error: 'Date is required' });
      return;
    }

    db.all(
      'SELECT * FROM doctor_availability WHERE doctor_id = ? AND date = ?',
      [req.user.id, date],
      (err, rows: DoctorAvailabilityRow[]) => {
        if (err) {
          console.error('Error fetching availability:', err);
          res.status(500).json({ success: false, error: 'Error fetching availability' });
          return;
        }

        const slots = rows.map(row => ({
          id: row.id,
          startTime: row.start_time,
          endTime: row.end_time,
          isAvailable: Boolean(row.is_available)
        }));

        res.json({ success: true, slots });
      }
    );
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
}; 