// src/index.ts
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import path4 from "path";
import { fileURLToPath } from "url";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import pg from "pg";

// src/routes/auth.routes.ts
import { Router } from "express";

// src/services/auth.service.ts
import bcrypt from "bcrypt";

// lib/prisma.ts
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
var prisma = new PrismaClient();

// src/config/database.ts
var database_default = prisma;

// src/middleware/errorHandler.ts
var AppError = class extends Error {
  statusCode;
  isOperational;
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
};
var errorHandler = (err, req, res, next) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message
    });
  }
  console.error("\u{1F4A5} UNEXPECTED ERROR:", err);
  return res.status(500).json({
    success: false,
    message: "Internal server error"
  });
};

// src/services/auth.service.ts
var AuthService = class {
  SALT_ROUNDS = 10;
  /**
   * Login user with username and password
   */
  async login(data) {
    const user = await database_default.user.findUnique({
      where: { username: data.username },
      select: {
        id: true,
        username: true,
        password: true,
        name: true,
        role: true,
        createdAt: true
      }
    });
    if (!user) {
      throw new AppError("Invalid username or password", 401);
    }
    const isPasswordValid = await bcrypt.compare(data.password, user.password);
    if (!isPasswordValid) {
      throw new AppError("Invalid username or password", 401);
    }
    return {
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt
      }
    };
  }
  /**
   * Hash password (utility method for admin to create users)
   */
  async hashPassword(password) {
    return bcrypt.hash(password, this.SALT_ROUNDS);
  }
};
var authService = new AuthService();

// src/validation/auth.validation.ts
import { z } from "zod";
var loginSchema = z.object({
  username: z.string().min(1, "Username is required").max(50),
  password: z.string().min(1, "Password is required")
});

// src/controllers/auth.controller.ts
var AuthController = class {
  /**
   * POST /api/auth/login
   * Login with username and password
   */
  async login(req, res, next) {
    try {
      const validatedData = loginSchema.parse(req.body);
      const result = await authService.login(validatedData);
      req.session.regenerate((err) => {
        if (err) return next(err);
        req.session.user = {
          id: result.user.id,
          username: result.user.username,
          name: result.user.name,
          role: result.user.role
        };
        const now = /* @__PURE__ */ new Date();
        const currentDay = now.getDay();
        const defaultMaxAge = 15 * 60 * 60 * 1e3;
        let maxAge = defaultMaxAge;
        if (currentDay === 5) {
          const fridayEnd = new Date(now);
          fridayEnd.setHours(17, 0, 0, 0);
          if (now < fridayEnd) {
            const timeDiff = fridayEnd.getTime() - now.getTime();
            maxAge = Math.min(defaultMaxAge, timeDiff);
          } else {
          }
        }
        req.session.cookie.maxAge = maxAge;
        req.session.save((saveErr) => {
          if (saveErr) return next(saveErr);
          res.json({
            success: true,
            message: "Login successful",
            data: {
              user: result.user
            }
          });
        });
      });
    } catch (error) {
      if (error instanceof Error && error.name === "ZodError") {
        next(new AppError("Invalid input data", 400));
      } else {
        next(error);
      }
    }
  }
  /**
   * POST /api/auth/logout
   */
  async logout(req, res, next) {
    req.session.destroy((err) => {
      if (err) return next(err);
      res.clearCookie("sid");
      res.json({
        success: true,
        message: "Logout successful"
      });
    });
  }
  /**
   * GET /api/auth/me
   */
  async getCurrentUser(req, res, next) {
    try {
      if (!req.session || !req.session.user) {
        throw new AppError("Authentication required", 401);
      }
      res.json({
        success: true,
        data: {
          user: req.session.user
        }
      });
    } catch (error) {
      next(error);
    }
  }
  /**
   * GET /api/auth/check
   */
  async checkAuth(req, res, next) {
    if (req.session && req.session.user) {
      res.json({
        success: true,
        data: {
          authenticated: true,
          user: req.session.user
        }
      });
    } else {
      res.json({
        success: true,
        data: {
          authenticated: false
        }
      });
    }
  }
};
var authController = new AuthController();

// src/middleware/auth.middleware.ts
var authenticate = async (req, res, next) => {
  try {
    if (!req.session || !req.session.user) {
      throw new AppError("Authentication required", 401);
    }
    req.user = req.session.user;
    next();
  } catch (error) {
    next(error);
  }
};
var authorize = (roles) => {
  return (req, res, next) => {
    const user = req.user;
    if (!user || !user.role) {
      return next(new AppError("Unauthorized access", 401));
    }
    if (!roles.includes(user.role)) {
      return next(new AppError("Forbidden: Insufficient permissions", 403));
    }
    next();
  };
};

// src/routes/auth.routes.ts
var router = Router();
router.post("/login", authController.login.bind(authController));
router.post("/logout", authController.logout.bind(authController));
router.get("/check", authController.checkAuth.bind(authController));
router.get("/me", authenticate, authController.getCurrentUser.bind(authController));
var auth_routes_default = router;

