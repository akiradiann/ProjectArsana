import type { Request, Response, NextFunction } from 'express';
import { AppError } from './errorHandler.js';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    username: string;
    name?: string;
    role: string;
  };
}

export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Check if session exists and has user data
    if (!req.session || !req.session.user) {
      throw new AppError('Authentication required', 401);
    }

    // Attach user info to request (optional, as it's already in session)
    (req as AuthRequest).user = req.session.user;
    next();
  } catch (error) {
    next(error);
  }
};

export const authorize = (roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as AuthRequest).user;

    if (!user || !user.role) {
      return next(new AppError('Unauthorized access', 401));
    }

    if (!roles.includes(user.role)) {
      return next(new AppError('Forbidden: Insufficient permissions', 403));
    }

    next();
  };
};
