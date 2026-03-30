/**
 * Error Handling Utility
 * 
 * Provides standardized error handling and response formatting for the API.
 * Centralizes error types, status codes, and response structure.
 */

import { Response } from 'express';
import { createLogger } from './logger';

const logger = createLogger('errors');

/**
 * Standard API error types
 */
export enum ErrorType {
  // Client errors
  BAD_REQUEST = 'BAD_REQUEST',
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  NOT_FOUND = 'NOT_FOUND',
  VALIDATION = 'VALIDATION',
  CONFLICT = 'CONFLICT',
  
  // Server errors
  INTERNAL = 'INTERNAL',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',
  EXTERNAL_API = 'EXTERNAL_API',
  DATABASE = 'DATABASE',
  
  // Business logic errors
  APPOINTMENT_UNAVAILABLE = 'APPOINTMENT_UNAVAILABLE',
  INVALID_CHAT_STATE = 'INVALID_CHAT_STATE',
  USER_NOT_ELIGIBLE = 'USER_NOT_ELIGIBLE'
}

/**
 * Map error types to HTTP status codes
 */
const ERROR_STATUS_CODES: Record<ErrorType, number> = {
  // Client errors
  [ErrorType.BAD_REQUEST]: 400,
  [ErrorType.UNAUTHORIZED]: 401,
  [ErrorType.FORBIDDEN]: 403,
  [ErrorType.NOT_FOUND]: 404,
  [ErrorType.VALIDATION]: 422,
  [ErrorType.CONFLICT]: 409,
  
  // Server errors
  [ErrorType.INTERNAL]: 500,
  [ErrorType.SERVICE_UNAVAILABLE]: 503,
  [ErrorType.EXTERNAL_API]: 502,
  [ErrorType.DATABASE]: 500,
  
  // Business logic errors - map to appropriate HTTP codes
  [ErrorType.APPOINTMENT_UNAVAILABLE]: 409, // Conflict
  [ErrorType.INVALID_CHAT_STATE]: 400,      // Bad request
  [ErrorType.USER_NOT_ELIGIBLE]: 403        // Forbidden
};

/**
 * Application error class with standardized structure
 */
export class AppError extends Error {
  type: ErrorType;
  status: number;
  details?: any;
  
  constructor(message: string, type: ErrorType, details?: any) {
    super(message);
    this.name = 'AppError';
    this.type = type;
    this.status = ERROR_STATUS_CODES[type];
    this.details = details;
    
    // Ensure the stack trace gets captured properly
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Send a standardized error response
 * @param res Express response object
 * @param error Error to send
 */
export function sendErrorResponse(res: Response, error: Error | AppError): void {
  // Default to internal server error if not an AppError
  const status = error instanceof AppError ? error.status : 500;
  const type = error instanceof AppError ? error.type : ErrorType.INTERNAL;
  const message = error.message || 'An unexpected error occurred';
  const details = error instanceof AppError ? error.details : undefined;
  
  // Log the error appropriately
  if (status >= 500) {
    logger.error(`[${type}] ${message}`, error);
  } else {
    logger.warn(`[${type}] ${message}`, details);
  }
  
  // Send the response
  res.status(status).json({
    success: false,
    error: {
      type,
      message,
      ...(details ? { details } : {})
    }
  });
}

/**
 * Create an AppError of the specified type
 */
export function createError(message: string, type: ErrorType, details?: any): AppError {
  return new AppError(message, type, details);
}

/**
 * Helper functions for common errors
 */
export const Errors = {
  badRequest: (message: string, details?: any) => 
    createError(message, ErrorType.BAD_REQUEST, details),
    
  unauthorized: (message: string = 'Authentication required', details?: any) => 
    createError(message, ErrorType.UNAUTHORIZED, details),
    
  forbidden: (message: string = 'Access denied', details?: any) => 
    createError(message, ErrorType.FORBIDDEN, details),
    
  notFound: (resource: string = 'Resource', details?: any) => 
    createError(`${resource} not found`, ErrorType.NOT_FOUND, details),
    
  validation: (message: string, details?: any) => 
    createError(message, ErrorType.VALIDATION, details),
    
  conflict: (message: string, details?: any) => 
    createError(message, ErrorType.CONFLICT, details),
    
  internal: (message: string = 'Internal server error', details?: any) => 
    createError(message, ErrorType.INTERNAL, details),
    
  externalApi: (message: string, details?: any) => 
    createError(message, ErrorType.EXTERNAL_API, details),
    
  appointmentUnavailable: (message: string = 'Appointment slot is no longer available', details?: any) => 
    createError(message, ErrorType.APPOINTMENT_UNAVAILABLE, details),
};

export default {
  AppError,
  ErrorType,
  sendErrorResponse,
  createError,
  Errors
}; 