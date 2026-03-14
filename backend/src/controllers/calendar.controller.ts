import { Request, Response, NextFunction } from 'express';
import prisma from '../config/database.js';
import { AppError } from '../middleware/errorHandler.js';

interface CalendarEvent {
  id: string;
  title: string;
  start: Date | string;
  end: Date | string;
  allDay: boolean;
  color?: string;
  resourceId: number; // letterId to redirect
  eventType: 'INVITATION' | 'ACTION';
  extendedProps?: any;
}

export const getCalendarEvents = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { start, end } = req.query;

    if (!start || !end) {
      // Default to current month if not specified? 
      // For now, let's assume library sends valid full ISO strings or dates
      // If missing, maybe throw error or return empty?
      // Let's just default to "all" if missing, or require it
    }
    
    // Validate dates
    const startDate = start ? new Date(start as string) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const endDate = end ? new Date(end as string) : new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      throw new AppError('Invalid date parameters', 400);
    }

    // Limit range to prevent performance issues (max 365 days)
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
    if (diffDays > 365) {
      throw new AppError('Range request too large (max 365 days)', 400);
    }

    // Fetch Invitations
    const invitations = await prisma.invitation.findMany({
      where: {
        eventDate: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        letter: {
            select: { letterNumber: true, summary: true }
        }
      }
    });

    // Fetch Action Items
    const actionItems = await prisma.actionItem.findMany({
      where: {
        dueDate: {
          gte: startDate,
        lte: endDate,
        },
        isCompleted: false, // Only show pending actions
      },
      include: {
        letter: {
             select: { letterNumber: true, summary: true }
        }
      }
    });

    // Remap to Standard Event Format
    const events: CalendarEvent[] = [];

    invitations.forEach(inv => {
      const date = new Date(inv.eventDate);
      let allDay = true;
      let endDate = new Date(date); // Default end equals start (all day)

      // Parse time if available (e.g. "09:00", "09.00 WIB")
      if (inv.eventTime) {
        // Try to match "HH:MM" or "HH.MM"
        const timeMatch = inv.eventTime.match(/(\d{1,2})[:.](\d{2})/);
        if (timeMatch) {
          const hours = parseInt(timeMatch[1], 10);
          const minutes = parseInt(timeMatch[2], 10);
          
          if (!isNaN(hours) && !isNaN(minutes)) {
            date.setHours(hours, minutes, 0, 0);
            
            // Set end time to same as start time (point event)
            endDate = new Date(date);
            // endDate.setHours(hours + 1, minutes, 0, 0); // Removed duration
            
            allDay = false;
          }
        }
      }
      
      events.push({
        id: `INV-${inv.id}`,
        title: `AGENDA: ${inv.letter.summary || inv.letter.letterNumber}`,
        start: date,
        end: endDate,
        allDay: allDay,
        color: '#2563eb', // Blue-600
        resourceId: inv.letterId,
        eventType: 'INVITATION',
        extendedProps: {
            location: inv.location,
            time: inv.eventTime
        }
      });
    });

    actionItems.forEach(action => {
      const date = new Date(action.dueDate);
      
      events.push({
        id: `ACT-${action.id}`,
        title: `TINDAKAN: ${action.letter.summary || action.letter.letterNumber}`,
        start: date,
        end: date,
        allDay: true,
        color: '#dc2626', // Red-600
        resourceId: action.letterId,
        eventType: 'ACTION',
      });
    });

    res.json({
      status: 'success',
      data: events,
    });
  } catch (error) {
    next(error);
  }
};
