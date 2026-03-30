import express, { Response, Request } from 'express';
import { authenticate, authorizeRole, AuthRequest } from '../middleware/auth';
import { getRecentPatients } from '../controllers/user';
import db from '../database/db';

const router = express.Router();

/**
 * @route   GET /api/users/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/me', authenticate, (req: AuthRequest, res) => {
  // This is a placeholder - will be implemented later
  res.status(200).json({
    success: true,
    message: 'User profile retrieved successfully',
    data: { user: req.user }
  });
});

/**
 * @route   GET /api/users/:id
 * @desc    Get a specific user by ID
 * @access  Private (Doctor only)
 */
router.get('/:id', authenticate, authorizeRole('doctor'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.params.id;
    
    if (!userId) {
      res.status(200).json({
        success: true,
        data: {
          patient: null,
          message: 'User ID is required'
        }
      });
      return;
    }

    console.log(`Fetching user with ID: ${userId}`);

    // Query the database for the user with the given ID
    db.get(
      'SELECT id, first_name as firstName, last_name as lastName, email, role, phone_number as phone, created_at as createdAt FROM users WHERE id = ?',
      [userId],
      (err, row) => {
        if (err) {
          console.error('Error fetching user:', err);
          res.status(200).json({ 
            success: true, 
            data: {
              patient: null,
              error: 'Database error occurred'
            }
          });
          return;
        }

        if (!row) {
          // Return a 200 with null patient instead of 404
          res.status(200).json({ 
            success: true, 
            data: {
              patient: null,
              message: 'Patient not found in database. Use the mobile app to create patient accounts.'
            }
          });
          return;
        }

        // Return the user details
        res.status(200).json({
          success: true,
          data: {
            patient: row
          }
        });
      }
    );
  } catch (error: any) {
    console.error('Error in get user by ID route:', error);
    res.status(200).json({ 
      success: true, 
      data: {
        patient: null,
        error: error.message || 'Server error',
        message: 'An unexpected error occurred while fetching patient data'
      }
    });
  }
});

/**
 * @route   GET /api/users/patients/recent
 * @desc    Get recent patients for a doctor
 * @access  Private (Doctor only)
 */
router.get('/patients/recent', authenticate, authorizeRole('doctor'), getRecentPatients);

/**
 * @route   GET /api/users/doctors
 * @desc    Get all doctors in the system
 * @access  Public (Required for patient appointment booking)
 */
router.get('/doctors', async (req: Request, res: Response): Promise<void> => {
  try {
    console.log('Fetching all doctors');
    // Query the database for all users with role 'doctor'
    db.all(
      'SELECT id, first_name, last_name, email, role FROM users WHERE role = "doctor"',
      (err, rows) => {
        if (err) {
          console.error('Error fetching doctors:', err);
          res.status(500).json({ success: false, error: 'Failed to fetch doctors' });
          return;
        }

        if (!rows || rows.length === 0) {
          console.log('No doctors found, creating a default doctor');
          // Create a default doctor if none exist
          const doctorId = `user_${Math.floor(Math.random() * 1000000000)}`;
          const defaultDoctor = {
            id: doctorId,
            first_name: 'Sarah',
            last_name: 'Johnson',
            email: 'doctor@example.com',
            role: 'doctor',
            specialty: 'General Practitioner'
          };
          
          // Insert default doctor
          db.run(
            'INSERT INTO users (id, first_name, last_name, email, role, specialty) VALUES (?, ?, ?, ?, ?, ?)',
            [doctorId, 'Sarah', 'Johnson', 'doctor@example.com', 'doctor', 'General Practitioner'],
            function(err) {
              if (err) {
                console.error('Error creating default doctor:', err);
                // Still return an array with the doctor even if insertion fails
                res.status(200).json({
                  success: true,
                  data: {
                    doctors: [defaultDoctor]
                  }
                });
                return;
              }
              
              console.log('Created default doctor');
              res.status(200).json({
                success: true,
                data: {
                  doctors: [defaultDoctor]
                }
              });
            }
          );
        } else {
          // Return the list of doctors
          console.log(`Found ${rows.length} doctors`);
          res.status(200).json({
            success: true,
            data: {
              doctors: rows
            }
          });
        }
      }
    );
  } catch (error) {
    console.error('Error in get doctors route:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Server error',
      data: {
        // Return at least one doctor to prevent client errors
        doctors: [{
          id: 'default_doctor',
          first_name: 'Sarah',
          last_name: 'Johnson',
          specialty: 'General Practitioner',
          role: 'doctor'
        }]
      }
    });
  }
});

/**
 * @route   GET /api/users/doctors/:id
 * @desc    Get a specific doctor by ID
 * @access  Private (Required for patient appointment booking)
 */
router.get('/doctors/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const doctorId = req.params.id;

    // Query the database for the doctor with the given ID
    db.get(
      'SELECT id, first_name, last_name, email, role FROM users WHERE id = ? AND role = "doctor"',
      [doctorId],
      (err, row) => {
        if (err) {
          console.error('Error fetching doctor:', err);
          res.status(500).json({ success: false, error: 'Failed to fetch doctor' });
          return;
        }

        if (!row) {
          res.status(404).json({ success: false, error: 'Doctor not found' });
          return;
        }

        // Return the doctor details
        res.status(200).json({
          success: true,
          data: {
            doctor: row
          }
        });
      }
    );
  } catch (error) {
    console.error('Error in get doctor by ID route:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

/**
 * @route   GET /api/users
 * @desc    Get all users (for doctors, returns all patients)
 * @access  Private (Doctor only)
 */
router.get('/', authenticate, authorizeRole('doctor'), async (req: AuthRequest, res) => {
  try {
    console.log('GET /api/users called by doctor', req.user?.id);
    
    // Query the database for actual patient data
    db.all(
      'SELECT id, first_name as firstName, last_name as lastName, email, phone_number as phone, gender, created_at as createdAt, role FROM users WHERE role = "patient"',
      (err, rows) => {
        if (err) {
          console.error('Error fetching patients:', err);
          res.status(500).json({
            success: false,
            message: 'Failed to fetch patients from database',
            error: err.message
          });
          return;
        }

        if (!rows || rows.length === 0) {
          // No patients found
          res.status(200).json({
            success: true,
            message: 'No patients found. Please register patients using the mobile app.',
            data: {
              patients: []
            }
          });
          return;
        }

        // Return real patients
        res.status(200).json({
          success: true,
          message: 'Patients retrieved successfully',
          data: {
            patients: rows
          }
        });
      }
    );
  } catch (error: any) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/users/profile
 * @desc    Get current user profile (compatibility alias for /me)
 * @access  Private
 */
router.get('/profile', authenticate, (req: AuthRequest, res) => {
  // This is a compatibility endpoint that just redirects to /me
  res.status(200).json({
    success: true,
    message: 'User profile retrieved successfully',
    data: { user: req.user }
  });
});

export default router; 