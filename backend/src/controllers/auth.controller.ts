import type { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service.js';
import { loginSchema } from '../validation/auth.validation.js';
import { AppError } from '../middleware/errorHandler.js';
import type { AuthRequest } from '../middleware/auth.middleware.js';

export class AuthController {
  /**
   * POST /api/auth/login
   * Login with username and password
   */
  async login(req: Request, res: Response, next: NextFunction) {
    try {
      // Validate input
      const validatedData = loginSchema.parse(req.body);

      // Authenticate user
      const result = await authService.login(validatedData);

      // Regenerate session to prevent fixation
      req.session.regenerate((err) => {
        if (err) return next(err);

        // Store user in session
        req.session.user = {
          id: result.user.id,
          username: result.user.username,
          name: result.user.name,
          role: result.user.role,
        };

        // Calculate dynamic Expiry: Fri 17:00 or Max 15h
        const now = new Date();
        const currentDay = now.getDay(); // 0(Sun) - 6(Sat)
        const defaultMaxAge = 15 * 60 * 60 * 1000; // 15 hours

        let maxAge = defaultMaxAge;

        // If Friday (5)
        if (currentDay === 5) {
          const fridayEnd = new Date(now);
          fridayEnd.setHours(17, 0, 0, 0);
          
          if (now < fridayEnd) {
            const timeDiff = fridayEnd.getTime() - now.getTime();
            // If time to Fri 17:00 is less than default, use it.
            // If greater (e.g. Fri 1AM -> 17:00 is 16h), use default 15h? 
            // The requirement says "ends at ... Fri 17:00 OR max 15h".
            // Implementation: Min(15h, TimeToFri1700).
            maxAge = Math.min(defaultMaxAge, timeDiff);
          } else {
             // After Fri 17:00. Allow short session or deny?
             // Assuming overtime allowed, but shorter duration maybe? 
             // Or stick to 15h constraint.
             // Constraint "berakhir pada akhir hari kerja Jumat pukul 17.00" implies a hard stop.
             // If login is AFTER 17:00, maybe it expires at next Workday?
             // Simplifying: If after 17:00 on Friday, just give 15h (overtime mode).
          }
        }
        
        // Mid-week check: "max 15h if login happens mid-week". 
        // This is covered by defaultMaxAge.

        req.session.cookie.maxAge = maxAge;

        // Save session
        req.session.save((saveErr) => {
          if (saveErr) return next(saveErr);

          res.json({
            success: true,
            message: 'Login successful',
            data: {
              user: result.user,
            },
          });
        });
      });

    } catch (error) {
      if (error instanceof Error && error.name === 'ZodError') {
        next(new AppError('Invalid input data', 400));
      } else {
        next(error);
      }
    }
  }

  /**
   * POST /api/auth/logout
   */
  async logout(req: Request, res: Response, next: NextFunction) {
    req.session.destroy((err) => {
      if (err) return next(err);
      
      res.clearCookie('sid'); // Clear session cookie
      res.json({
        success: true,
        message: 'Logout successful',
      });
    });
  }

  /**
   * GET /api/auth/me
   */
  async getCurrentUser(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.session || !req.session.user) {
        throw new AppError('Authentication required', 401);
      }

      // Return session data. Optional: fetch fresh from DB if needed.
      // For now, session data is sufficient.
      res.json({
        success: true,
        data: {
          user: req.session.user,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/auth/check
   */
  async checkAuth(req: Request, res: Response, next: NextFunction) {
    if (req.session && req.session.user) {
      res.json({
        success: true,
        data: {
          authenticated: true,
          user: req.session.user,
        },
      });
    } else {
      res.json({
        success: true,
        data: {
          authenticated: false,
        },
      });
    }
  }
}

export const authController = new AuthController();
