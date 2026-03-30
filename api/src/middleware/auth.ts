import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Extended Request interface to include user property
export interface AuthRequest extends Request {
  user?: any;
}

/**
 * Authentication middleware
 * Verifies the JWT token in the Authorization header
 */
export const authenticate = (req: AuthRequest, res: Response, next: NextFunction): void => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        error: 'Access denied. No token provided.'
      });
      return;
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      res.status(401).json({
        success: false,
        error: 'Access denied. Invalid token format.'
      });
      return;
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      console.error('[Auth] JWT_SECRET environment variable is not set');
      res.status(500).json({
        success: false,
        error: 'Server configuration error.'
      });
      return;
    }

    // Verify token
    const decoded = jwt.verify(token, jwtSecret);
    req.user = decoded;
    next();
  } catch (error) {
    console.error('[Auth] Token verification error:', error);
    res.status(401).json({
      success: false,
      error: 'Invalid token. Access denied.'
    });
  }
};

/**
 * Role authorization middleware
 * Checks if the user has one of the required roles
 * @param roles - String or array of roles that are allowed
 */
export const authorizeRole = (roles: string | string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      console.log('[Auth] Role authorization failed: user not authenticated');
      res.status(401).json({ 
        success: false, 
        error: 'Access denied. Not authenticated.' 
      });
      return;
    }

    const roleArray = Array.isArray(roles) ? roles : [roles];
    
    console.log(`[Auth] Checking user role: ${req.user.role} against required roles: ${roleArray.join(', ')}`);
    
    if (!roleArray.includes(req.user.role)) {
      console.log(`[Auth] Role authorization failed: user role ${req.user.role} not in allowed roles`);
      res.status(403).json({ 
        success: false, 
        error: 'Access denied. Not authorized.' 
      });
      return;
    }

    console.log(`[Auth] Role authorization successful for role: ${req.user.role}`);
    next();
  };
}; 