// src/routes/letter.routes.ts
import { Router as Router2 } from "express";

// src/services/notification.service.ts
var NotificationService = class {
  /**
   * Create notification for specific user
   */
  async createNotification(data) {
    return await database_default.notification.create({
      data
    });
  }
  /**
   * Create notifications for all users (broadcast)
   */
  async createNotificationForAllUsers(data) {
    const users = await database_default.user.findMany({
      select: { id: true }
    });
    const notifications = users.map((user) => ({
      userId: user.id,
      ...data
    }));
    return await database_default.notification.createMany({
      data: notifications
    });
  }
  /**
   * Notify all users about new letter
   */
  async notifyNewLetter(letterId, letterType, letterNumber) {
    const title = letterType === "masuk" ? "Surat Masuk Baru" : "Surat Keluar Baru";
    const message = `Surat baru telah ditambahkan: ${letterNumber}`;
    return await this.createNotificationForAllUsers({
      title,
      message,
      type: "NEW_LETTER",
      entityId: letterId,
      entityType: "LETTER"
    });
  }
  /**
   * Notify about upcoming invitation event (H-7)
   */
  /**
   * Notify about upcoming invitation event
   */
  async notifyUpcomingEvent(invitationId, eventDate, location, daysResulting) {
    const title = `Pengingat Agenda (H-${daysResulting})`;
    const message = `Agenda akan berlangsung ${daysResulting === 1 ? "besok" : `dalam ${daysResulting} hari`} (${eventDate.toLocaleDateString("id-ID")}) di ${location}`;
    return await this.createNotificationForAllUsers({
      title,
      message,
      type: `AGENDA_H${daysResulting}`,
      entityId: invitationId,
      entityType: "INVITATION"
    });
  }
  /**
   * Notify about action item due soon
   */
  async notifyActionDue(actionItemId, dueDate, daysRemaining) {
    const title = `Pengingat Tindakan (H-${daysRemaining})`;
    const message = `Tindakan harus diselesaikan ${daysRemaining === 1 ? "besok" : `dalam ${daysRemaining} hari`} (${dueDate.toLocaleDateString("id-ID")})`;
    return await this.createNotificationForAllUsers({
      title,
      message,
      type: `ACTION_H${daysRemaining}`,
      entityId: actionItemId,
      entityType: "ACTION_ITEM"
    });
  }
  /**
   * Mark all notifications as read for user
   */
  async markAllAsRead(userId) {
    return await database_default.notification.updateMany({
      where: {
        userId,
        isRead: false
      },
      data: {
        isRead: true,
        readAt: /* @__PURE__ */ new Date()
      }
    });
  }
  /**
   * Count unread notifications
   */
  async countUnread(userId) {
    return await database_default.notification.count({
      where: {
        userId,
        isRead: false
      }
    });
  }
  /**
   * Mark notification as read
   */
  async markAsRead(notificationId, userId) {
    return await database_default.notification.updateMany({
      where: {
        id: notificationId,
        userId
      },
      data: {
        isRead: true,
        readAt: /* @__PURE__ */ new Date()
      }
    });
  }
  /**
   * Get user notifications
   */
  async getUserNotifications(userId, unreadOnly = false) {
    return await database_default.notification.findMany({
      where: {
        userId,
        ...unreadOnly && { isRead: false }
      },
      orderBy: {
        createdAt: "desc"
      }
    });
  }
};
var notificationService = new NotificationService();

// src/services/letter.service.ts
import path3 from "path";

// src/config/multer.ts
import multer from "multer";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import fs from "fs";
var uploadsDir = path.join(process.cwd(), "uploads");
var previewsDir = path.join(uploadsDir, "previews");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(previewsDir)) {
  fs.mkdirSync(previewsDir, { recursive: true });
}
var storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});
var fileFilter = (req, file, cb) => {
  const allowedMimes = [
    "application/pdf",
    "image/jpeg",
    "image/jpg",
    "image/png",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    // DOCX
    "application/msword"
    // DOC
  ];
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file type. Only PDF, JPG, PNG, and DOCX files are allowed."));
  }
};
var upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024
    // 10MB
  }
});
var UPLOADS_DIR = uploadsDir;
var PREVIEWS_DIR = previewsDir;

// src/utils/filePreview.ts
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import path2 from "path";
import { v4 as uuidv42 } from "uuid";
async function generateImageThumbnail(imagePath) {
  try {
    const thumbnailName = `thumb_${uuidv42()}.jpg`;
    const thumbnailPath = path2.join(PREVIEWS_DIR, thumbnailName);
    await sharp(imagePath).resize(300, 300, {
      fit: "inside",
      withoutEnlargement: true
    }).jpeg({ quality: 80 }).toFile(thumbnailPath);
    return `previews/${thumbnailName}`;
  } catch (error) {
    console.error("Error generating image thumbnail:", error);
    return null;
  }
}
function getRelativePath(fullPath, uploadsDir2) {
  return path2.relative(uploadsDir2, fullPath).replace(/\\/g, "/");
}

