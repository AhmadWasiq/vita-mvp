/**
 * Connectivity Checker
 * 
 * Monitors connectivity to critical services and sets application offline mode
 * when connectivity is lost.
 */

import { createLogger } from './logger';
import { performance, MetricType } from './performance';
import { Express } from 'express';
import { checkDatabaseConnectivity } from '../database/healthCheck';

const logger = createLogger('connectivity');

interface ServiceStatus {
  name: string;
  isAvailable: boolean;
  lastChecked: number;
  lastError?: string;
  checkFn: () => Promise<boolean>;
}

/**
 * Manages connectivity checking for the API
 */
export class ConnectivityChecker {
  private app: Express | null = null;
  private checkInterval: NodeJS.Timeout | null = null;
  private services: Map<string, ServiceStatus> = new Map();
  private offlineSinceTimestamp: number | null = null;
  
  /**
   * Initialize the connectivity checker
   */
  initialize(app: Express, checkIntervalMs: number = 10000): void {
    this.app = app;
    
    // Register database check
    this.registerService('database', checkDatabaseConnectivity);
    
    // Register other services as needed
    // Example: this.registerService('redis', checkRedisConnectivity);
    // Example: this.registerService('external-api', checkExternalApiConnectivity);
    
    // Start periodic checks
    this.checkInterval = setInterval(() => this.checkAllServices(), checkIntervalMs);
    
    // Perform initial check
    this.checkAllServices();
  }
  
  /**
   * Register a service to monitor
   */
  registerService(name: string, checkFn: () => Promise<boolean>): void {
    this.services.set(name, {
      name,
      isAvailable: true, // Assume available until first check
      lastChecked: 0,
      checkFn
    });
    
    logger.info(`Registered service for connectivity monitoring: ${name}`);
  }
  
  /**
   * Check all registered services
   */
  async checkAllServices(): Promise<boolean> {
    if (!this.app) {
      logger.warn('Connectivity checker not initialized with app');
      return true;
    }
    
    let allAvailable = true;
    
    for (const [name, service] of this.services.entries()) {
      try {
        const endTimer = performance.startTimer(
          MetricType.EXTERNAL_API, 
          `connectivity:${name}`
        );
        
        const isAvailable = await service.checkFn();
        
        this.services.set(name, {
          ...service,
          isAvailable,
          lastChecked: Date.now(),
          lastError: isAvailable ? undefined : service.lastError
        });
        
        endTimer(isAvailable);
        
        if (!isAvailable) {
          allAvailable = false;
          logger.warn(`Service ${name} is not available`);
        }
      } catch (error) {
        allAvailable = false;
        
        this.services.set(name, {
          ...service,
          isAvailable: false,
          lastChecked: Date.now(),
          lastError: error instanceof Error ? error.message : String(error)
        });
        
        logger.error(`Error checking service ${name}`, error);
      }
    }
    
    // Update application state
    const wasOffline = this.app.get('isOffline') === true;
    const isNowOffline = !allAvailable;
    
    if (wasOffline !== isNowOffline) {
      if (isNowOffline) {
        // Just went offline
        this.offlineSinceTimestamp = Date.now();
        logger.warn('Application entered offline mode');
      } else {
        // Just came back online
        const offlineDurationMs = this.offlineSinceTimestamp 
          ? Date.now() - this.offlineSinceTimestamp 
          : 0;
        
        logger.info(`Application is back online after ${Math.round(offlineDurationMs / 1000)} seconds`);
        this.offlineSinceTimestamp = null;
      }
    }
    
    this.app.set('isOffline', isNowOffline);
    return allAvailable;
  }
  
  /**
   * Get current status of all services
   */
  getStatus(): {
    isOffline: boolean;
    offlineSince: number | null;
    services: Record<string, Omit<ServiceStatus, 'checkFn'>>;
  } {
    const servicesObj: Record<string, Omit<ServiceStatus, 'checkFn'>> = {};
    
    for (const [name, service] of this.services.entries()) {
      const { checkFn, ...serviceWithoutFn } = service;
      servicesObj[name] = serviceWithoutFn;
    }
    
    return {
      isOffline: this.app?.get('isOffline') === true,
      offlineSince: this.offlineSinceTimestamp,
      services: servicesObj
    };
  }
  
  /**
   * Clean up resources
   */
  shutdown(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }
}

// Create and export singleton instance
export const connectivity = new ConnectivityChecker(); 