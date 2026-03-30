import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth';

/**
 * @desc    Get dashboard statistics for the doctor
 * @route   GET /api/doctor/dashboard-stats
 * @access  Private (Doctor only)
 */
export const getDashboardStats = async (req: AuthRequest, res: Response) => {
  try {
    // In a real implementation, these would be fetched from a database
    // For now, return mock data for demonstration purposes
    
    const stats = [
      { name: 'Appointments Today', stat: '5', change: '+15%', changeType: 'increase' },
      { name: 'New Patient Messages', stat: '12', change: '+8%', changeType: 'increase' },
      { name: 'Pending Reviews', stat: '3', change: '-2%', changeType: 'decrease' },
      { name: 'Total Patients', stat: '143', change: '+12%', changeType: 'increase' },
    ];
    
    res.status(200).json({
      success: true,
      data: {
        stats
      }
    });
  } catch (error: any) {
    console.error('Error getting doctor dashboard stats:', error);
    res.status(500).json({
      success: false,
      error: 'Server error getting dashboard statistics'
    });
  }
}; 