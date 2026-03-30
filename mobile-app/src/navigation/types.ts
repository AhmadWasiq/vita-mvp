// Auth stack types
export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

// Main tab types
export type MainTabParamList = {
  AIChat: undefined;
  Appointments: undefined;
  Messages: undefined;
  Profile: undefined;
};

// Root stack types
export type RootStackParamList = {
  Auth: undefined;
  Main: { screen?: keyof MainTabParamList };
  DoctorProfile: { doctorId: string };
  AppointmentDetails: { appointmentId: string };
  SymptomChecker: undefined;
  MedicalHistory: undefined;
  SymptomDetails: { 
    symptomData: any; 
    sessionId: string 
  };
  AppointmentSchedulingScreen: { 
    appointmentData?: any; 
    sessionId: string;
    symptomData?: any;
  };
  EmergencyCall: undefined;
  NetworkTest: undefined;
}; 