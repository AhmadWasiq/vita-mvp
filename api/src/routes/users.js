const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');

// Get all users (for doctors, returns all patients)
router.get('/', authenticate, async (req, res) => {
  try {
    // Mock data - this would be replaced with a database query in production
    const mockPatients = [
      {
        id: '1',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '+1234567890',
        dateOfBirth: '1985-05-15',
        gender: 'male',
        address: '123 Main St, Anytown',
        medicalHistory: ['Hypertension', 'Type 2 Diabetes'],
        createdAt: '2023-01-15T12:00:00Z',
        lastSymptom: 'Headache',
        lastActivity: '2023-03-10T09:30:00Z',
        urgencyLevel: 'medium',
        needsReview: true
      },
      {
        id: '2',
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.smith@example.com',
        phone: '+1987654321',
        dateOfBirth: '1990-08-21',
        gender: 'female',
        address: '456 Oak Ave, Somewhere',
        medicalHistory: ['Asthma'],
        createdAt: '2023-02-20T15:45:00Z',
        lastSymptom: 'Shortness of breath',
        lastActivity: '2023-03-12T14:15:00Z',
        urgencyLevel: 'high',
        needsReview: true
      },
      {
        id: '3',
        firstName: 'Robert',
        lastName: 'Johnson',
        email: 'robert.j@example.com',
        phone: '+1456789012',
        dateOfBirth: '1975-11-03',
        gender: 'male',
        address: '789 Pine St, Elsewhere',
        medicalHistory: ['Arthritis', 'High cholesterol'],
        createdAt: '2023-01-05T10:30:00Z',
        lastSymptom: 'Joint pain',
        lastActivity: '2023-03-08T11:20:00Z',
        urgencyLevel: 'low',
        needsReview: false
      }
    ];

    res.status(200).json({
      success: true,
      message: 'Users retrieved successfully',
      data: {
        patients: mockPatients
      }
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
      error: error.message
    });
  }
});

// Get current user profile
router.get('/me', authenticate, (req, res) => {
  res.status(200).json({
    success: true,
    message: 'User profile retrieved successfully',
    data: { user: req.user || {} }
  });
});

module.exports = router; 