import { Router } from 'express';
import { authController } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

// Public routes
router.post('/login', authController.login.bind(authController));
router.post('/logout', authController.logout.bind(authController));
router.get('/check', authController.checkAuth.bind(authController));

// Protected routes (requires authentication)
router.get('/me', authenticate, authController.getCurrentUser.bind(authController));

export default router;
