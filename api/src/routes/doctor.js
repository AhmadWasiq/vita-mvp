const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');

// Get dashboard stats for doctors
router.get('/dashboard-stats', authenticate, async (req, res) => {
  try {
    // Return properly structured mock data for dashboard stats
    return res.json({
      success: true,
      data: {
        stats: [
          {
            name: 'Total Patients',
            value: 24,
            change: '+12%',
            changeType: 'increase'
          },
          {
            name: 'Today\'s Appointments',
            value: 8,
            change: '+3%',
            changeType: 'increase'
          },
          {
            name: 'Pending Messages',
            value: 5,
            change: '-2%',
            changeType: 'decrease'
          },
          {
            name: 'Patients Needing Review',
            value: 3,
            change: '0%',
            changeType: 'neutral'
          }
        ]
      }
    });
  } catch (error) {
    console.error('Error fetching doctor dashboard stats:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard stats',
      error: error.message
    });
  }
});

// Update doctor availability
router.post('/availability', authenticate, async (req, res) => {
  try {
    // Mock implementation for updating availability
    return res.json({
      success: true,
      message: 'Availability updated successfully'
    });
  } catch (error) {
    console.error('Error updating availability:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update availability',
      error: error.message
    });
  }
});

// Get doctor availability
router.get('/availability', authenticate, async (req, res) => {
  try {
    // Mock data for doctor availability
    return res.json({
      success: true,
      data: {
        availability: [
          { day: 'Monday', slots: ['9:00 AM - 1:00 PM', '2:00 PM - 6:00 PM'] },
          { day: 'Tuesday', slots: ['9:00 AM - 1:00 PM', '2:00 PM - 6:00 PM'] },
          { day: 'Wednesday', slots: ['9:00 AM - 1:00 PM'] },
          { day: 'Thursday', slots: ['9:00 AM - 1:00 PM', '2:00 PM - 6:00 PM'] },
          { day: 'Friday', slots: ['9:00 AM - 1:00 PM', '2:00 PM - 4:00 PM'] }
        ]
      }
    });
  } catch (error) {
    console.error('Error fetching availability:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch availability',
      error: error.message
    });
  }
});

module.exports = router; 