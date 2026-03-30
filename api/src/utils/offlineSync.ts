/**
 * Offline Sync Utility
 * 
 * Provides mechanisms for:
 * - Storing operations when offline
 * - Synchronizing data when connection is restored
 * - Providing fallback mechanisms for critical operations
 */

import { createLogger } from './logger';
import { createFileStorage, Storage } from './storage';
import { performance, MetricType } from './performance';

const logger = createLogger('offlineSync');

// Interface for operation data
export interface SyncOperation {
  id: string;
  timestamp: number;
  endpoint: string;
  method: string;
  payload: any;
  userId?: string;
  priority: number;
  retryCount: number;
  maxRetries: number;
  lastAttempt?: number;
}

// Storage for pending operations
const pendingOperationsStorage: Storage<SyncOperation> = createFileStorage<SyncOperation>('pendingOperations');

/**
 * Queue manager for offline operations
 */
export class OfflineSyncManager {
  private isProcessing: boolean = false;
  private syncInterval: NodeJS.Timeout | null = null;
  
  constructor(syncIntervalMs: number = 30000) {
    // Start processing queue periodically
    this.syncInterval = setInterval(() => this.processPendingOperations(), syncIntervalMs);
  }
  
  /**
   * Queue an operation to be performed when online
   */
  async queueOperation(
    endpoint: string, 
    method: string, 
    payload: any, 
    options: {
      userId?: string,
      priority?: number,
      maxRetries?: number
    } = {}
  ): Promise<string> {
    const id = `op_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const operation: SyncOperation = {
      id,
      timestamp: Date.now(),
      endpoint,
      method,
      payload,
      userId: options.userId,
      priority: options.priority || 1, // 1 = normal, 2 = high, 3 = critical
      retryCount: 0,
      maxRetries: options.maxRetries || 5
    };
    
    await pendingOperationsStorage.save(id, operation);
    logger.info(`Operation queued for offline sync: ${method} ${endpoint}`);
    
    // Try to process immediately
    this.processPendingOperations();
    
    return id;
  }
  
  /**
   * Check if there are pending operations
   */
  async hasPendingOperations(userId?: string): Promise<boolean> {
    const operationIds = await pendingOperationsStorage.list();
    
    if (userId) {
      // Filter by user ID if provided
      const operations = await Promise.all(
        operationIds.map(id => pendingOperationsStorage.get(id))
      );
      
      return operations.some(op => op?.userId === userId && op !== null);
    }
    
    return operationIds.length > 0;
  }
  
  /**
   * Process all pending operations
   */
  async processPendingOperations(): Promise<void> {
    // Prevent concurrent processing
    if (this.isProcessing) return;
    
    try {
      this.isProcessing = true;
      const operationIds = await pendingOperationsStorage.list();
      
      if (operationIds.length === 0) {
        return;
      }
      
      logger.info(`Processing ${operationIds.length} pending operations`);
      
      // Get all operations
      const operations = await Promise.all(
        operationIds.map(id => pendingOperationsStorage.get(id))
      );
      
      // Filter out nulls and sort by priority (highest first) then timestamp (oldest first)
      const validOperations = operations
        .filter((op): op is SyncOperation => op !== null)
        .sort((a, b) => 
          b.priority - a.priority || a.timestamp - b.timestamp
        );
      
      // Process each operation
      for (const operation of validOperations) {
        try {
          const endTimer = performance.startTimer(
            MetricType.EXTERNAL_API, 
            `SYNC ${operation.method} ${operation.endpoint}`
          );
          
          // Ensure URL is properly formatted
          const url = new URL(operation.endpoint, 'http://localhost:3000');
          
          // Make the API call
          const response = await fetch(url.toString(), {
            method: operation.method,
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(operation.payload)
          });
          
          if (response.ok) {
            // Operation succeeded, remove from queue
            await pendingOperationsStorage.delete(operation.id);
            endTimer(true);
            logger.info(`Successfully processed offline operation: ${operation.method} ${operation.endpoint}`);
          } else {
            // Operation failed, increment retry count
            operation.retryCount += 1;
            operation.lastAttempt = Date.now();
            
            if (operation.retryCount >= operation.maxRetries) {
              logger.error(`Max retries reached for operation ${operation.id}, removing from queue`);
              await pendingOperationsStorage.delete(operation.id);
            } else {
              await pendingOperationsStorage.save(operation.id, operation);
            }
            
            endTimer(false, { statusCode: response.status });
            logger.warn(`Failed to process offline operation: ${operation.method} ${operation.endpoint} (${response.status})`);
          }
        } catch (error) {
          // Network error or other exception
          operation.retryCount += 1;
          operation.lastAttempt = Date.now();
          
          if (operation.retryCount >= operation.maxRetries) {
            logger.error(`Max retries reached for operation ${operation.id}, removing from queue`);
            await pendingOperationsStorage.delete(operation.id);
          } else {
            await pendingOperationsStorage.save(operation.id, operation);
          }
          
          logger.error(`Error processing offline operation: ${operation.method} ${operation.endpoint}`, error);
        }
      }
    } catch (error) {
      logger.error('Error in processPendingOperations', error);
    } finally {
      this.isProcessing = false;
    }
  }
  
  /**
   * Get a summary of pending operations
   */
  async getPendingOperationsSummary(): Promise<{
    total: number;
    byEndpoint: Record<string, number>;
    byUser: Record<string, number>;
  }> {
    const operationIds = await pendingOperationsStorage.list();
    const operations = await Promise.all(
      operationIds.map(id => pendingOperationsStorage.get(id))
    );
    
    const validOperations = operations.filter((op): op is SyncOperation => op !== null);
    
    const byEndpoint: Record<string, number> = {};
    const byUser: Record<string, number> = {};
    
    for (const op of validOperations) {
      const key = `${op.method} ${op.endpoint}`;
      byEndpoint[key] = (byEndpoint[key] || 0) + 1;
      
      if (op.userId) {
        byUser[op.userId] = (byUser[op.userId] || 0) + 1;
      }
    }
    
    return {
      total: validOperations.length,
      byEndpoint,
      byUser
    };
  }
  
  /**
   * Clean up resources
   */
  shutdown(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }
}

// Create and export singleton instance
export const offlineSync = new OfflineSyncManager();

// Add middleware for API routes to detect offline operations
export function offlineSyncMiddleware(req: any, res: any, next: any) {
  // Check if we're offline (can't reach the database or external services)
  const isOffline = req.app.get('isOffline') === true;
  
  if (isOffline && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    // Create full URL
    const protocol = req.protocol;
    const host = req.get('host');
    const fullUrl = `${protocol}://${host}${req.originalUrl}`;
    
    // Queue the operation for later instead of trying to process it now
    offlineSync.queueOperation(
      fullUrl, // Use full URL instead of just the path
      req.method,
      req.body,
      {
        userId: req.auth?.userId,
        priority: req.originalUrl.includes('/critical') ? 3 : 1
      }
    ).then(operationId => {
      // Respond with a 202 Accepted status
      res.status(202).json({
        success: true,
        message: 'Operation queued for processing when connection is restored',
        operationId
      });
    }).catch(error => {
      logger.error('Failed to queue offline operation', error);
      // Provide a more descriptive error response
      res.status(500).json({
        success: false,
        message: 'Failed to queue operation for offline processing',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    });
  } else {
    // Process normally
    next();
  }
} 