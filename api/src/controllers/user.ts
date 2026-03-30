import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth';

/**
 * @desc    Get recent patients with activity
 * @route   GET /api/users/patients/recent
 * @access  Private (Doctor only)
 */
export const getRecentPatients = async (req: AuthRequest, res: Response) => {
  try {
    // In a real implementation, these would be fetched from a database
    // For now, return mock data for demonstration purposes
    
    const patients = [
      {
        id: '1',
        firstName: 'Jane',
        lastName: 'Doe',
        email: 'jane.doe@example.com',
        status: 'Waiting',
        symptom: 'Persistent headache with mild fever',
        lastActive: '2 hours ago',
        createdAt: '2023-05-15T08:12:34Z',
        role: 'patient'
      },
      {
        id: '2',
        firstName: 'John',
        lastName: 'Smith',
        email: 'john.smith@example.com',
        status: 'New Message',
        symptom: 'Joint pain in left knee',
        lastActive: '4 hours ago',
        createdAt: '2023-06-22T14:25:10Z',
        role: 'patient'
      },
      {
        id: '3',
        firstName: 'Emily',
        lastName: 'Johnson',
        email: 'emily.j@example.com',
        status: 'Appointment Scheduled',
        symptom: 'Seasonal allergies and sinus congestion',
        lastActive: 'Yesterday',
        createdAt: '2023-03-18T09:45:22Z',
        role: 'patient'
      },
      {
        id: '4',
        firstName: 'Michael',
        lastName: 'Brown',
        email: 'mbrown@example.com',
        status: 'Reviewed',
        symptom: 'Lower back pain',
        lastActive: '2 days ago',
        createdAt: '2023-04-05T11:32:51Z',
        role: 'patient'
      },
      {
        id: '5',
        firstName: 'Sophia',
        lastName: 'Garcia',
        email: 'sgarcia@example.com',
        status: 'Waiting',
        symptom: 'Difficulty sleeping and fatigue',
        lastActive: '3 days ago',
        createdAt: '2023-07-10T16:08:33Z',
        role: 'patient'
      }
    ];
    
    res.status(200).json({
      success: true,
      data: {
        patients
      }
    });
  } catch (error: any) {
    console.error('Error getting recent patients:', error);
    res.status(500).json({
      success: false,
      error: 'Server error getting recent patients'
    });
  }
}; 