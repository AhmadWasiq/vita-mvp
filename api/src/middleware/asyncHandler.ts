/**
 * AsyncHandler Middleware
 * 
 * Wraps async route handlers to properly handle Promise rejections.
 * This eliminates the need for try/catch blocks in every route handler
 * that uses async/await.
 */

import { Request, Response, NextFunction } from 'express';

/**
 * Wraps an async function to properly catch errors and pass them to Express error handler
 * @param fn Async route handler function
 * @returns Wrapped function that forwards errors to next()
 */
export const asyncHandler = (fn: Function) => (
  req: Request, 
  res: Response, 
  next: NextFunction
) => {
  Promise.resolve(fn(req, res, next)).catch(next);
}; 