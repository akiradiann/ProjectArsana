import type { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import prisma from '../config/database.js';
import { AppError } from '../middleware/errorHandler.js';

export class UserController {
  /**
   * GET /api/users
   * List all users
   */
  async getUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const users = await prisma.user.findMany({
        select: {
          id: true,
          username: true,
          name: true,
          role: true,
          createdAt: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      res.json({
        success: true,
        data: users,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/users
   * Create new user (Admin only)
   */
  async createUser(req: Request, res: Response, next: NextFunction) {
    try {
      const { username, password, name, role } = req.body;

      if (!username || !password || !name) {
        throw new AppError('Username, password, and name are required', 400);
      }

      // Check existing
      const existing = await prisma.user.findUnique({
        where: { username },
      });

      if (existing) {
        throw new AppError('Username already exists', 409);
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const user = await prisma.user.create({
        data: {
          username,
          password: hashedPassword,
          name,
          role: role || 'STAF', // Default to STAF if not provided
        },
        select: {
          id: true,
          username: true,
          name: true,
          role: true,
          createdAt: true,
        },
      });

      res.status(201).json({
        success: true,
        message: 'User created successfully',
        data: user,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/users/:id
   * Update user details (including Role)
   */
  async updateUser(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseInt(req.params.id as string);
      const { name, role, password } = req.body;

      if (isNaN(id)) {
        throw new AppError('Invalid user ID', 400);
      }

      // Prepare update data
      const updateData: any = {};
      if (name) updateData.name = name;
      if (role) updateData.role = role;
      if (password) {
        updateData.password = await bcrypt.hash(password, 10);
      }

      const user = await prisma.user.update({
        where: { id },
        data: updateData,
        select: {
          id: true,
          username: true,
          name: true,
          role: true,
        },
      });

      res.json({
        success: true,
        message: 'User updated successfully',
        data: user,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/users/:id
   * Delete a user
   */
  async deleteUser(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseInt(req.params.id as string);
      
      // Prevent deleting self? (Optional but good practice)
      // We need middleware to check current user ID against this ID.

      await prisma.user.delete({
        where: { id },
      });

      res.json({
        success: true,
        message: 'User deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }
}

export const userController = new UserController();
