import express from 'express';
import { authenticate } from '../middleware/auth';
import * as appointmentController from '../controllers/appointment';
import { Request, Response } from 'express';
import db from '../config/database';

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Appointments
 *   description: Appointment scheduling and management
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Appointment:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           description: Unique appointment identifier
 *         title:
 *           type: string
 *           description: Appointment title or purpose
 *         userId:
 *           type: string
 *           description: ID of the patient
 *         doctorId:
 *           type: string
 *           description: ID of the doctor
 *         scheduledDate:
 *           type: string
 *           format: date-time
 *           description: Date and time of the appointment
 *         specialistType:
 *           type: string
 *           description: Type of specialist (e.g., General Practitioner, Dermatologist)
 *         status:
 *           type: string
 *           enum: [scheduled, completed, cancelled, rescheduled]
 *           description: Current status of the appointment
 *         symptoms:
 *           type: string
 *           description: Brief description of symptoms
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: When the appointment was created
 *         source:
 *           type: string
 *           enum: [ai_chat, manual, doctor]
 *           description: How the appointment was created
 *       example:
 *         id: appt_123456
 *         title: Follow-up Consultation
 *         userId: user_123456
 *         doctorId: doctor_789012
 *         scheduledDate: 2023-06-20T14:30:00Z
 *         specialistType: General Practitioner
 *         status: scheduled
 *         symptoms: Persistent headache and dizziness
 *         createdAt: 2023-06-15T10:30:00Z
 *         source: ai_chat
 *     
 *     AppointmentSlot:
 *       type: object
 *       properties:
 *         date:
 *           type: string
 *           format: date
 *           description: Date of the slot (YYYY-MM-DD)
 *         day:
 *           type: integer
 *           description: Day of month
 *         month:
 *           type: string
 *           description: Month abbreviation (e.g., Jan, Feb)
 *         weekday:
 *           type: string
 *           description: Weekday abbreviation (e.g., Mon, Tue)
 *         slots:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               id:
 *                 type: string
 *                 description: Unique slot identifier
 *               startTime:
 *                 type: string
 *                 format: time
 *                 description: Start time (HH:MM:SS)
 *               endTime:
 *                 type: string
 *                 format: time
 *                 description: End time (HH:MM:SS)
 *               available:
 *                 type: boolean
 *                 description: Whether the slot is available
 *       example:
 *         date: 2023-06-20
 *         day: 20
 *         month: Jun
 *         weekday: Tue
 *         slots:
 *           - id: slot-2023-06-20-9
 *             startTime: 09:00:00
 *             endTime: 10:00:00
 *             available: true
 */

/**
 * @swagger
 * /appointments:
 *   get:
 *     summary: Get user appointments
 *     description: Retrieve all appointments for the authenticated user
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of appointments
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Appointment'
 *       401:
 *         description: Not authenticated
 *       500:
 *         description: Server error
 */
router.get('/', authenticate, appointmentController.getUserAppointments);

/**
 * @swagger
 * /appointments:
 *   post:
 *     summary: Create appointment
 *     description: Schedule a new appointment
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - scheduledDate
 *               - specialistType
 *             properties:
 *               title:
 *                 type: string
 *                 description: Purpose of the appointment
 *               scheduledDate:
 *                 type: string
 *                 format: date-time
 *                 description: When the appointment is scheduled
 *               specialistType:
 *                 type: string
 *                 description: Type of healthcare provider
 *               symptoms:
 *                 type: string
 *                 description: Description of symptoms
 *               source:
 *                 type: string
 *                 enum: [ai_chat, manual]
 *                 default: manual
 *                 description: How the appointment was created
 *     responses:
 *       201:
 *         description: Appointment created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Appointment'
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Not authenticated
 *       500:
 *         description: Server error
 */
router.post('/', authenticate, appointmentController.createAppointment);

/**
 * @swagger
 * /appointments/available-slots:
 *   get:
 *     summary: Get available slots
 *     description: Retrieve available appointment time slots based on severity
 *     tags: [Appointments]
 *     parameters:
 *       - in: query
 *         name: severity
 *         schema:
 *           type: string
 *           enum: [minor, moderate, severe, emergency]
 *         description: Symptom severity to filter appropriate slots
 *       - in: query
 *         name: specialistType
 *         schema:
 *           type: string
 *         description: Type of specialist to filter slots
 *     responses:
 *       200:
 *         description: Available appointment slots
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     availableSlots:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/AppointmentSlot'
 *                     recommendedTimeframe:
 *                       type: string
 *                       enum: [immediate, within_24h, within_3_days, within_week, within_2_weeks]
 *       401:
 *         description: Not authenticated
 *       500:
 *         description: Server error
 */
