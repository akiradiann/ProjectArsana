import { Router } from 'express';
import { letterController } from '../controllers/letter.controller.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { upload } from '../config/multer.js';

const router = Router();

// All routes require authentication
router.use(authenticate);

// CRUD routes
router.post('/', authorize(['ADMIN', 'SEKRE']), upload.array('files', 10), letterController.createLetter.bind(letterController));
router.get('/', letterController.getLetters.bind(letterController));
router.get('/dashboard/stats', letterController.getDashboardStats.bind(letterController));
router.get('/stats/monthly', letterController.getMonthlyStats.bind(letterController));
router.get('/:id', letterController.getLetterById.bind(letterController));
router.put('/:id', authorize(['ADMIN', 'SEKRE']), upload.array('files', 10), letterController.updateLetter.bind(letterController));
router.delete('/:id', authorize(['ADMIN', 'SEKRE']), letterController.deleteLetter.bind(letterController));

// Download attachment
router.get('/:id/download/:attachmentId', letterController.downloadAttachment.bind(letterController));
router.post('/:id/complete-action', authorize(['ADMIN', 'SEKRE', 'STAF']), letterController.completeActionItem.bind(letterController));

export default router;
