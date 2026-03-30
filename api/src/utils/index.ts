/**
 * Utils Index
 * 
 * This file exports all utility modules for easy importing.
 */

// Export all utilities
export * from './logger';
export * from './storage';
export * from './errors';
export * from './validation';
export * from './swagger';
export * from './medicalTerminology';
export * from './performance';
export * from './offlineSync';
export * from './connectivity';
export * from './symptomRelations';
export * from './specialtyMapping';
export * from './medicalStructures';

// Export a default object with all utilities for backward compatibility
import { logger, createLogger } from './logger';
import * as storage from './storage';
import * as errors from './errors';
import * as validation from './validation';
import * as swagger from './swagger';
import * as medicalTerminology from './medicalTerminology';
import { performance } from './performance';
import { offlineSync } from './offlineSync';
import { connectivity } from './connectivity';
import * as symptomRelations from './symptomRelations';
import * as specialtyMapping from './specialtyMapping';
import * as medicalStructures from './medicalStructures';

export default {
  logger,
  createLogger,
  storage,
  errors,
  validation,
  swagger,
  medicalTerminology,
  performance,
  offlineSync,
  connectivity,
  symptomRelations,
  specialtyMapping,
  medicalStructures
}; 