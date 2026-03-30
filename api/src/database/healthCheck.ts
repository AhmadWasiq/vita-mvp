/**
 * Database Health Check
 * 
 * Provides a function to verify database connectivity by executing a simple query.
 */

import db from './db';
import { createLogger } from '../utils/logger';
import { performance, MetricType } from '../utils/performance';

const logger = createLogger('db-health');

// Define interface for the health check result
interface HealthCheckResult {
  status: number;
}

/**
 * Check database connectivity by executing a simple query
 * @returns Promise that resolves to true if database is connected, false otherwise
 */
export async function checkDatabaseConnectivity(): Promise<boolean> {
  const endTimer = performance.startTimer(MetricType.DATABASE, 'health-check');
  
  return new Promise<boolean>((resolve) => {
    try {
      // Execute a simple query to validate connectivity
      db.get('SELECT 1 AS status', (err, row: HealthCheckResult | undefined) => {
        if (err) {
          logger.error('Database health check failed:', err);
          endTimer(false, { error: err.message });
          resolve(false);
          return;
        }
        
        if (row && row.status === 1) {
          logger.debug('Database health check successful');
          endTimer(true);
          resolve(true);
        } else {
          logger.error('Database health check failed: unexpected result');
          endTimer(false, { error: 'Unexpected result' });
          resolve(false);
        }
      });
    } catch (error) {
      logger.error('Database health check error:', error);
      endTimer(false, { error: error instanceof Error ? error.message : String(error) });
      resolve(false);
    }
  });
}

export default {
  checkDatabaseConnectivity
}; 