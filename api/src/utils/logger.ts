/**
 * Logger Utility
 * 
 * Provides a centralized logging mechanism with support for different log levels
 * and environment-based filtering. Replace direct console.log calls with this utility.
 */

// Log levels in order of severity
enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

// Determine the minimum log level based on environment
const NODE_ENV = process.env.NODE_ENV || 'development';
const DEFAULT_LOG_LEVEL = NODE_ENV === 'production' ? LogLevel.INFO : LogLevel.DEBUG;
const MIN_LOG_LEVEL = process.env.LOG_LEVEL 
  ? (LogLevel[process.env.LOG_LEVEL.toUpperCase() as keyof typeof LogLevel] ?? DEFAULT_LOG_LEVEL)
  : DEFAULT_LOG_LEVEL;

// Enable/disable detailed request logging
const LOG_REQUESTS = process.env.LOG_REQUESTS !== 'false';

/**
 * Logger class with methods for different log levels
 */
class Logger {
  private namespace: string;

  constructor(namespace: string) {
    this.namespace = namespace;
  }

  /**
   * Log a debug message, only shown in non-production environments
   */
  debug(message: string, data?: any): void {
    if (MIN_LOG_LEVEL <= LogLevel.DEBUG) {
      console.log(`[DEBUG] [${this.namespace}] ${message}`, data !== undefined ? data : '');
    }
  }

  /**
   * Log general information
   */
  info(message: string, data?: any): void {
    if (MIN_LOG_LEVEL <= LogLevel.INFO) {
      console.log(`[INFO] [${this.namespace}] ${message}`, data !== undefined ? data : '');
    }
  }

  /**
   * Log warning messages
   */
  warn(message: string, data?: any): void {
    if (MIN_LOG_LEVEL <= LogLevel.WARN) {
      console.warn(`[WARN] [${this.namespace}] ${message}`, data !== undefined ? data : '');
    }
  }

  /**
   * Log error messages
   */
  error(message: string, error?: any): void {
    if (MIN_LOG_LEVEL <= LogLevel.ERROR) {
      console.error(`[ERROR] [${this.namespace}] ${message}`);
      
      if (error) {
        if (error instanceof Error) {
          console.error(`Stack: ${error.stack}`);
        } else {
          console.error('Details:', error);
        }
      }
    }
  }

  /**
   * Log API request information
   */
  request(method: string, path: string, statusCode?: number): void {
    if (LOG_REQUESTS && MIN_LOG_LEVEL <= LogLevel.INFO) {
      const status = statusCode ? `${statusCode}` : '';
      console.log(`[REQUEST] ${method} ${path} ${status}`);
    }
  }
}

/**
 * Create a logger for a specific module/namespace
 */
export function createLogger(namespace: string): Logger {
  return new Logger(namespace);
}

// Default logger for quick access
export const logger = createLogger('app');

// Export the class for advanced usage
export { Logger, LogLevel }; 