// src/services/letter.service.ts
var LetterService = class {
  /**
   * Generate internal letter number
   */
  async generateLetterNumber(type) {
    const year = (/* @__PURE__ */ new Date()).getFullYear();
    const prefix = type === "masuk" ? "SM" : "SK";
    const count = await database_default.letter.count({
      where: {
        type,
        createdAt: {
          gte: /* @__PURE__ */ new Date(`${year}-01-01`),
          lt: /* @__PURE__ */ new Date(`${year + 1}-01-01`)
        }
      }
    });
    const number = String(count + 1).padStart(4, "0");
    return `${prefix}/${number}/${year}`;
  }
  /**
   * Create letter with relations and attachments
   */
  async createLetter(letterData, invitationData, actionItemData, files) {
    const internalNumber = await this.generateLetterNumber(letterData.type);
    const result = await database_default.$transaction(async (tx) => {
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
          serialNumber: letterData.serialNumber || null
        }
      });
      if (invitationData && letterData.isInvitation) {
        await tx.invitation.create({
          data: {
            letterId: letter.id,
            eventDate: new Date(invitationData.eventDate),
            eventTime: invitationData.eventTime || null,
            location: invitationData.location,
            notes: invitationData.notes || null
          }
        });
      }
      if (actionItemData && letterData.isActionItem) {
        await tx.actionItem.create({
          data: {
            letterId: letter.id,
            dueDate: new Date(actionItemData.dueDate)
          }
        });
      }
      if (files && files.length > 0) {
        for (const file of files) {
          const fileRelativePath = getRelativePath(file.path, UPLOADS_DIR);
          let previewPath = null;
          if (file.mimetype.startsWith("image/")) {
            previewPath = await generateImageThumbnail(file.path);
          }
          await tx.attachment.create({
            data: {
              letterId: letter.id,
              originalName: file.originalname,
              fileName: file.filename,
              mimeType: file.mimetype,
              size: file.size,
              previewPath
            }
          });
        }
      }
      return letter;
    });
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
  async getLetters(query) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;
    const where = {};
    if (query.type) {
      where.type = query.type;
    }
    if (query.nature) {
      where.nature = query.nature;
    }
    if (query.search) {
      where.OR = [
        { letterNumber: { contains: query.search, mode: "insensitive" } },
        { summary: { contains: query.search, mode: "insensitive" } },
        { from: { contains: query.search, mode: "insensitive" } },
        { to: { contains: query.search, mode: "insensitive" } }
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
      database_default.letter.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: "desc"
        },
        include: {
          invitation: true,
          actionItem: true,
          attachments: {
            select: {
              id: true,
              originalName: true,
              mimeType: true,
              size: true
            }
          }
        }
      }),
      database_default.letter.count({ where })
    ]);
    return {
      letters,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    };
  }
  /**
   * Get single letter by ID with all relations
   */
  async getLetterById(id) {
    const letter = await database_default.letter.findUnique({
      where: { id },
      include: {
        invitation: true,
        actionItem: true,
        attachments: true
      }
    });
    if (!letter) {
      throw new AppError("Letter not found", 404);
    }
    return letter;
  }
  /**
   * Update letter
   */
  async updateLetter(id, letterData, invitationData, actionItemData, files) {
    const existing = await this.getLetterById(id);
    return await database_default.$transaction(async (tx) => {
      const letter = await tx.letter.update({
        where: { id },
        data: {
          ...letterData.letterNumber && { letterNumber: letterData.letterNumber },
          ...letterData.letterDate && { letterDate: new Date(letterData.letterDate) },
          ...letterData.dateReceived !== void 0 && { dateReceived: letterData.dateReceived ? new Date(letterData.dateReceived) : null },
          ...letterData.dateCreated !== void 0 && { dateCreated: letterData.dateCreated ? new Date(letterData.dateCreated) : null },
          ...letterData.nature && { nature: letterData.nature },
          ...letterData.summary && { summary: letterData.summary },
          ...letterData.from && { from: letterData.from },
          ...letterData.to && { to: letterData.to },
          ...letterData.handler && { handler: letterData.handler },
          ...letterData.note !== void 0 && { note: letterData.note },
          ...letterData.disposition !== void 0 && { disposition: letterData.disposition },
          ...letterData.securityClass !== void 0 && { securityClass: letterData.securityClass },
          ...letterData.classificationCode !== void 0 && { classificationCode: letterData.classificationCode },
          ...letterData.serialNumber !== void 0 && { serialNumber: letterData.serialNumber }
        }
      });
      if (letterData.isInvitation === false) {
        await tx.invitation.deleteMany({ where: { letterId: id } });
      } else if (invitationData && letterData.isInvitation) {
        await tx.invitation.upsert({
          where: { letterId: id },
          create: {
            letterId: id,
            eventDate: new Date(invitationData.eventDate),
            eventTime: invitationData.eventTime || null,
            location: invitationData.location,
            notes: invitationData.notes || null
          },
          update: {
            eventDate: new Date(invitationData.eventDate),
            eventTime: invitationData.eventTime || null,
            location: invitationData.location,
            notes: invitationData.notes || null
          }
        });
      }
      if (letterData.isActionItem === false) {
        await tx.actionItem.deleteMany({ where: { letterId: id } });
      } else if (actionItemData && letterData.isActionItem) {
        await tx.actionItem.upsert({
          where: { letterId: id },
          create: {
            letterId: id,
            dueDate: new Date(actionItemData.dueDate)
          },
          update: {
            dueDate: new Date(actionItemData.dueDate)
          }
        });
      }
      if (files && files.length > 0) {
        await tx.attachment.deleteMany({
          where: { letterId: id }
        });
        for (const file of files) {
          const fileRelativePath = getRelativePath(file.path, UPLOADS_DIR);
          let previewPath = null;
          if (file.mimetype.startsWith("image/")) {
            previewPath = await generateImageThumbnail(file.path);
          }
          await tx.attachment.create({
            data: {
              letterId: letter.id,
              originalName: file.originalname,
              fileName: file.filename,
              mimeType: file.mimetype,
              size: file.size,
              previewPath
            }
          });
        }
      }
      return letter;
    });
  }
  /**
   * Delete letter
   */
  async deleteLetter(id) {
    const letter = await this.getLetterById(id);
    return await database_default.letter.delete({
      where: { id }
    });
  }
  /**
   * Get attachment file path
   */
  async getAttachmentPath(letterId, attachmentId) {
    const attachment = await database_default.attachment.findFirst({
      where: {
        id: attachmentId,
        letterId
      }
    });
    if (!attachment) {
      throw new AppError("Attachment not found", 404);
    }
    return path3.join(UPLOADS_DIR, attachment.fileName);
  }
  /**
   * Get monthly statistics for a specific year
   */
  async getMonthlyStats(year) {
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year + 1, 0, 1);
    const letters = await database_default.letter.findMany({
      where: {
        letterDate: {
          gte: startDate,
          lt: endDate
        }
      },
      select: {
        type: true,
        letterDate: true,
        invitation: {
          select: { id: true }
        }
      }
    });
    const monthlyData = Array.from({ length: 12 }, (_, i) => ({
      month: new Date(year, i).toLocaleString("id-ID", { month: "short" }),
      masuk: 0,
      undangan: 0,
      keluar: 0
    }));
    letters.forEach((letter) => {
      const month = new Date(letter.letterDate).getMonth();
      if (letter.type === "masuk") {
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
    const today = /* @__PURE__ */ new Date();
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
      database_default.letter.count({ where: { type: "masuk" } }),
      // 2. Incoming Today
      database_default.letter.count({
        where: {
          type: "masuk",
          createdAt: { gte: today }
        }
      }),
      // 3. Total Outgoing
      database_default.letter.count({ where: { type: "keluar" } }),
      // 4. Outgoing Today
      database_default.letter.count({
        where: {
          type: "keluar",
          createdAt: { gte: today }
        }
      }),
      // 5. Pending Actions (Action items linked to letters)
      database_default.actionItem.count({
        where: {
          // You might want to filter by status if you had one, 
          // essentially counting all action items for now or checks dueDate
          dueDate: { gte: today },
          isCompleted: false
        }
      }),
      // 6. Recent Letters
      database_default.letter.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
          invitation: true,
          actionItem: true
        }
      }),
      // 7. Upcoming Agenda (Invitations)
      database_default.invitation.findMany({
        where: {
          eventDate: {
            gte: today,
            lte: nextWeek
          }
        },
        orderBy: { eventDate: "asc" },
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
  async completeActionItem(letterId) {
    const actionItem = await database_default.actionItem.findUnique({
      where: { letterId }
    });
    if (!actionItem) {
      throw new AppError("Action item not found", 404);
    }
    return await database_default.actionItem.update({
      where: { id: actionItem.id },
      data: {
        isCompleted: true,
        completedAt: /* @__PURE__ */ new Date()
      }
    });
  }
};
var letterService = new LetterService();

// src/validation/letter.validation.ts
import { z as z2 } from "zod";
var createLetterSchema = z2.object({
  type: z2.enum(["masuk", "keluar"]),
  letterNumber: z2.string().min(1).max(100),
  letterDate: z2.string().datetime().or(z2.string().transform((str) => new Date(str).toISOString())),
  dateReceived: z2.string().datetime().optional().or(z2.string().transform((str) => str ? new Date(str).toISOString() : null)),
  dateCreated: z2.string().datetime().optional().or(z2.string().transform((str) => str ? new Date(str).toISOString() : null)),
  nature: z2.string().min(1).max(30),
  // Biasa, Segera, Penting, Rahasia
  summary: z2.string().min(1).max(500),
  from: z2.string().min(1).max(200),
  to: z2.string().min(1).max(200),
  handler: z2.string().min(1).max(100),
  note: z2.string().max(100).optional(),
  disposition: z2.string().max(500).optional(),
  // Only for incoming
  securityClass: z2.string().max(50).optional(),
  // Only for outgoing
  classificationCode: z2.string().max(50).optional(),
  // Only for outgoing
  serialNumber: z2.string().max(50).optional(),
  // Only for outgoing
  // Checkbox flags
  isInvitation: z2.boolean().optional(),
  isActionItem: z2.boolean().optional()
});
var invitationSchema = z2.object({
  eventDate: z2.string().datetime().or(z2.string().transform((str) => new Date(str).toISOString())),
  eventTime: z2.string().max(20).optional(),
  location: z2.string().min(1).max(200),
  notes: z2.string().max(500).optional()
});
var actionItemSchema = z2.object({
  dueDate: z2.string().datetime().or(z2.string().transform((str) => new Date(str).toISOString()))
});
var createLetterWithRelationsSchema = z2.object({
  letter: createLetterSchema,
  invitation: invitationSchema.optional(),
  actionItem: actionItemSchema.optional()
});
var updateLetterSchema = createLetterSchema.partial();
var listLettersQuerySchema = z2.object({
  type: z2.enum(["masuk", "keluar"]).optional(),
  page: z2.string().transform(Number).optional(),
  limit: z2.string().transform(Number).optional(),
  search: z2.string().optional(),
  nature: z2.string().optional(),
  dateFrom: z2.string().optional(),
  dateTo: z2.string().optional()
});

// src/controllers/letter.controller.ts
import { z as z3 } from "zod";
var LetterController = class {
  /**
   * POST /api/letters
   * Create new letter with optional invitation, action item, and attachments
   */
  async createLetter(req, res, next) {
    try {
      const letterData = req.body.letter ? JSON.parse(req.body.letter) : req.body;
      const invitationData = req.body.invitation ? JSON.parse(req.body.invitation) : void 0;
      const actionItemData = req.body.actionItem ? JSON.parse(req.body.actionItem) : void 0;
      const user = req.user;
      if (user && user.name) {
        letterData.handler = user.name;
      }
      const validatedLetter = createLetterSchema.parse(letterData);
      const validatedInvitation = invitationData ? invitationSchema.parse(invitationData) : void 0;
      const validatedActionItem = actionItemData ? actionItemSchema.parse(actionItemData) : void 0;
      const files = req.files;
      const letter = await letterService.createLetter(
        validatedLetter,
        validatedInvitation,
        validatedActionItem,
        files
      );
      res.status(201).json({
        success: true,
        message: "Letter created successfully",
        data: { letter }
      });
    } catch (error) {
      if (error instanceof z3.ZodError) {
        next(new AppError("Invalid input data: " + JSON.stringify(error.issues), 400));
      } else {
        next(error);
      }
    }
  }
  /**
   * GET /api/letters
   * List letters with pagination and filtering
   */
  async getLetters(req, res, next) {
    try {
      const query = listLettersQuerySchema.parse(req.query);
      const result = await letterService.getLetters(query);
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      if (error instanceof z3.ZodError) {
        next(new AppError("Invalid query parameters", 400));
      } else {
        next(error);
      }
    }
  }
  /**
   * GET /api/letters/:id
   * Get letter detail with all relations
   */
  async getLetterById(req, res, next) {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new AppError("Invalid letter ID", 400);
      }
      const letter = await letterService.getLetterById(id);
      res.json({
        success: true,
        data: { letter }
      });
    } catch (error) {
      next(error);
    }
  }
  /**
   * PUT /api/letters/:id
   * Update letter
   */
  async updateLetter(req, res, next) {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new AppError("Invalid letter ID", 400);
      }
      const letterData = req.body.letter ? JSON.parse(req.body.letter) : req.body;
      const invitationData = req.body.invitation ? JSON.parse(req.body.invitation) : void 0;
      const actionItemData = req.body.actionItem ? JSON.parse(req.body.actionItem) : void 0;
      const validatedLetter = updateLetterSchema.parse(letterData);
      const validatedInvitation = invitationData ? invitationSchema.parse(invitationData) : void 0;
      const validatedActionItem = actionItemData ? actionItemSchema.parse(actionItemData) : void 0;
      const files = req.files;
      const letter = await letterService.updateLetter(
        id,
        validatedLetter,
        validatedInvitation,
        validatedActionItem,
        files
      );
      res.json({
        success: true,
        message: "Letter updated successfully",
        data: { letter }
      });
    } catch (error) {
      if (error instanceof z3.ZodError) {
        next(new AppError("Invalid input data: " + JSON.stringify(error.issues), 400));
      } else {
        next(error);
      }
    }
  }
  /**
   * DELETE /api/letters/:id
   * Delete letter
   */
  async deleteLetter(req, res, next) {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new AppError("Invalid letter ID", 400);
      }
      await letterService.deleteLetter(id);
      res.json({
        success: true,
        message: "Letter deleted successfully"
      });
    } catch (error) {
      next(error);
    }
  }
  /**
   * GET /api/letters/dashboard/stats
   * Get dashboard statistics
   */
  async getDashboardStats(req, res, next) {
    try {
      const stats = await letterService.getDashboardStats();
      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      next(error);
    }
  }
  /**
   * GET /api/letters/stats/monthly
   * Get monthly statistics
   */
  async getMonthlyStats(req, res, next) {
    try {
      const year = req.query.year ? parseInt(req.query.year) : (/* @__PURE__ */ new Date()).getFullYear();
      const stats = await letterService.getMonthlyStats(year);
      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      next(error);
    }
  }
  /**
   * GET /api/letters/:id/download/:attachmentId
   * Download attachment
   */
  async downloadAttachment(req, res, next) {
    try {
      const letterId = parseInt(req.params.id);
      const attachmentId = parseInt(req.params.attachmentId);
      if (isNaN(letterId) || isNaN(attachmentId)) {
        throw new AppError("Invalid IDs", 400);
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
  async completeActionItem(req, res, next) {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new AppError("Invalid letter ID", 400);
      }
      await letterService.completeActionItem(id);
      res.json({
        success: true,
        message: "Action item marked as completed"
      });
    } catch (error) {
      next(error);
    }
  }
};
var letterController = new LetterController();