router.get('/available-slots', appointmentController.getAvailableSlots);

/**
 * @swagger
 * /appointments/{id}:
 *   get:
 *     summary: Get appointment details
 *     description: Retrieve details of a specific appointment
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Appointment ID
 *     responses:
 *       200:
 *         description: Appointment details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Appointment'
 *       401:
 *         description: Not authenticated
 *       404:
 *         description: Appointment not found
 *       500:
 *         description: Server error
 */
router.get('/:id', authenticate, appointmentController.getAppointmentById);

/**
 * @swagger
 * /appointments/{id}:
 *   patch:
 *     summary: Update appointment status
 *     description: Update an appointment's status (e.g., to cancel it)
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the appointment to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [scheduled, completed, cancelled]
 *                 description: New status of the appointment
 *     responses:
 *       200:
 *         description: Appointment updated successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Not authenticated
 *       403:
 *         description: Not authorized to update this appointment
 *       404:
 *         description: Appointment not found
 *       500:
 *         description: Server error
 */
router.patch('/:id', authenticate, appointmentController.updateAppointment);

/**
 * @route   GET /api/appointments/patient/:patientId
 * @desc    Get all appointments for a specific patient
 * @access  Private (Required for doctor dashboard)
 */
router.get('/patient/:patientId', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { patientId } = req.params;
    
    if (!patientId) {
      res.status(400).json({ 
        success: false, 
        error: 'Patient ID is required' 
      });
      return;
    }
    
    // Special handling for test-user-mobile
    if (patientId === 'test-user-mobile') {
      console.log('Getting appointments for test-user-mobile');
      
      // First check if there are symptom records for this user to get the dates
      db.all(
        `SELECT timestamp FROM patient_symptoms WHERE patient_id = ? ORDER BY timestamp DESC LIMIT 1`,
        ['test-user-mobile'],
        (symptomErr, symptomRows) => {
          if (symptomErr) {
            console.error('Error fetching symptom data for test-user-mobile:', symptomErr);
          }
          
          // Generate an upcoming appointment based on symptoms
          const latestSymptomDate = symptomRows && symptomRows.length > 0 
            ? new Date(symptomRows[0].timestamp) 
            : new Date();
          
          // Set appointment one week from symptoms
          const appointmentDate = new Date(latestSymptomDate);
          appointmentDate.setDate(appointmentDate.getDate() + 7);
          
          // Create a test appointment
          const appointments = [
            {
              id: `appointment-${Date.now()}`,
              title: 'Follow-up Consultation',
              description: 'Review of recent symptoms and treatment plan adjustment',
              date: appointmentDate.toISOString(),
              status: 'scheduled',
              symptoms: 'Fever and related symptoms',
              doctorId: 'test-doctor-id',
              patientId: 'test-user-mobile',
              specialistType: 'General Practitioner',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            }
          ];
          
          res.status(200).json({
            success: true,
            data: {
              appointments
            }
          });
        }
      );
      return;
    }
    
    // Query the database for appointments for this patient
    db.all(
      'SELECT * FROM appointments WHERE user_id = ? ORDER BY date DESC',
      [patientId],
      (err, rows: any[]) => {
        if (err) {
          console.error(`Error fetching appointments for patient ${patientId}:`, err);
          res.status(500).json({ 
            success: false, 
            error: 'Error fetching appointments' 
          });
          return;
        }
        
        // If no appointments found, return empty array
        if (!rows || rows.length === 0) {
          res.status(200).json({
            success: true,
            data: {
              appointments: []
            }
          });
          return;
        }
        
        // Map database rows to appointment objects
        const appointments = rows.map(row => ({
          id: row.id,
          title: row.title,
          description: row.description,
          date: row.date,
          status: row.status,
          symptoms: row.symptoms,
          doctorId: row.doctor_id,
          patientId: row.user_id,
          specialistType: row.specialist_type,
          createdAt: row.created_at,
          updatedAt: row.updated_at
        }));
        
        res.status(200).json({
          success: true,
          data: {
            appointments
          }
        });
      }
    );
  } catch (error) {
    console.error('Error in getAppointmentsByPatientId:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Server error' 
    });
  }
});

export default router; 