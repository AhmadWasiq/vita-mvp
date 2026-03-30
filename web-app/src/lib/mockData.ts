// Mock data for development and testing

// Dashboard statistics
export const mockDashboardStats = {
  stats: [
    { name: 'Appointments Today', stat: '5', change: '+15%', changeType: 'increase' },
    { name: 'New Patient Messages', stat: '12', change: '+8%', changeType: 'increase' },
    { name: 'Pending Reviews', stat: '3', change: '-2%', changeType: 'decrease' },
    { name: 'Total Patients', stat: '143', change: '+12%', changeType: 'increase' },
  ]
};

// Recent patients with activity
export const mockRecentPatients = {
  patients: [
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
  ]
};

// All patients
export const mockAllPatients = {
  patients: [
    ...mockRecentPatients.patients,
    {
      id: '6',
      firstName: 'David',
      lastName: 'Wilson',
      email: 'dwilson@example.com',
      status: 'Inactive',
      lastSymptom: 'Stomach pain and nausea',
      lastActivity: '2023-08-15T10:15:22Z',
      createdAt: '2023-01-20T13:42:18Z',
      role: 'patient',
      gender: 'male',
      dateOfBirth: '1985-04-12T00:00:00Z',
      medicalHistory: 'History of IBS, no surgeries',
      urgencyLevel: 'medium'
    },
    {
      id: '7',
      firstName: 'Olivia',
      lastName: 'Martinez',
      email: 'omartinez@example.com',
      status: 'Inactive',
      lastSymptom: 'Skin rash on arms',
      lastActivity: '2023-09-02T09:33:45Z',
      createdAt: '2023-02-18T15:10:40Z',
      role: 'patient',
      gender: 'female',
      dateOfBirth: '1992-11-28T00:00:00Z',
      medicalHistory: 'Allergic to penicillin, seasonal eczema',
      urgencyLevel: 'low'
    },
    {
      id: '8',
      firstName: 'James',
      lastName: 'Taylor',
      email: 'jtaylor@example.com',
      status: 'Inactive',
      lastSymptom: 'Persistent cough for 3 weeks',
      lastActivity: '2023-07-28T14:22:15Z',
      createdAt: '2023-03-05T11:25:30Z',
      role: 'patient',
      gender: 'male',
      dateOfBirth: '1978-08-03T00:00:00Z',
      medicalHistory: 'Smoker for 15 years, hypertension',
      urgencyLevel: 'high'
    }
  ]
};

// Patient detail
export const mockPatientDetail = (id: string) => {
  const patient = mockAllPatients.patients.find(p => p.id === id);
  return { patient };
};

// Chat summaries for a patient
export const mockChatSummaries = (patientId: string) => {
  return {
    chatSummaries: [
      {
        chatSessionId: '101',
        patientId,
        title: 'Headache and Dizziness',
        lastMessageAt: '2023-10-15T14:22:18Z',
        summaryText: 'Patient reported severe headache lasting 3 days with accompanying dizziness when standing. No history of migraines but mentions recent stress at work. No fever or nausea.',
        keySymptoms: ['Severe headache', 'Dizziness', 'Stress'],
        urgencyLevel: 'medium',
        recommendedAction: 'Schedule follow-up appointment to assess for possible vestibular issues or stress-related symptoms.',
        generatedAt: '2023-10-15T14:30:00Z'
      },
      {
        chatSessionId: '102',
        patientId,
        title: 'Sleep Issues',
        lastMessageAt: '2023-09-28T20:15:42Z',
        summaryText: 'Patient experiencing difficulty falling asleep and staying asleep for the past two weeks. Reports drinking coffee in the afternoon. Bedtime screen usage noted. No other medications that might interfere with sleep.',
        keySymptoms: ['Insomnia', 'Caffeine consumption', 'Screen time before bed'],
        urgencyLevel: 'low',
        recommendedAction: 'Provide sleep hygiene recommendations and follow up in two weeks if no improvement.',
        generatedAt: '2023-09-28T20:25:00Z'
      }
    ]
  };
};

// Appointments for a patient
export const mockAppointments = (patientId: string) => {
  return {
    appointments: [
      {
        id: '201',
        patientId,
        doctorId: 'd1',
        date: '2023-11-15T10:00:00Z',
        title: 'Follow-up Consultation',
        description: 'Review progress since last visit and discuss test results',
        status: 'scheduled',
        createdAt: '2023-10-28T15:30:00Z',
        updatedAt: '2023-10-28T15:30:00Z'
      },
      {
        id: '202',
        patientId,
        doctorId: 'd1',
        date: '2023-10-05T14:30:00Z',
        title: 'Initial Consultation',
        description: 'First visit to discuss ongoing symptoms and medical history',
        status: 'completed',
        createdAt: '2023-09-25T12:15:00Z',
        updatedAt: '2023-10-05T15:45:00Z'
      },
      {
        id: '203',
        patientId,
        doctorId: 'd1',
        date: '2023-12-20T11:15:00Z',
        title: 'Annual Physical',
        description: 'Routine annual physical examination',
        status: 'scheduled',
        createdAt: '2023-10-30T09:20:00Z',
        updatedAt: '2023-10-30T09:20:00Z'
      }
    ]
  };
}; 