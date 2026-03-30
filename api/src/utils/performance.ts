/**
 * Performance Monitoring Utility
 * 
 * Provides tools for tracking API performance metrics including:
 * - Response times
 * - AI service call durations
 * - Error rates
 * - Endpoint usage statistics
 */

import { createLogger } from './logger';

const logger = createLogger('performance');

// Define metric types
export enum MetricType {
  API_RESPONSE = 'api_response',
  AI_SERVICE = 'ai_service',
  DATABASE = 'database',
  EXTERNAL_API = 'external_api',
}

// Interface for performance metrics
export interface PerformanceMetric {
  type: MetricType;
  name: string;
  duration: number;
  timestamp: number;
  success: boolean;
  metadata?: Record<string, any>;
}

// Class for performance monitoring
export class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private metricsLimit: number = 1000;
  private flushInterval: NodeJS.Timeout | null = null;

  constructor(flushIntervalMs: number = 60000) {
    // Set up periodic flushing of metrics
    if (process.env.NODE_ENV === 'production') {
      this.flushInterval = setInterval(() => this.flush(), flushIntervalMs);
    }
  }

  /**
   * Start timing an operation
   * @returns function to call when operation completes
   */
  startTimer(type: MetricType, name: string): (success: boolean, metadata?: Record<string, any>) => void {
    const startTime = Date.now();
    
    return (success: boolean, metadata?: Record<string, any>) => {
      const duration = Date.now() - startTime;
      this.recordMetric({
        type,
        name,
        duration,
        timestamp: Date.now(),
        success,
        metadata
      });
    };
  }

  /**
   * Record a performance metric
   */
  recordMetric(metric: PerformanceMetric): void {
    this.metrics.push(metric);
    
    // Log slow operations
    if (metric.duration > 1000) {
      logger.warn(`Slow operation detected: ${metric.type}:${metric.name} took ${metric.duration}ms`);
    }
    
    // Trim metrics array if it gets too large
    if (this.metrics.length > this.metricsLimit) {
      this.metrics = this.metrics.slice(-this.metricsLimit);
    }
  }

  /**
   * Calculate statistics for a specific metric type
   */
  getStats(type?: MetricType, name?: string): {
    count: number;
    avgDuration: number;
    maxDuration: number;
    successRate: number;
    p95Duration: number;
  } {
    const filteredMetrics = this.metrics.filter(m => 
      (type === undefined || m.type === type) && 
      (name === undefined || m.name === name)
    );
    
    if (filteredMetrics.length === 0) {
      return { count: 0, avgDuration: 0, maxDuration: 0, successRate: 1, p95Duration: 0 };
    }
    
    const count = filteredMetrics.length;
    const successCount = filteredMetrics.filter(m => m.success).length;
    const durations = filteredMetrics.map(m => m.duration).sort((a, b) => a - b);
    const maxDuration = durations[durations.length - 1];
    const avgDuration = durations.reduce((sum, d) => sum + d, 0) / count;
    const p95Index = Math.floor(count * 0.95);
    const p95Duration = durations[p95Index] || maxDuration;
    
    return {
      count,
      avgDuration,
      maxDuration,
      successRate: successCount / count,
      p95Duration
    };
  }

  /**
   * Flush metrics to storage or external monitoring service
   */
  flush(): void {
    if (this.metrics.length === 0) return;
    
    // Log summary statistics
    const apiStats = this.getStats(MetricType.API_RESPONSE);
    const aiStats = this.getStats(MetricType.AI_SERVICE);
    
    logger.info(`Performance metrics summary:`, {
      apiCalls: {
        count: apiStats.count,
        avgResponseTime: Math.round(apiStats.avgDuration),
        p95ResponseTime: Math.round(apiStats.p95Duration),
        successRate: Math.round(apiStats.successRate * 100) + '%'
      },
      aiCalls: {
        count: aiStats.count,
        avgResponseTime: Math.round(aiStats.avgDuration),
        p95ResponseTime: Math.round(aiStats.p95Duration),
        successRate: Math.round(aiStats.successRate * 100) + '%'
      }
    });
    
    // In a production environment, you might send these metrics to a monitoring service
    // For now, we'll just clear the metrics array after flushing
    this.metrics = [];
  }

  /**
   * Clean up resources when shutting down
   */
  shutdown(): void {
    if (this.flushInterval) {
      clearInterval(this.flushInterval);
      this.flushInterval = null;
    }
    this.flush();
  }
}

// Create and export a singleton instance
export const performance = new PerformanceMonitor();

// Export middleware function for easy use in Express
export function performanceMiddleware(req: any, res: any, next: any) {
  const path = req.originalUrl || req.url;
  const method = req.method;
  const metricName = `${method} ${path}`;
  
  const endTimer = performance.startTimer(MetricType.API_RESPONSE, metricName);
  
  // Track response
  const originalEnd = res.end;
  res.end = function(...args: any[]) {
    endTimer(res.statusCode < 400, { 
      statusCode: res.statusCode,
      userAgent: req.get('user-agent') || 'unknown'
    });
    return originalEnd.apply(this, args);
  };
  
  next();
} 