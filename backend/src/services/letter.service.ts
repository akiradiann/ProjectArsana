import prisma from '../config/database.js';
import type { CreateLetterInput, InvitationInput, ActionItemInput, ListLettersQuery } from '../validation/letter.validation.js';
import { notificationService } from './notification.service.js';
import { AppError } from '../middleware/errorHandler.js';
import path from 'path';
import { UPLOADS_DIR } from '../config/multer.js';
import { generateImageThumbnail, getRelativePath } from '../utils/filePreview.js';

export class LetterService {
  /**
   * Generate internal letter number
   */
  private async generateLetterNumber(type: string): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = type === 'masuk' ? 'SM' : 'SK';
    
    // Count letters of this type this year
    const count = await prisma.letter.count({
      where: {
        type,
        createdAt: {
          gte: new Date(`${year}-01-01`),
          lt: new Date(`${year + 1}-01-01`),
        },
      },
    });

    const number = String(count + 1).padStart(4, '0');
    return `${prefix}/${number}/${year}`;
  }

  /**
   * Create letter with relations and attachments
   */
  async createLetter(
    letterData: CreateLetterInput,
    invitationData?: InvitationInput,
    actionItemData?: ActionItemInput,
    files?: Express.Multer.File[]
  ) {
    // Generate internal number
    const internalNumber = await this.generateLetterNumber(letterData.type);

    // Create letter with relations in transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create letter
      const letter = await tx.letter.create({
        data: {
          type: letterData.type,
          no: internalNumber,
          letterNumber: letterData.letterNumber,
          letterDate: new Date(letterData.letterDate),
          dateReceived: letterData.dateReceived ? new Date(letterData.dateReceived) : null,
          dateCreated: letterData.dateCreated ? new Date(letterData.dateCreated) : null,
          nature: letterData.nature,
          summary: letterData.summary,
          from: letterData.from,
          to: letterData.to,
          handler: letterData.handler,
          note: letterData.note || null,
          disposition: letterData.disposition || null,
          securityClass: letterData.securityClass || null,
          classificationCode: letterData.classificationCode || null,
          serialNumber: letterData.serialNumber || null,
        },
      });

      // Create invitation if provided
      if (invitationData && letterData.isInvitation) {
        await tx.invitation.create({
          data: {
            letterId: letter.id,
            eventDate: new Date(invitationData.eventDate),
            eventTime: invitationData.eventTime || null,
            location: invitationData.location,
            notes: invitationData.notes || null,
          },
        });
      }

      // Create action item if provided
      if (actionItemData && letterData.isActionItem) {
        await tx.actionItem.create({
          data: {
            letterId: letter.id,
            dueDate: new Date(actionItemData.dueDate),
          },
        });
      }

      // Create attachments if files provided
      if (files && files.length > 0) {
        for (const file of files) {
          const fileRelativePath = getRelativePath(file.path, UPLOADS_DIR);
          
          // Generate preview for images
          let previewPath: string | null = null;
          if (file.mimetype.startsWith('image/')) {
            previewPath = await generateImageThumbnail(file.path);
          }

          await tx.attachment.create({
            data: {
              letterId: letter.id,
              originalName: file.originalname,
              fileName: file.filename,
              mimeType: file.mimetype,
              size: file.size,
              previewPath,
            },
          });
        }
      }

      return letter;
    });

    // Send notification (outside transaction)
    await notificationService.notifyNewLetter(
      result.id,
      result.type,
      result.letterNumber
    );

    return result;
  }

  /**
   * Get list of letters with pagination and filtering
   */
  async getLetters(query: ListLettersQuery) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query.type) {
      where.type = query.type;
    }

    if (query.nature) {
      where.nature = query.nature;
    }

    if (query.search) {
      where.OR = [
        { letterNumber: { contains: query.search, mode: 'insensitive' } },
        { summary: { contains: query.search, mode: 'insensitive' } },
        { from: { contains: query.search, mode: 'insensitive' } },
        { to: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    if (query.dateFrom || query.dateTo) {
      where.letterDate = {};
      if (query.dateFrom) {
        where.letterDate.gte = new Date(query.dateFrom);
      }
      if (query.dateTo) {
        where.letterDate.lte = new Date(query.dateTo);
      }
    }

    const [letters, total] = await Promise.all([
      prisma.letter.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
        include: {
          invitation: true,
          actionItem: true,
          attachments: {
            select: {
              id: true,
              originalName: true,
              mimeType: true,
              size: true,
            },
          },
        },
      }),
      prisma.letter.count({ where }),
    ]);

    return {
      letters,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get single letter by ID with all relations
   */
  async getLetterById(id: number) {
    const letter = await prisma.letter.findUnique({
      where: { id },
      include: {
        invitation: true,
        actionItem: true,
        attachments: true,
      },
    });

    if (!letter) {
      throw new AppError('Letter not found', 404);
    }

    return letter;
  }

  /**
   * Update letter
   */
  async updateLetter(
    id: number,
    letterData: Partial<CreateLetterInput>,
    invitationData?: InvitationInput,
    actionItemData?: ActionItemInput,
    files?: Express.Multer.File[]
  ) {
    const existing = await this.getLetterById(id);

    return await prisma.$transaction(async (tx) => {
      // Update letter
      const letter = await tx.letter.update({
        where: { id },
        data: {
          ...(letterData.letterNumber && { letterNumber: letterData.letterNumber }),
          ...(letterData.letterDate && { letterDate: new Date(letterData.letterDate) }),
          ...(letterData.dateReceived !== undefined && { dateReceived: letterData.dateReceived ? new Date(letterData.dateReceived) : null }),
          ...(letterData.dateCreated !== undefined && { dateCreated: letterData.dateCreated ? new Date(letterData.dateCreated) : null }),
          ...(letterData.nature && { nature: letterData.nature }),
          ...(letterData.summary && { summary: letterData.summary }),
          ...(letterData.from && { from: letterData.from }),
          ...(letterData.to && { to: letterData.to }),
          ...(letterData.handler && { handler: letterData.handler }),
          ...(letterData.note !== undefined && { note: letterData.note }),
          ...(letterData.disposition !== undefined && { disposition: letterData.disposition }),
          ...(letterData.securityClass !== undefined && { securityClass: letterData.securityClass }),
          ...(letterData.classificationCode !== undefined && { classificationCode: letterData.classificationCode }),
          ...(letterData.serialNumber !== undefined && { serialNumber: letterData.serialNumber }),
        },
      });

      // Manage Invitation Relation
      if (letterData.isInvitation === false) {
        // User explicitly toggled off invitation -> delete existing
        await tx.invitation.deleteMany({ where: { letterId: id } });
      } else if (invitationData && letterData.isInvitation) {
        // User enabled/kept invitation -> upsert data
        await tx.invitation.upsert({
          where: { letterId: id },
          create: {
            letterId: id,
            eventDate: new Date(invitationData.eventDate),
            eventTime: invitationData.eventTime || null,
            location: invitationData.location,
            notes: invitationData.notes || null,
          },
          update: {
            eventDate: new Date(invitationData.eventDate),
            eventTime: invitationData.eventTime || null,
            location: invitationData.location,
            notes: invitationData.notes || null,
          },
        });
      }

      // Manage Action Item Relation
      if (letterData.isActionItem === false) {
        // User explicitly toggled off action item -> delete existing
        await tx.actionItem.deleteMany({ where: { letterId: id } });
      } else if (actionItemData && letterData.isActionItem) {
        // User enabled/kept action item -> upsert data
        await tx.actionItem.upsert({
          where: { letterId: id },
          create: {
            letterId: id,
            dueDate: new Date(actionItemData.dueDate),
          },
          update: {
            dueDate: new Date(actionItemData.dueDate),
          },
        });
      }

      // Manage Attachments (Replace if new files provided)
      if (files && files.length > 0) {
        // 1. Delete all existing attachments for this letter
        // Note: In a production app, we might want to clean up the actual files from disk too.
        await tx.attachment.deleteMany({
          where: { letterId: id },
        });

        // 2. Create new attachments
        for (const file of files) {
          const fileRelativePath = getRelativePath(file.path, UPLOADS_DIR);
          
          let previewPath: string | null = null;
          if (file.mimetype.startsWith('image/')) {
            previewPath = await generateImageThumbnail(file.path);
          }

          await tx.attachment.create({
            data: {
              letterId: letter.id,
              originalName: file.originalname,
              fileName: file.filename,
              mimeType: file.mimetype,
              size: file.size,
              previewPath,
            },
          });
        }
      }

      return letter;
    });
  }

  /**
   * Delete letter
   */
  async deleteLetter(id: number) {
    const letter = await this.getLetterById(id);

    return await prisma.letter.delete({
      where: { id },
    });
  }

  /**
   * Get attachment file path
   */
  async getAttachmentPath(letterId: number, attachmentId: number): Promise<string> {
    const attachment = await prisma.attachment.findFirst({
      where: {
        id: attachmentId,
        letterId,
      },
    });

    if (!attachment) {
      throw new AppError('Attachment not found', 404);
    }

    return path.join(UPLOADS_DIR, attachment.fileName);
  }

  /**
   * Get monthly statistics for a specific year
   */
  async getMonthlyStats(year: number) {
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year + 1, 0, 1);

    const letters = await prisma.letter.findMany({
      where: {
        letterDate: {
          gte: startDate,
          lt: endDate,
        },
      },
      select: {
        type: true,
        letterDate: true,
        invitation: {
            select: { id: true }
        }
      },
    });

    const monthlyData = Array.from({ length: 12 }, (_, i) => ({
      month: new Date(year, i).toLocaleString('id-ID', { month: 'short' }),
      masuk: 0,
      undangan: 0,
      keluar: 0,
    }));

    letters.forEach((letter) => {
      const month = new Date(letter.letterDate).getMonth(); // 0-11
      if (letter.type === 'masuk') {
        if (letter.invitation) {
            monthlyData[month].undangan++;
        } else {
            monthlyData[month].masuk++;
        }
      } else {
        monthlyData[month].keluar++;
      }
    });

    return monthlyData;
  }

  /**
   * Get dashboard statistics
   */
  async getDashboardStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const nextWeek = new Date(today);
    nextWeek.setDate(today.getDate() + 7);

    const [
      incomingCount,
      incomingToday,
      outgoingCount,
      outgoingToday,
      pendingActions,
      recentLetters,
      upcomingAgenda
    ] = await Promise.all([
      // 1. Total Incoming
      prisma.letter.count({ where: { type: 'masuk' } }),
      // 2. Incoming Today
      prisma.letter.count({ 
        where: { 
          type: 'masuk',
          createdAt: { gte: today }
        } 
      }),
      // 3. Total Outgoing
      prisma.letter.count({ where: { type: 'keluar' } }),
      // 4. Outgoing Today
      prisma.letter.count({ 
        where: { 
          type: 'keluar',
          createdAt: { gte: today }
        } 
      }),
      // 5. Pending Actions (Action items linked to letters)
      prisma.actionItem.count({
        where: {
          // You might want to filter by status if you had one, 
          // essentially counting all action items for now or checks dueDate
          dueDate: { gte: today },
          isCompleted: false 
        }
      }),
      // 6. Recent Letters
      prisma.letter.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
           invitation: true,
           actionItem: true
        }
      }),
      // 7. Upcoming Agenda (Invitations)
      prisma.invitation.findMany({
        where: {
          eventDate: {
            gte: today,
            lte: nextWeek
          }
        },
        orderBy: { eventDate: 'asc' },
        include: {
          letter: {
            select: {
              id: true,
              letterNumber: true,
              summary: true
            }
          }
        }
      })
    ]);

    return {
      counts: {
        incoming: incomingCount,
        incomingToday,
        outgoing: outgoingCount,
        outgoingToday,
        pendingActions
      },
      recentLetters,
      upcomingAgenda
    };
  }

  /**
   * Mark action item as completed
   */
  async completeActionItem(letterId: number) {
    const actionItem = await prisma.actionItem.findUnique({
      where: { letterId },
    });

    if (!actionItem) {
      throw new AppError('Action item not found', 404);
    }

    return await prisma.actionItem.update({
      where: { id: actionItem.id },
      data: {
        isCompleted: true,
        completedAt: new Date(),
      },
    });
  }
}

export const letterService = new LetterService();
