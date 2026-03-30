import { 
  isValidAppointmentDate, 
  isValidTimeFormat, 
  isWithinBusinessHours,
  validateAppointmentDateTime
} from './appointmentValidation';

describe('Appointment Validation Functions', () => {
  // Mock current date for consistent testing
  const mockToday = new Date('2023-08-15');
  let originalDate: DateConstructor;
  
  beforeAll(() => {
    originalDate = global.Date;
    
    // Alternative approach to mocking Date
    jest.spyOn(global, 'Date').mockImplementation((arg) => {
      if (arg === undefined) {
        return mockToday;
      }
      return new originalDate(arg);
    });
  });
  
  afterAll(() => {
    jest.restoreAllMocks();
  });
  
  describe('isValidAppointmentDate', () => {
    it('should reject improperly formatted dates', () => {
      expect(isValidAppointmentDate('15-08-2023')).toBe(false);
      expect(isValidAppointmentDate('2023/08/15')).toBe(false);
      expect(isValidAppointmentDate('not a date')).toBe(false);
    });
    
    it('should reject past dates', () => {
      expect(isValidAppointmentDate('2023-08-14')).toBe(false);
      expect(isValidAppointmentDate('2023-01-01')).toBe(false);
    });
    
    it('should accept today and future dates', () => {
      expect(isValidAppointmentDate('2023-08-15')).toBe(true);
      expect(isValidAppointmentDate('2023-08-16')).toBe(true);
      expect(isValidAppointmentDate('2024-01-01')).toBe(true);
    });
  });
  
  describe('isValidTimeFormat', () => {
    it('should validate proper HH:MM format', () => {
      expect(isValidTimeFormat('09:30')).toBe(true);
      expect(isValidTimeFormat('14:45')).toBe(true);
      expect(isValidTimeFormat('00:00')).toBe(true);
      expect(isValidTimeFormat('23:59')).toBe(true);
    });
    
    it('should reject invalid time formats', () => {
      expect(isValidTimeFormat('9:30')).toBe(false);
      expect(isValidTimeFormat('14:60')).toBe(false);
      expect(isValidTimeFormat('24:00')).toBe(false);
      expect(isValidTimeFormat('not a time')).toBe(false);
    });
  });
  
  describe('isWithinBusinessHours', () => {
    it('should accept times within business hours', () => {
      expect(isWithinBusinessHours('08:00')).toBe(true);
      expect(isWithinBusinessHours('12:30')).toBe(true);
      expect(isWithinBusinessHours('17:00')).toBe(true);
    });
    
    it('should reject times outside business hours', () => {
      expect(isWithinBusinessHours('07:59')).toBe(false);
      expect(isWithinBusinessHours('17:01')).toBe(false);
      expect(isWithinBusinessHours('00:00')).toBe(false);
      expect(isWithinBusinessHours('23:00')).toBe(false);
    });
    
    it('should reject invalid time formats', () => {
      expect(isWithinBusinessHours('not a time')).toBe(false);
    });
  });
  
  describe('validateAppointmentDateTime', () => {
    it('should validate correct appointment details', () => {
      expect(validateAppointmentDateTime('2023-08-16', '14:30')).toEqual({ isValid: true });
    });
    
    it('should reject invalid dates', () => {
      const result = validateAppointmentDateTime('2023-01-01', '14:30');
      expect(result.isValid).toBe(false);
      expect(result.message).toContain('valid date');
    });
    
    it('should reject invalid time formats', () => {
      const result = validateAppointmentDateTime('2023-08-16', '1430');
      expect(result.isValid).toBe(false);
      expect(result.message).toContain('valid time');
    });
    
    it('should reject non-urgent appointments outside business hours', () => {
      const result = validateAppointmentDateTime('2023-08-16', '19:30', false);
      expect(result.isValid).toBe(false);
      expect(result.message).toContain('business hours');
    });
    
    it('should accept urgent appointments outside business hours', () => {
      expect(validateAppointmentDateTime('2023-08-16', '19:30', true)).toEqual({ isValid: true });
    });
  });
}); 