import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import AppointmentModel from '../models/appointment';
import DoctorAvailabilityModel from '../models/doctorAvailability';
import UserModel from '../models/user';
import db from '../database/db';

/**
 * Get all appointments for the current user
 * @route GET /api/appointments
 */
export const getUserAppointments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user || !req.user.id) {
      res.status(401).json({
        success: false,
        error: 'User not authenticated'
      });
      return;
    }

    let appointments;
    
    // Check if the user is a doctor
    if (req.user.role === 'doctor') {
      console.log('Getting appointments for doctor:', req.user.id);
      appointments = await AppointmentModel.findByDoctorId(req.user.id);
    } else {
      // Regular patient user
      console.log('Getting appointments for patient:', req.user.id);
      appointments = await AppointmentModel.findByUserId(req.user.id);
    }
    
    console.log(`Found ${appointments.length} appointments`);
    
    res.status(200).json({
      success: true,
      data: { appointments }
    });
  } catch (error: any) {
    console.error('Error getting appointments:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Error retrieving appointments'
    });
  }
};

/**
 * Create a new appointment
 * @route POST /api/appointments
 */
export const createAppointment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Debug authentication issues
    console.log('=== CREATE APPOINTMENT DEBUG ===');
    console.log('Auth user:', req.user);
    console.log('Auth token in headers:', req.headers.authorization?.substring(0, 20) + '...');
    console.log('Request body:', JSON.stringify(req.body));
    
    if (!req.user || !req.user.id) {
      console.log('ERROR: User not authenticated');
      res.status(401).json({
        success: false,
        error: 'User not authenticated'
      });
      return;
    }

    // Extract data with multiple possible field names to support different clients
    const title = req.body.title || req.body.reason || `Appointment for ${req.user.firstName || ''} ${req.user.lastName || ''}`;
    const date = req.body.date || req.body.scheduledDate;
    const time = req.body.time;
    const doctorId = req.body.doctorId || req.body.doctor || req.body.doctor_id;
    const description = req.body.description || req.body.reason || req.body.notes || '';
    const specialistType = req.body.specialistType || req.body.specialist || 'General Practitioner';
    const symptoms = req.body.symptoms || req.body.notes || '';
    
    console.log('Doctorld:', doctorId);

    // If no doctorId was provided, try to find a default doctor
    let assignedDoctorId = doctorId;
    
    if (!assignedDoctorId) {
      console.log('No doctor ID provided, looking for default doctor');
      
      // Try to find a doctor in the database
      try {
        // First look for any doctor
        db.get('SELECT id FROM users WHERE role = "doctor" LIMIT 1', (err, row: any) => {
          if (err || !row) {
            console.log('Error finding default doctor or no doctors found:', err);
            // Use the hardcoded doctor ID as a last resort
            const defaultDoctorId = "user_561333d0ee714f31bb7e5f9262d1d53e";
            console.log('Using hardcoded default doctor ID:', defaultDoctorId);
            
            createAppointmentWithDoctor(defaultDoctorId);
          } else {
            console.log('Found default doctor ID:', row.id);
            createAppointmentWithDoctor(row.id);
          }
        });
        return; // Exit this function since we're creating the appointment in the callback
      } catch (error) {
        console.error('Error finding default doctor:', error);
        // Continue with null doctor ID, the model can handle it
        createAppointmentWithDoctor(undefined);
        return;
      }
    } else {
      // We have a doctor ID, proceed normally
      createAppointmentWithDoctor(assignedDoctorId);
    }
    
    // Helper function to create appointment with a specific doctor ID
    async function createAppointmentWithDoctor(docId: string | undefined) {
      // Validate required fields
      if (!date) {
        res.status(400).json({
          success: false,
          error: 'Date is required'
        });
        return;
      }
      
      // Create a datetime string from date and time
      let appointmentDateTime: string;
      if (time) {
        // If time is provided, combine date and time
        appointmentDateTime = `${date}T${time}:00`;
      } else if (date.includes('T')) {
        // If date already includes time part
        appointmentDateTime = date;
      } else {
        // Otherwise just use the date (defaulting to start of day)
        appointmentDateTime = `${date}T00:00:00`;
      }
      
      // Validate datetime format
      if (isNaN(new Date(appointmentDateTime).getTime())) {
        res.status(400).json({
          success: false,
          error: 'Invalid date/time format. Please use YYYY-MM-DD for date and HH:MM for time.'
        });
        return;
      }
      
      console.log('Creating appointment with doctor ID:', docId);
      
      try {
        const appointment = await AppointmentModel.create(
          req.user.id,
          title || `Appointment for ${req.user.firstName || ''} ${req.user.lastName || ''}`,
          appointmentDateTime,
          docId,
          description,
          specialistType,
          symptoms
        );
        
        res.status(201).json({
          success: true,
          data: { 
            appointment,
            message: docId 
              ? 'Appointment created and doctor assigned'
              : 'Appointment created, pending doctor assignment'
          }
        });
      } catch (error: any) {
        console.error('Error creating appointment:', error);
        res.status(500).json({
          success: false,
          error: error.message || 'Error creating appointment'
        });
      }
    }
  } catch (error: any) {
    console.error('Error creating appointment:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Error creating appointment'
    });
  }
};

