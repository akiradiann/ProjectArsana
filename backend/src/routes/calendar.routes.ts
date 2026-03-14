import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import * as calendarController from '../controllers/calendar.controller.js';

const router = Router();

router.use(authenticate);

router.get('/events', calendarController.getCalendarEvents);

export default router;
