/**
 * Centralized validation utility for the mobile app
 * Consolidates all validation functions from different parts of the application
 */

// Email validation
export function validateEmail(email: string): boolean {
  const re = /\S+@\S+\.\S+/;
  return re.test(email);
}

// Password validation
export function validatePassword(password: string): { isValid: boolean; message?: string } {
  if (!password) {
    return { isValid: false, message: 'Password is required' };
  }
  if (password.length < 8) {
    return { isValid: false, message: 'Password must be at least 8 characters' };
  }
  return { isValid: true };
}

// Form validation helpers
export function validateRequired(value: string, fieldName: string): { isValid: boolean; message?: string } {
  if (!value || value.trim() === '') {
    return { isValid: false, message: `${fieldName} is required` };
  }
  return { isValid: true };
}

// Re-export appointment validation functions for completeness
export {
  isValidAppointmentDate,
  isValidTimeFormat,
  isWithinBusinessHours,
  validateAppointmentDateTime
} from '../appointmentValidation';

// Name validation
export function validateName(name: string): { isValid: boolean; message?: string } {
  if (!name || name.trim() === '') {
    return { isValid: false, message: 'Name is required' };
  }
  return { isValid: true };
}

// Validate a complete registration form
export function validateRegistrationForm(
  name: string,
  email: string,
  password: string,
  confirmPassword: string
): { isValid: boolean; errors: {[key: string]: string} } {
  const errors: {[key: string]: string} = {};
  
  // Validate name
  const nameValidation = validateName(name);
  if (!nameValidation.isValid && nameValidation.message) {
    errors.name = nameValidation.message;
  }
  
  // Validate email
  if (!validateEmail(email)) {
    errors.email = 'Please enter a valid email';
  }
  
  // Validate password
  const passwordValidation = validatePassword(password);
  if (!passwordValidation.isValid && passwordValidation.message) {
    errors.password = passwordValidation.message;
  }
  
  // Validate password confirmation
  if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

// Validate login form
export function validateLoginForm(
  email: string,
  password: string
): { isValid: boolean; message?: string } {
  if (!email || !password) {
    return { isValid: false, message: 'Email and password are required' };
  }
  
  if (!validateEmail(email)) {
    return { isValid: false, message: 'Please enter a valid email' };
  }
  
  return { isValid: true };
} 