// src/routes/letter.routes.ts
var router2 = Router2();
router2.use(authenticate);
router2.post("/", authorize(["ADMIN", "SEKRE"]), upload.array("files", 10), letterController.createLetter.bind(letterController));
router2.get("/", letterController.getLetters.bind(letterController));
router2.get("/dashboard/stats", letterController.getDashboardStats.bind(letterController));
router2.get("/stats/monthly", letterController.getMonthlyStats.bind(letterController));
router2.get("/:id", letterController.getLetterById.bind(letterController));
router2.put("/:id", authorize(["ADMIN", "SEKRE"]), upload.array("files", 10), letterController.updateLetter.bind(letterController));
router2.delete("/:id", authorize(["ADMIN", "SEKRE"]), letterController.deleteLetter.bind(letterController));
router2.get("/:id/download/:attachmentId", letterController.downloadAttachment.bind(letterController));
router2.post("/:id/complete-action", authorize(["ADMIN", "SEKRE", "STAF"]), letterController.completeActionItem.bind(letterController));
var letter_routes_default = router2;

// src/routes/notification.routes.ts
import { Router as Router3 } from "express";

// src/controllers/notification.controller.ts
var getUserNotifications = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) throw new AppError("User not authenticated", 401);
    const notifications = await notificationService.getUserNotifications(userId);
    res.json({
      status: "success",
      data: notifications
    });
  } catch (error) {
    next(error);
  }
};
var markAsRead = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const notificationId = parseInt(req.params.id);
    if (!userId) throw new AppError("User not authenticated", 401);
    await notificationService.markAsRead(notificationId, userId);
    res.json({
      status: "success",
      message: "Notification marked as read"
    });
  } catch (error) {
    next(error);
  }
};
var markAllAsRead = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) throw new AppError("User not authenticated", 401);
    await notificationService.markAllAsRead(userId);
    res.json({
      status: "success",
      message: "All notifications marked as read"
    });
  } catch (error) {
    next(error);
  }
};
var countUnread = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) throw new AppError("User not authenticated", 401);
    const count = await notificationService.countUnread(userId);
    res.json({
      status: "success",
      data: { count }
    });
  } catch (error) {
    next(error);
  }
};

