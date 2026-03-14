import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../config/database.js';
import { AppError } from '../middleware/errorHandler.js';
import type { LoginInput } from '../validation/auth.validation.js';

export class AuthService {
  private readonly SALT_ROUNDS = 10;

  /**
   * Login user with username and password
   */
  async login(data: LoginInput) {
    // Find user by username
    const user = await prisma.user.findUnique({
      where: { username: data.username },
      select: {
        id: true,
        username: true,
        password: true,
        name: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new AppError('Invalid username or password', 401);
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(data.password, user.password);

    if (!isPasswordValid) {
      throw new AppError('Invalid username or password', 401);
    }

    // Return user data (session management is handled in controller)
    return {
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt,
      },
    };
  }

  /**
   * Hash password (utility method for admin to create users)
   */
  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.SALT_ROUNDS);
  }
}

export const authService = new AuthService();
