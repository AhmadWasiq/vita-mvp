import axios from 'axios';
import { createLogger } from '../utils/logger';

// Create a logger for this service
const logger = createLogger('webhooksService');

// Base URL for web app API
const WEB_APP_API_URL = process.env.WEB_APP_API_URL || 'http://localhost:3001/api';

/**
 * Saves symptom summary data to the web application
 * 
 * @param summaryData Structured symptom summary data
 * @param userId User ID associated with the symptom summary
 * @returns Object indicating success/failure and any error message
 */
export const saveSymptomSummaryToWebApp = async (summaryData: any, userId: string) => {
  try {
    logger.info(`Attempting to save symptom summary for user ${userId} to web app`);

    // If no web app URL is configured, log a warning and return success
    if (!process.env.WEB_APP_API_URL) {
      logger.warn('No WEB_APP_API_URL configured - skipping web app integration');
      return { success: true, message: 'Web app integration skipped (no URL configured)' };
    }

    // Make API call to web app
    const response = await axios.post(
      `${WEB_APP_API_URL}/symptom-summaries`, 
      {
        userId,
        summaryData
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.WEB_APP_API_KEY || ''}`
        }
      }
    );

    logger.info(`Successfully saved symptom summary to web app: ${response.data}`);
    
    return { 
      success: true, 
      data: response.data 
    };
  } catch (error: any) {
    logger.error(`Error saving symptom summary to web app: ${error.message}`);
    
    return { 
      success: false, 
      error: error.message || 'Error communicating with web application'
    };
  }
}; 