// src/routes/notification.routes.ts
var router3 = Router3();
router3.use(authenticate);
router3.get("/", getUserNotifications);
router3.get("/unread-count", countUnread);
router3.patch("/:id/read", markAsRead);
router3.patch("/read-all", markAllAsRead);
var notification_routes_default = router3;

// src/routes/calendar.routes.ts
import { Router as Router4 } from "express";

// src/controllers/calendar.controller.ts
var getCalendarEvents = async (req, res, next) => {
  try {
    const { start, end } = req.query;
    if (!start || !end) {
    }
    const startDate = start ? new Date(start) : new Date((/* @__PURE__ */ new Date()).getFullYear(), (/* @__PURE__ */ new Date()).getMonth(), 1);
    const endDate = end ? new Date(end) : new Date((/* @__PURE__ */ new Date()).getFullYear(), (/* @__PURE__ */ new Date()).getMonth() + 1, 0);
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      throw new AppError("Invalid date parameters", 400);
    }
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    const diffDays = Math.ceil(diffTime / (1e3 * 60 * 60 * 24));
    if (diffDays > 365) {
      throw new AppError("Range request too large (max 365 days)", 400);
    }
    const invitations = await database_default.invitation.findMany({
      where: {
        eventDate: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        letter: {
          select: { letterNumber: true, summary: true }
        }
      }
    });
    const actionItems = await database_default.actionItem.findMany({
      where: {
        dueDate: {
          gte: startDate,
          lte: endDate
        },
        isCompleted: false
        // Only show pending actions
      },
      include: {
        letter: {
          select: { letterNumber: true, summary: true }
        }
      }
    });
    const events = [];
    invitations.forEach((inv) => {
      const date = new Date(inv.eventDate);
      let allDay = true;
      let endDate2 = new Date(date);
      if (inv.eventTime) {
        const timeMatch = inv.eventTime.match(/(\d{1,2})[:.](\d{2})/);
        if (timeMatch) {
          const hours = parseInt(timeMatch[1], 10);
          const minutes = parseInt(timeMatch[2], 10);
          if (!isNaN(hours) && !isNaN(minutes)) {
            date.setHours(hours, minutes, 0, 0);
            endDate2 = new Date(date);
            allDay = false;
          }
        }
      }
      events.push({
        id: `INV-${inv.id}`,
        title: `AGENDA: ${inv.letter.summary || inv.letter.letterNumber}`,
        start: date,
        end: endDate2,
        allDay,
        color: "#2563eb",
        // Blue-600
        resourceId: inv.letterId,
        eventType: "INVITATION",
        extendedProps: {
          location: inv.location,
          time: inv.eventTime
        }
      });
    });
    actionItems.forEach((action) => {
      const date = new Date(action.dueDate);
      events.push({
        id: `ACT-${action.id}`,
        title: `TINDAKAN: ${action.letter.summary || action.letter.letterNumber}`,
        start: date,
        end: date,
        allDay: true,
        color: "#dc2626",
        // Red-600
        resourceId: action.letterId,
        eventType: "ACTION"
      });
    });
    res.json({
      status: "success",
      data: events
    });
  } catch (error) {
    next(error);
  }
};

