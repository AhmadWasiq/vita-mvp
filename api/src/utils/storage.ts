/**
 * Storage Utility
 * 
 * Provides standardized data storage interfaces for the API.
 * This abstraction allows for potential future migration between storage mechanisms.
 */

import { createLogger } from './logger';
import * as fs from 'fs';
import * as path from 'path';

const logger = createLogger('storage');

// Base directory for file storage
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');

// Ensure the data directory exists
if (!fs.existsSync(DATA_DIR)) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    logger.info(`Created data directory: ${DATA_DIR}`);
  } catch (error) {
    logger.error(`Failed to create data directory: ${DATA_DIR}`, error);
  }
}

/**
 * Storage interface defining common operations
 */
export interface Storage<T> {
  save(id: string, data: T): Promise<boolean>;
  get(id: string): Promise<T | null>;
  list(): Promise<string[]>;
  delete(id: string): Promise<boolean>;
}

/**
 * File-based storage implementation
 */
export class FileStorage<T> implements Storage<T> {
  private basePath: string;
  private extension: string;

  constructor(collectionName: string, extension = 'json') {
    this.basePath = path.join(DATA_DIR, collectionName);
    this.extension = extension;
    
    // Ensure collection directory exists
    if (!fs.existsSync(this.basePath)) {
      fs.mkdirSync(this.basePath, { recursive: true });
      logger.debug(`Created collection directory: ${this.basePath}`);
    }
  }

  /**
   * Save data to a file
   */
  async save(id: string, data: T): Promise<boolean> {
    try {
      const filePath = this.getFilePath(id);
      await fs.promises.writeFile(
        filePath, 
        JSON.stringify(data, null, 2)
      );
      logger.debug(`Saved data to ${filePath}`);
      return true;
    } catch (error) {
      logger.error(`Error saving data for ID ${id}`, error);
      return false;
    }
  }

  /**
   * Get data from a file
   */
  async get(id: string): Promise<T | null> {
    try {
      const filePath = this.getFilePath(id);
      if (!fs.existsSync(filePath)) {
        return null;
      }
      
      const data = await fs.promises.readFile(filePath, 'utf8');
      return JSON.parse(data) as T;
    } catch (error) {
      logger.error(`Error getting data for ID ${id}`, error);
      return null;
    }
  }

  /**
   * List all file IDs (without extension)
   */
  async list(): Promise<string[]> {
    try {
      const files = await fs.promises.readdir(this.basePath);
      return files
        .filter(file => file.endsWith(`.${this.extension}`))
        .map(file => file.replace(`.${this.extension}`, ''));
    } catch (error) {
      logger.error('Error listing files', error);
      return [];
    }
  }

  /**
   * Delete a file
   */
  async delete(id: string): Promise<boolean> {
    try {
      const filePath = this.getFilePath(id);
      if (!fs.existsSync(filePath)) {
        return false;
      }
      
      await fs.promises.unlink(filePath);
      logger.debug(`Deleted file ${filePath}`);
      return true;
    } catch (error) {
      logger.error(`Error deleting data for ID ${id}`, error);
      return false;
    }
  }

  /**
   * Get the full file path for an ID
   */
  private getFilePath(id: string): string {
    return path.join(this.basePath, `${id}.${this.extension}`);
  }
}

/**
 * Create a file storage instance for a specific data type
 */
export function createFileStorage<T>(collectionName: string): Storage<T> {
  return new FileStorage<T>(collectionName);
}

// Export a default instance
export default {
  createFileStorage
}; 