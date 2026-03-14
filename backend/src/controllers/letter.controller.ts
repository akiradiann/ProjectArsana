import type { Request, Response, NextFunction } from 'express';
import { letterService } from '../services/letter.service.js';
import {
  createLetterSchema,
  invitationSchema,
  actionItemSchema,
  updateLetterSchema,
  listLettersQuerySchema,
} from '../validation/letter.validation.js';
import { AppError } from '../middleware/errorHandler.js';
import { z } from 'zod';
import { AuthRequest } from '../middleware/auth.middleware.js';

export class LetterController {
  /**
   * POST /api/letters
   * Create new letter with optional invitation, action item, and attachments
   */
  async createLetter(req: Request, res: Response, next: NextFunction) {
    try {
      // Parse JSON data from form
      const letterData = req.body.letter ? JSON.parse(req.body.letter as string) : req.body;
      const invitationData = req.body.invitation ? JSON.parse(req.body.invitation as string) : undefined;
      const actionItemData = req.body.actionItem ? JSON.parse(req.body.actionItem as string) : undefined;

      // Auto-set handler from current user
      const user = (req as AuthRequest).user;
      if (user && user.name) {
         letterData.handler = user.name;
      }

      // Validate
      const validatedLetter = createLetterSchema.parse(letterData);
      const validatedInvitation = invitationData ? invitationSchema.parse(invitationData) : undefined;
      const validatedActionItem = actionItemData ? actionItemSchema.parse(actionItemData) : undefined;

      // Get uploaded files
      const files = req.files as Express.Multer.File[] | undefined;

      // Create letter
      const letter = await letterService.createLetter(
        validatedLetter,
        validatedInvitation,
        validatedActionItem,
        files
      );

      res.status(201).json({
        success: true,
        message: 'Letter created successfully',
        data: { letter },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        next(new AppError('Invalid input data: ' + JSON.stringify(error.issues), 400));
      } else {
        next(error);
      }
    }
  }

  /**
   * GET /api/letters
   * List letters with pagination and filtering
   */
  async getLetters(req: Request, res: Response, next: NextFunction) {
    try {
      const query = listLettersQuerySchema.parse(req.query);
      const result = await letterService.getLetters(query);

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        next(new AppError('Invalid query parameters', 400));
      } else {
        next(error);
      }
    }
  }

  /**
   * GET /api/letters/:id
   * Get letter detail with all relations
   */
  async getLetterById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseInt(req.params.id as string);
      if (isNaN(id)) {
        throw new AppError('Invalid letter ID', 400);
      }

      const letter = await letterService.getLetterById(id);

      res.json({
        success: true,
        data: { letter },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/letters/:id
   * Update letter
   */
  async updateLetter(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseInt(req.params.id as string);
      if (isNaN(id)) {
        throw new AppError('Invalid letter ID', 400);
      }

      // Parse JSON data from form
      const letterData = req.body.letter ? JSON.parse(req.body.letter as string) : req.body;
      const invitationData = req.body.invitation ? JSON.parse(req.body.invitation as string) : undefined;
      const actionItemData = req.body.actionItem ? JSON.parse(req.body.actionItem as string) : undefined;

      // Validate
      const validatedLetter = updateLetterSchema.parse(letterData);
      const validatedInvitation = invitationData ? invitationSchema.parse(invitationData) : undefined;
      const validatedActionItem = actionItemData ? actionItemSchema.parse(actionItemData) : undefined;

      // Get uploaded files
      const files = req.files as Express.Multer.File[] | undefined;

      // Update letter
      const letter = await letterService.updateLetter(
        id,
        validatedLetter,
        validatedInvitation,
        validatedActionItem,
        files
      );

      res.json({
        success: true,
        message: 'Letter updated successfully',
        data: { letter },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        next(new AppError('Invalid input data: ' + JSON.stringify(error.issues), 400));
      } else {
        next(error);
      }
    }
  }

  /**
   * DELETE /api/letters/:id
   * Delete letter
   */
  async deleteLetter(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseInt(req.params.id as string);
      if (isNaN(id)) {
        throw new AppError('Invalid letter ID', 400);
      }

      await letterService.deleteLetter(id);

      res.json({
        success: true,
        message: 'Letter deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/letters/dashboard/stats
   * Get dashboard statistics
   */
  async getDashboardStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await letterService.getDashboardStats();
      
      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/letters/stats/monthly
   * Get monthly statistics
   */
  async getMonthlyStats(req: Request, res: Response, next: NextFunction) {
    try {
      const year = req.query.year ? parseInt(req.query.year as string) : new Date().getFullYear();
      const stats = await letterService.getMonthlyStats(year);

      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/letters/:id/download/:attachmentId
   * Download attachment
   */
  async downloadAttachment(req: Request, res: Response, next: NextFunction) {
    try {
      const letterId = parseInt(req.params.id as string);
      const attachmentId = parseInt(req.params.attachmentId as string);

      if (isNaN(letterId) || isNaN(attachmentId)) {
        throw new AppError('Invalid IDs', 400);
      }

      const filePath = await letterService.getAttachmentPath(letterId, attachmentId);
      res.download(filePath);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/letters/:id/complete-action
   * Mark action item as completed
   */
  async completeActionItem(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseInt(req.params.id as string);
      if (isNaN(id)) {
        throw new AppError('Invalid letter ID', 400);
      }

      await letterService.completeActionItem(id);

      res.json({
        success: true,
        message: 'Action item marked as completed',
      });
    } catch (error) {
      next(error);
    }
  }
}

export const letterController = new LetterController();
