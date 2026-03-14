import { Request, Response, NextFunction } from 'express';
import { notificationService } from '../services/notification.service.js';
import { AppError } from '../middleware/errorHandler.js';
import { AuthRequest } from '../middleware/auth.middleware.js';

export const getUserNotifications = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as AuthRequest).user?.id;
    if (!userId) throw new AppError('User not authenticated', 401);

    const notifications = await notificationService.getUserNotifications(userId);

    res.json({
      status: 'success',
      data: notifications,
    });
  } catch (error) {
    next(error);
  }
};

export const markAsRead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as AuthRequest).user?.id;
    const notificationId = parseInt(req.params.id as string);
    if (!userId) throw new AppError('User not authenticated', 401);

    await notificationService.markAsRead(notificationId, userId);

    res.json({
      status: 'success',
      message: 'Notification marked as read',
    });
  } catch (error) {
    next(error);
  }
};

export const markAllAsRead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as AuthRequest).user?.id;
    if (!userId) throw new AppError('User not authenticated', 401);

    await notificationService.markAllAsRead(userId);

    res.json({
      status: 'success',
      message: 'All notifications marked as read',
    });
  } catch (error) {
    next(error);
  }
};

export const countUnread = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as AuthRequest).user?.id;
    if (!userId) throw new AppError('User not authenticated', 401);

    const count = await notificationService.countUnread(userId);

    res.json({
      status: 'success',
      data: { count },
    });
  } catch (error) {
    next(error);
  }
};
