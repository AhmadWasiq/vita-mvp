import express, { Request, Response } from 'express';
import { authenticate, authorizeRole, AuthRequest } from '../middleware/auth';
import doctorAvailabilityModel from '../models/doctorAvailability';
import db from '../database/db';

const router = express.Router();

// Get dashboard stats for doctors
router.get('/dashboard-stats', authenticate, authorizeRole('doctor'), async (req: AuthRequest, res: express.Response) => {
  try {
    // Extract user ID from auth
    const doctorId = req.user?.id;
    console.log('Fetching dashboard stats for doctor', doctorId);
    
    // Get appointment counts
    const appointments = await new Promise<any[]>((resolve, reject) => {
      db.all('SELECT status, COUNT(*) as count FROM appointments WHERE doctor_id = ? GROUP BY status', [doctorId], (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    });
    
    // Get patient count
    const patientData = await new Promise<any>((resolve, reject) => {
      db.get('SELECT COUNT(*) as count FROM users WHERE role = "patient"', (err, row) => {
        if (err) reject(err);
        else resolve(row || { count: 0 });
      });
    });
    
    const patientCount = patientData.count || 0;
    
    // Check if we have any messages or chats
    const messageData = await new Promise<any>((resolve, reject) => {
      db.get('SELECT COUNT(*) as count FROM chat_messages', (err, row) => {
        if (err) reject(err);
        else resolve(row || { count: 0 });
      });
    });
    
    const messageCount = messageData.count || 0;
    
    // Return real data stats
    res.status(200).json({
      success: true,
      data: {
        stats: [
          {
            name: 'Total Patients',
            value: patientCount,
            change: '0%',
            changeType: 'neutral'
          },
          {
            name: 'Today\'s Appointments',
            value: 0,
            change: '0%',
            changeType: 'neutral'
          },
          {
            name: 'Pending Messages',
            value: messageCount,
            change: '0%',
            changeType: 'neutral'
          },
          {
            name: 'Patients Needing Review',
            value: 0,
            change: '0%',
            changeType: 'neutral'
          }
        ]
      }
    });
  } catch (error: any) {
    console.error('Error getting doctor dashboard stats:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to get dashboard stats'
    });
  }
});

/**
 * @route GET /api/doctor/all
 * @description Get all doctors (public endpoint)
 * @access Public
 */
router.get('/all', async (req: Request, res: Response) => {
  try {
    console.log('Getting all doctors (public endpoint)');

    // Query the database for all users with role 'doctor'
    db.all(
      'SELECT id, first_name, last_name, role FROM users WHERE role = "doctor"',
      (err, rows) => {
        if (err) {
          console.error('Error fetching doctors:', err);
          res.status(500).json({ success: false, error: 'Failed to fetch doctors' });
          return;
        }

        if (!rows || rows.length === 0) {
          console.log('No doctors found in database');
          
          // Return an empty array
          res.status(200).json({
            success: true,
            data: {
              doctors: []
            }
          });
          return;
        }
        
        // Return the doctors
        console.log(`Found ${rows.length} doctors`);
        res.status(200).json({
          success: true,
          data: {
            doctors: rows
          }
        });
      }
    );
  } catch (error) {
    console.error('Error in get all doctors route:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Server error'
    });
  }
});

// Update doctor availability
router.post('/availability', authenticate, authorizeRole('doctor'), async (req: AuthRequest, res: express.Response) => {
  try {
    const doctorId = req.user?.id;
    const availabilityData = req.body;
    
    if (!doctorId) {
      res.status(400).json({
        success: false,
        message: 'Doctor ID is required'
      });
      return;
    }
    
    if (!Array.isArray(availabilityData)) {
      res.status(400).json({
        success: false,
        message: 'Availability data must be an array'
      });
      return;
    }
    
    // Get existing availability for the doctor
    const existingAvailability = await doctorAvailabilityModel.findByDoctorId(doctorId);
    
    // Delete existing availability that's not in the updated list
    for (const existing of existingAvailability) {
      const stillExists = availabilityData.some(slot => slot.id === existing.id);
      if (!stillExists) {
        await doctorAvailabilityModel.remove(existing.id);
      }
    }
    
    // Update or create availability slots
    for (const slot of availabilityData) {
      if (slot.id.startsWith('new-')) {
        // Create new slot
        await doctorAvailabilityModel.create(
          doctorId,
          slot.dayOfWeek,
          slot.startTime,
          slot.endTime,
          slot.isAvailable
        );
      } else {
        // Update existing slot
        await doctorAvailabilityModel.update(slot.id, {
          dayOfWeek: slot.dayOfWeek,
          startTime: slot.startTime,
          endTime: slot.endTime,
          isAvailable: slot.isAvailable
        });
      }
    }
    
    res.json({
      success: true,
      message: 'Availability updated successfully'
    });
  } catch (error: any) {
    console.error('Error updating availability:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update availability',
      error: error.message
    });
  }
});

// Get doctor availability
router.get('/availability', authenticate, authorizeRole('doctor'), async (req: AuthRequest, res: express.Response) => {
  try {
    const doctorId = req.user?.id;
    
    if (!doctorId) {
      res.status(400).json({
        success: false,
        message: 'Doctor ID is required'
      });
      return;
    }
    
    // Check if doctor has any availability
    const hasAvailability = await doctorAvailabilityModel.hasDoctorAvailability(doctorId);
    
    // If no availability, create default slots
    if (!hasAvailability) {
      await doctorAvailabilityModel.createDefaultAvailability(doctorId);
    }
    
    // Get updated availability
    const availability = await doctorAvailabilityModel.findByDoctorId(doctorId);
    
    res.json({
      success: true,
      data: {
        availability
      }
    });
  } catch (error: any) {
    console.error('Error fetching availability:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch availability',
      error: error.message
    });
  }
});

export default router; 