/**
 * Validation Utility
 * 
 * Provides standardized data validation for API inputs.
 * Helps ensure data integrity and consistent error responses.
 */

import { Request, Response, NextFunction } from 'express';
import { Errors } from './errors';
import { createLogger } from './logger';

const logger = createLogger('validation');

/**
 * Validation rule types
 */
type ValidationRule = {
  test: (value: any) => boolean;
  message: string;
};

/**
 * Validation schema for an object
 */
type ValidationSchema = {
  [key: string]: ValidationRule[];
};

/**
 * Validation result
 */
type ValidationResult = {
  isValid: boolean;
  errors: {
    [key: string]: string;
  };
};

/**
 * Validate an object against a schema
 * @param data Object to validate
 * @param schema Validation schema
 * @returns Validation result
 */
export function validate(data: any, schema: ValidationSchema): ValidationResult {
  const errors: { [key: string]: string } = {};
  
  // Check each field in the schema
  for (const [field, rules] of Object.entries(schema)) {
    // Get the value, handling nested properties with dot notation
    const value = field.split('.').reduce((obj, key) => 
      obj && obj[key] !== undefined ? obj[key] : undefined, data);
    
    // Apply each validation rule
    for (const rule of rules) {
      if (!rule.test(value)) {
        errors[field] = rule.message;
        break; // Stop on first error for this field
      }
    }
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Express middleware to validate request data
 * @param schema Validation schema
 * @param dataSource Where to find data ('body', 'query', 'params')
 */
export function validateRequest(schema: ValidationSchema, dataSource: 'body' | 'query' | 'params' = 'body') {
  return (req: Request, res: Response, next: NextFunction) => {
    const data = req[dataSource];
    const result = validate(data, schema);
    
    if (!result.isValid) {
      logger.warn(`Validation failed for ${req.method} ${req.path}`, { errors: result.errors });
      return next(Errors.validation('Validation failed', result.errors));
    }
    
    next();
  };
}

/**
 * Common validation rules
 */
export const Rules = {
  required: (message = 'Field is required'): ValidationRule => ({
    test: (value) => value !== undefined && value !== null && value !== '',
    message
  }),
  
  string: (message = 'Must be a string'): ValidationRule => ({
    test: (value) => value === undefined || value === null || typeof value === 'string',
    message
  }),
  
  number: (message = 'Must be a number'): ValidationRule => ({
    test: (value) => value === undefined || value === null || (typeof value === 'number' && !isNaN(value)),
    message
  }),
  
  boolean: (message = 'Must be a boolean'): ValidationRule => ({
    test: (value) => value === undefined || value === null || typeof value === 'boolean',
    message
  }),
  
  email: (message = 'Must be a valid email address'): ValidationRule => ({
    test: (value) => {
      if (value === undefined || value === null) return true;
      if (typeof value !== 'string') return false;
      
      // Basic email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emailRegex.test(value);
    },
    message
  }),
  
  minLength: (min: number, message?: string): ValidationRule => ({
    test: (value) => {
      if (value === undefined || value === null) return true;
      if (typeof value !== 'string') return false;
      return value.length >= min;
    },
    message: message || `Must be at least ${min} characters`
  }),
  
  maxLength: (max: number, message?: string): ValidationRule => ({
    test: (value) => {
      if (value === undefined || value === null) return true;
      if (typeof value !== 'string') return false;
      return value.length <= max;
    },
    message: message || `Must be no more than ${max} characters`
  }),
  
  min: (min: number, message?: string): ValidationRule => ({
    test: (value) => {
      if (value === undefined || value === null) return true;
      if (typeof value !== 'number') return false;
      return value >= min;
    },
    message: message || `Must be at least ${min}`
  }),
  
  max: (max: number, message?: string): ValidationRule => ({
    test: (value) => {
      if (value === undefined || value === null) return true;
      if (typeof value !== 'number') return false;
      return value <= max;
    },
    message: message || `Must be no more than ${max}`
  }),
  
  match: (regex: RegExp, message = 'Format is invalid'): ValidationRule => ({
    test: (value) => {
      if (value === undefined || value === null) return true;
      if (typeof value !== 'string') return false;
      return regex.test(value);
    },
    message
  }),
  
  oneOf: (options: any[], message?: string): ValidationRule => ({
    test: (value) => {
      if (value === undefined || value === null) return true;
      return options.includes(value);
    },
    message: message || `Must be one of: ${options.join(', ')}`
  }),
  
  custom: (testFn: (value: any) => boolean, message: string): ValidationRule => ({
    test: testFn,
    message
  })
};

/**
 * Validation schemas for common API objects
 */
export const Schemas = {
  login: {
    'email': [Rules.required(), Rules.email()],
    'password': [Rules.required(), Rules.string()]
  },
  
  register: {
    'email': [Rules.required(), Rules.email()],
    'password': [Rules.required(), Rules.string(), Rules.minLength(8)],
    'name': [Rules.required(), Rules.string(), Rules.minLength(2)]
  },
  
  createChat: {
    'title': [Rules.string(), Rules.maxLength(100)]
  },
  
  sendMessage: {
    'message': [Rules.required(), Rules.string()],
    'sender': [Rules.required(), Rules.oneOf(['user', 'system'])]
  },
  
  analyzeSymptoms: {
    'symptoms': [Rules.required(), Rules.string(), Rules.minLength(10)]
  },
  
  createAppointment: {
    'title': [Rules.required(), Rules.string()],
    'scheduledDate': [Rules.required(), Rules.string()],
    'specialistType': [Rules.required(), Rules.string()],
    'symptoms': [Rules.string()]
  }
};

export default {
  validate,
  validateRequest,
  Rules,
  Schemas
}; 