// src/routes/calendar.routes.ts
var router4 = Router4();
router4.use(authenticate);
router4.get("/events", getCalendarEvents);
var calendar_routes_default = router4;

// src/routes/user.routes.ts
import { Router as Router5 } from "express";

// src/controllers/user.controller.ts
import bcrypt2 from "bcrypt";
var UserController = class {
  /**
   * GET /api/users
   * List all users
   */
  async getUsers(req, res, next) {
    try {
      const users = await database_default.user.findMany({
        select: {
          id: true,
          username: true,
          name: true,
          role: true,
          createdAt: true
        },
        orderBy: {
          createdAt: "desc"
        }
      });
      res.json({
        success: true,
        data: users
      });
    } catch (error) {
      next(error);
    }
  }
  /**
   * POST /api/users
   * Create new user (Admin only)
   */
  async createUser(req, res, next) {
    try {
      const { username, password, name, role } = req.body;
      if (!username || !password || !name) {
        throw new AppError("Username, password, and name are required", 400);
      }
      const existing = await database_default.user.findUnique({
        where: { username }
      });
      if (existing) {
        throw new AppError("Username already exists", 409);
      }
      const hashedPassword = await bcrypt2.hash(password, 10);
      const user = await database_default.user.create({
        data: {
          username,
          password: hashedPassword,
          name,
          role: role || "STAF"
          // Default to STAF if not provided
        },
        select: {
          id: true,
          username: true,
          name: true,
          role: true,
          createdAt: true
        }
      });
      res.status(201).json({
        success: true,
        message: "User created successfully",
        data: user
      });
    } catch (error) {
      next(error);
    }
  }
  /**
   * PUT /api/users/:id
   * Update user details (including Role)
   */
  async updateUser(req, res, next) {
    try {
      const id = parseInt(req.params.id);
      const { name, role, password } = req.body;
      if (isNaN(id)) {
        throw new AppError("Invalid user ID", 400);
      }
      const updateData = {};
      if (name) updateData.name = name;
      if (role) updateData.role = role;
      if (password) {
        updateData.password = await bcrypt2.hash(password, 10);
      }
      const user = await database_default.user.update({
        where: { id },
        data: updateData,
        select: {
          id: true,
          username: true,
          name: true,
          role: true
        }
      });
      res.json({
        success: true,
        message: "User updated successfully",
        data: user
      });
    } catch (error) {
      next(error);
    }
  }
  /**
   * DELETE /api/users/:id
   * Delete a user
   */
  async deleteUser(req, res, next) {
    try {
      const id = parseInt(req.params.id);
      await database_default.user.delete({
        where: { id }
      });
      res.json({
        success: true,
        message: "User deleted successfully"
      });
    } catch (error) {
      next(error);
    }
  }
};
var userController = new UserController();