/**
 * Get a specific appointment by ID
 * @route GET /api/appointments/:id
 */
export const getAppointmentById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user || !req.user.id) {
      res.status(401).json({
        success: false,
        error: 'User not authenticated'
      });
      return;
    }

    const appointmentId = req.params.id;
    
    if (!appointmentId) {
      res.status(400).json({
        success: false,
        error: 'Appointment ID is required'
      });
      return;
    }
    
    const appointment = await AppointmentModel.findById(appointmentId);
    
    if (!appointment) {
      res.status(404).json({
        success: false,
        error: 'Appointment not found'
      });
      return;
    }
    
    // Ensure the appointment belongs to the user
    if (appointment.userId !== req.user.id) {
      res.status(403).json({
        success: false,
        error: 'Unauthorized to access this appointment'
      });
      return;
    }
    
    res.status(200).json({
      success: true,
      data: { appointment }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message || 'Error retrieving appointment'
    });
  }
};

/**
 * Update appointment status
 * @route PATCH /api/appointments/:id/status
 */
export const updateAppointmentStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user || !req.user.id) {
      res.status(401).json({
        success: false,
        error: 'User not authenticated'
      });
      return;
    }

    const appointmentId = req.params.id;
    const { status } = req.body;
    
    if (!appointmentId) {
      res.status(400).json({
        success: false,
        error: 'Appointment ID is required'
      });
      return;
    }
    
    if (!status || !['scheduled', 'completed', 'cancelled'].includes(status)) {
      res.status(400).json({
        success: false,
        error: 'Valid status is required (scheduled, completed, or cancelled)'
      });
      return;
    }
    
    // Check if appointment exists and belongs to user
    const appointment = await AppointmentModel.findById(appointmentId);
    
    if (!appointment) {
      res.status(404).json({
        success: false,
        error: 'Appointment not found'
      });
      return;
    }
    
    if (appointment.userId !== req.user.id) {
      res.status(403).json({
        success: false,
        error: 'Unauthorized to update this appointment'
      });
      return;
    }
    
    // Update status
    const success = await AppointmentModel.updateStatus(
      appointmentId,
      status as 'scheduled' | 'completed' | 'cancelled'
    );
    
    if (!success) {
      res.status(500).json({
        success: false,
        error: 'Failed to update appointment status'
      });
      return;
    }
    
    // Get updated appointment
    const updatedAppointment = await AppointmentModel.findById(appointmentId);
    
    res.status(200).json({
      success: true,
      data: { appointment: updatedAppointment }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message || 'Error updating appointment status'
    });
  }
};

/**
 * Get available appointment slots
 * @route GET /api/appointments/available-slots
 */
