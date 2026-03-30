import express, { Request, Response, NextFunction, RequestHandler, ErrorRequestHandler } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import helmet from 'helmet';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { setupSwagger } from './utils/swagger';
import { logger } from './utils/logger';
import { authenticate, AuthRequest } from './middleware/auth';
import * as chatController from './controllers/chat';
import { performanceMiddleware, performance } from './utils/performance';
import { offlineSyncMiddleware, offlineSync } from './utils/offlineSync';
import { connectivity } from './utils/connectivity';

// Load environment variables
dotenv.config();

// Import routes (these will be created later)
// @ts-ignore - Suppress TypeScript errors for route imports
import authRoutes from './routes/auth';
// @ts-ignore
import userRoutes from './routes/users';
// @ts-ignore
import chatRoutes from './routes/chats';
// @ts-ignore
import appointmentRoutes from './routes/appointments';
// @ts-ignore
import doctorRoutes from './routes/doctor';
// @ts-ignore
import doctorAvailabilityRoutes from './routes/doctorAvailability';
// @ts-ignore
import analysisRoutes from './routes/analysis';
// @ts-ignore
import patientsRoutes from './routes/patients';

// Initialize express app
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet()); // Security headers
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
})); // Enable CORS
app.use(express.json()); // Parse JSON request body
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded request body

// Add performance monitoring middleware (before routes)
app.use(performanceMiddleware);

// Add offline sync middleware
app.use(offlineSyncMiddleware);

// Logging
const accessLogStream = fs.createWriteStream(
  path.join(__dirname, '../logs/access.log'),
  { flags: 'a' }
);
app.use(morgan('combined', { stream: accessLogStream }));
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev')); // Development logging
}

// Setup Swagger API documentation
setupSwagger(app);

// Routes
// Add health check endpoint
app.get('/api/health', (req, res) => {
  // Include connectivity and offline sync status in health check
  const connectivityStatus = connectivity.getStatus();
  
  res.status(200).json({
    status: connectivityStatus.isOffline ? 'degraded' : 'ok',
    message: connectivityStatus.isOffline 
      ? 'API server is running in offline mode' 
      : 'API server is running',
    timestamp: new Date().toISOString(),
    offline: connectivityStatus.isOffline,
    offlineSince: connectivityStatus.offlineSince,
    services: connectivityStatus.services,
    pendingOperations: req.app.get('pendingOperationsCount') || 0
  });
});

// Add connectivity status endpoint
app.get('/api/status/connectivity', (req, res) => {
  res.status(200).json({
    success: true,
    data: connectivity.getStatus()
  });
});

// Add offline operations status endpoint
app.get('/api/status/sync', async (req, res) => {
  try {
    const summary = await offlineSync.getPendingOperationsSummary();
    res.status(200).json({
      success: true,
      data: summary
    });
  } catch (error) {
    logger.error('Error getting offline operations summary', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get offline operations summary' 
    });
  }
});

// ------- DIRECT EXACT MOBILE CHAT ROUTE HANDLER -------
// This is an exact match for the route the mobile app is sending
app.post('/api/chats/session-:id/messages', authenticate, (req: Request, res: Response) => {
  const sessionId = `session-${req.params.id}`;
  logger.info(`EXACT MATCH ROUTE: Processing message for ${sessionId}`);
  
  // Set the session ID for the controller
  req.params.sessionId = sessionId;
  
  // Forward to the controller
  chatController.sendMessage(req as AuthRequest, res);
});

// Also handle GET messages
app.get('/api/chats/session-:id/messages', authenticate, (req: Request, res: Response) => {
  const sessionId = `session-${req.params.id}`;
  logger.info(`EXACT MATCH ROUTE: Getting messages for ${sessionId}`);
  
  // Set the session ID for the controller
  req.params.sessionId = sessionId;
  
  // Forward to the controller
  chatController.getChatMessages(req as AuthRequest, res);
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/doctor', doctorRoutes);
app.use('/api/doctor-availability', doctorAvailabilityRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/patients', patientsRoutes);


// Health check endpoint
const healthCheckHandler: RequestHandler = (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Server is healthy' });
};
app.get('/health', healthCheckHandler);

// 404 handler
const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({ 
    success: false, 
    error: { 
      code: 'NOT_FOUND',
      message: 'Endpoint not found'
    }
  });
};
app.use('*', notFoundHandler);

// Error handler
const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  logger.error('Server error', err);
  res.status(500).json({ 
    success: false, 
    error: { 
      code: 'SERVER_ERROR',
      message: 'Internal server error'
    }
  });
};
app.use(errorHandler);

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Graceful shutdown handling
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  performance.shutdown();
  connectivity.shutdown();
  offlineSync.shutdown();
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  performance.shutdown();
  connectivity.shutdown();
  offlineSync.shutdown();
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

// Start the server
const server = app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  
  // Initialize connectivity checker
  connectivity.initialize(app);
});

export default app; 