// src/routes/user.routes.ts
var router5 = Router5();
router5.use(authenticate, authorize(["ADMIN"]));
router5.get("/", userController.getUsers);
router5.post("/", userController.createUser);
router5.put("/:id", userController.updateUser);
router5.delete("/:id", userController.deleteUser);
var user_routes_default = router5;

// src/utils/cron.ts
import cron from "node-cron";
var initCronJobs = () => {
  cron.schedule("0 0 * * *", async () => {
    console.log("Running daily cron job for reminders...");
    try {
      await checkUpcomingEvents();
    } catch (error) {
      console.error("Error in checkUpcomingEvents:", error);
    }
    try {
      await checkActionItems();
    } catch (error) {
      console.error("Error in checkActionItems:", error);
    }
    try {
      await autoCompleteOverdueActions();
    } catch (error) {
      console.error("Error in autoCompleteOverdueActions:", error);
    }
  });
};
var checkUpcomingEvents = async () => {
  const reminders = [7, 3, 1];
  const today = /* @__PURE__ */ new Date();
  today.setHours(0, 0, 0, 0);
  for (const days of reminders) {
    const targetDate = new Date(today);
    targetDate.setDate(today.getDate() + days);
    const nextDay = new Date(targetDate);
    nextDay.setDate(targetDate.getDate() + 1);
    const upcomingInvitations = await database_default.invitation.findMany({
      where: {
        eventDate: {
          gte: targetDate,
          lt: nextDay
        }
      }
    });
    for (const invitation of upcomingInvitations) {
      try {
        const type = `AGENDA_H${days}`;
        const existing = await database_default.notification.findFirst({
          where: {
            type,
            entityId: invitation.letterId,
            entityType: "INVITATION",
            createdAt: {
              gte: new Date((/* @__PURE__ */ new Date()).getTime() - 24 * 60 * 60 * 1e3)
            }
          }
        });
        if (!existing) {
          console.log(`Sending ${type} for Invitation ${invitation.id} (Letter ${invitation.letterId})`);
          await notificationService.notifyUpcomingEvent(invitation.letterId, invitation.eventDate, invitation.location, days);
        }
      } catch (innerError) {
        console.error(`Error processing reminder for Invitation ${invitation.id}:`, innerError);
      }
    }
  }
};
var checkActionItems = async () => {
  const reminders = [7, 3, 1];
  const today = /* @__PURE__ */ new Date();
  today.setHours(0, 0, 0, 0);
  for (const days of reminders) {
    const targetDate = new Date(today);
    targetDate.setDate(today.getDate() + days);
    const nextDay = new Date(targetDate);
    nextDay.setDate(targetDate.getDate() + 1);
    const upcomingActions = await database_default.actionItem.findMany({
      where: {
        dueDate: {
          gte: targetDate,
          lt: nextDay
        },
        isCompleted: false
      }
    });
    for (const action of upcomingActions) {
      try {
        const type = `ACTION_H${days}`;
        const existing = await database_default.notification.findFirst({
          where: {
            type,
            entityId: action.letterId,
            entityType: "ACTION_ITEM",
            createdAt: {
              gte: new Date((/* @__PURE__ */ new Date()).getTime() - 24 * 60 * 60 * 1e3)
            }
          }
        });
        if (!existing) {
          console.log(`Sending ${type} for ActionItem ${action.id} (Letter ${action.letterId})`);
          await notificationService.notifyActionDue(action.letterId, action.dueDate, days);
        }
      } catch (innerError) {
        console.error(`Error processing reminder for ActionItem ${action.id}:`, innerError);
      }
    }
  }
};
var autoCompleteOverdueActions = async () => {
  const today = /* @__PURE__ */ new Date();
  today.setHours(0, 0, 0, 0);
  console.log("Checking for overdue action items to auto-complete...");
  const result = await database_default.actionItem.updateMany({
    where: {
      dueDate: {
        lt: today
      },
      isCompleted: false
    },
    data: {
      isCompleted: true,
      completedAt: /* @__PURE__ */ new Date()
    }
  });
  if (result.count > 0) {
    console.log(`Auto-completed ${result.count} overdue action items.`);
  }
};