export const getAvailableSlots = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Remove authentication check since this endpoint is now public
    // We want patients to be able to see available slots before logging in
    
    // Define interfaces for our data structures
    interface TimeSlot {
      id: string;
      startTime: string;
      endTime: string;
      available: boolean;
      doctorId?: string;
    }
    
    interface AvailableDay {
      date: string;
      day: number;
      month: string;
      weekday: string;
      slots: TimeSlot[];
    }
    
    interface DbRow {
      id: string;
      date: string;
      start_time: string;
      end_time: string;
      is_available: number;
      doctor_id: string;
      first_name: string;
      last_name: string;
      role: string;
      [key: string]: any; // For any other properties
    }
    
    // Parse query parameters
    const startDate = req.query.startDate as string || new Date().toISOString().split('T')[0];
    const endDate = req.query.endDate as string;
    const severityLevel = req.query.severity as string || 'minor'; // minor, moderate, urgent
    const timezone = req.query.timezone as string || 'UTC'; // Client timezone
    
    console.log('=== AVAILABLE SLOTS DEBUG ===');
    console.log('Query params:', { startDate, endDate, severityLevel, timezone });
    
    // Convert timezone offset string to minutes if provided
    let timezoneOffsetMinutes = 0;
    if (timezone && timezone !== 'UTC') {
      const timezoneParts = timezone.match(/([+-])(\d{2}):?(\d{2})?/);
      if (timezoneParts) {
        const [_, sign, hours, minutes] = timezoneParts;
        timezoneOffsetMinutes = (parseInt(hours) * 60 + (parseInt(minutes || '0'))) * (sign === '+' ? 1 : -1);
      }
    }

    // Check if doctor_availability table exists
    db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='doctor_availability'", (err, tableExists) => {
      if (err) {
        console.error('Error checking if doctor_availability table exists:', err);
        res.status(500).json({
        success: false,
          error: 'Database error checking tables'
      });
      return;
    }
    
      if (!tableExists) {
        console.error('doctor_availability table does not exist');
        res.status(500).json({
          success: false,
          error: 'Required database table not found'
        });
        return;
      }
      
      // Check if users table exists with required columns
      db.get("PRAGMA table_info(users)", (err, userTableInfo) => {
        if (err) {
          console.error('Error checking users table structure:', err);
          res.status(500).json({
            success: false,
            error: 'Database error checking user table'
          });
          return;
        }
        
        console.log('Users table info:', userTableInfo);
        
        // Get all doctors with their availability
        const query = `
          SELECT 
            da.id,
            da.date,
            da.start_time,
            da.end_time,
            da.is_available,
            u.id as doctor_id,
            u.first_name,
            u.last_name,
            u.role
          FROM doctor_availability da
          JOIN users u ON da.doctor_id = u.id
          WHERE da.date >= ? AND da.is_available = 1
          AND u.role = 'doctor'
          ORDER BY da.date, da.start_time
        `;
        
        console.log('Executing query:', query);
        console.log('Query params:', [startDate]);

        db.all(query, [startDate], (err, rows: DbRow[]) => {
          if (err) {
            console.error('Error fetching available slots:', err);
            res.status(500).json({
              success: false,
              error: 'Error fetching available slots'
            });
            return;
          }
          
          console.log(`Found ${rows?.length || 0} available slots`);
          
          if (!rows || rows.length === 0) {
            res.json({
              success: true,
              availableSlots: [],
              recommendedTimeframe: 'within_7_days',
              timezone,
              usingMockData: false
            });
            return;
          }

          // Group slots by date
          const slotsByDate = new Map<string, TimeSlot[]>();
          rows.forEach(row => {
            console.log('Processing row:', row);
            const date = row.date;
            if (!slotsByDate.has(date)) {
              slotsByDate.set(date, []);
            }
            slotsByDate.get(date)?.push({
              id: row.id,
              startTime: row.start_time,
              endTime: row.end_time,
              available: Boolean(row.is_available),
              doctorId: row.doctor_id
            });
          });

          // Convert to AvailableDay format
          const availableDays: AvailableDay[] = [];
          slotsByDate.forEach((slots, date) => {
            const dayDate = new Date(date);
            availableDays.push({
              date,
              day: dayDate.getDate(),
              month: dayDate.toLocaleString('default', { month: 'long' }),
              weekday: dayDate.toLocaleString('default', { weekday: 'long' }),
              slots
            });
          });

          // Sort by date
          availableDays.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

          // Determine recommended timeframe based on severity
          let recommendedTimeframe: 'immediate' | 'within_3_days' | 'within_7_days' = 'within_7_days';
          if (severityLevel === 'urgent') {
            recommendedTimeframe = 'immediate';
          } else if (severityLevel === 'moderate') {
            recommendedTimeframe = 'within_3_days';
          }

          res.json({
        success: true,
            availableSlots: availableDays,
            recommendedTimeframe,
            timezone,
            usingMockData: false
          });
        });
      });
    });
  } catch (error: any) {
    console.error('Error in getAvailableSlots:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Error fetching available slots'
    });
  }
};

/**
 * Update an appointment's status
 * @route PATCH /api/appointments/:id
 */
export const updateAppointment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user || !req.user.id) {
      res.status(401).json({
        success: false,
        error: 'User not authenticated'
      });
      return;
    }

    const appointmentId = req.params.id;
    const { status } = req.body;
    
    if (!appointmentId) {
      res.status(400).json({
        success: false,
        error: 'Appointment ID is required'
      });
      return;
    }
    
    if (!status || !['scheduled', 'completed', 'cancelled'].includes(status)) {
      res.status(400).json({
        success: false,
        error: 'Valid status is required (scheduled, completed, or cancelled)'
      });
      return;
    }
    
    // Find the appointment to verify ownership
    const appointment = await AppointmentModel.findById(appointmentId);
    
    if (!appointment) {
      res.status(404).json({
        success: false,
        error: 'Appointment not found'
      });
      return;
    }
    
    // Check if user is authorized to update this appointment
    // Allow if the user is the patient who created it OR the assigned doctor
    if (appointment.userId !== req.user.id && appointment.doctorId !== req.user.id) {
      res.status(403).json({
        success: false,
        error: 'Not authorized to update this appointment'
      });
      return;
    }
    
    // Update the appointment status
    const updated = await AppointmentModel.updateStatus(appointmentId, status);
    
    if (updated) {
      // Get the updated appointment
      const updatedAppointment = await AppointmentModel.findById(appointmentId);
      
      res.status(200).json({
        success: true,
        data: { 
          appointment: updatedAppointment,
          message: `Appointment ${status}`
        }
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Failed to update appointment'
      });
    }
  } catch (error: any) {
    console.error('Error updating appointment:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Error updating appointment'
    });
  }
}; 