// src/index.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path4.dirname(__filename);
dotenv.config();
var app = express();
var PORT = process.env.PORT || 5e3;
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true
}));
app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
var PgStore = connectPgSimple(session);
var pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL
});
app.use(cookieParser());
app.use(session({
  store: new PgStore({
    pool,
    tableName: "session",
    createTableIfMissing: false
    // We created it manually via Prisma
  }),
  secret: process.env.SESSION_SECRET || "super-secret-key-change-in-prod",
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
    // Needed for navigation between pages
    maxAge: 15 * 60 * 60 * 1e3
    // Default 15 hours, overridden in login
  },
  name: "sid"
  // Session ID cookie name
}));
app.use("/uploads", express.static(path4.join(__dirname, "../uploads")));
app.use("/api/auth", auth_routes_default);
app.use("/api/letters", letter_routes_default);
app.use("/api/notifications", notification_routes_default);
app.use("/api/calendar", calendar_routes_default);
app.use("/api/users", user_routes_default);
app.get("/health", (req, res) => {
  res.json({ status: "OK", timestamp: (/* @__PURE__ */ new Date()).toISOString() });
});
initCronJobs();
app.use(errorHandler);
app.listen(PORT, () => {
  console.log(`\u{1F680} Server running on port ${PORT}`);
  console.log(`\u{1F4DD} Environment: ${process.env.NODE_ENV || "development"}`);
});
