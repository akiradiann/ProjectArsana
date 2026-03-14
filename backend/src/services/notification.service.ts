import prisma from '../config/database.js';

export class NotificationService {
  /**
   * Create notification for specific user
   */
  async createNotification(data: {
    userId: number;
    title: string;
    message: string;
    type: string;
    entityId: number;
    entityType: string;
  }) {
    return await prisma.notification.create({
      data,
    });
  }

  /**
   * Create notifications for all users (broadcast)
   */
  async createNotificationForAllUsers(data: {
    title: string;
    message: string;
    type: string;
    entityId: number;
    entityType: string;
  }) {
    const users = await prisma.user.findMany({
      select: { id: true },
    });

    const notifications = users.map((user) => ({
      userId: user.id,
      ...data,
    }));

    return await prisma.notification.createMany({
      data: notifications,
    });
  }

  /**
   * Notify all users about new letter
   */
  async notifyNewLetter(letterId: number, letterType: string, letterNumber: string) {
    const title = letterType === 'masuk' ? 'Surat Masuk Baru' : 'Surat Keluar Baru';
    const message = `Surat baru telah ditambahkan: ${letterNumber}`;

    return await this.createNotificationForAllUsers({
      title,
      message,
      type: 'NEW_LETTER',
      entityId: letterId,
      entityType: 'LETTER',
    });
  }

  /**
   * Notify about upcoming invitation event (H-7)
   */
  /**
   * Notify about upcoming invitation event
   */
  async notifyUpcomingEvent(invitationId: number, eventDate: Date, location: string, daysResulting: number) {
    const title = `Pengingat Agenda (H-${daysResulting})`;
    const message = `Agenda akan berlangsung ${daysResulting === 1 ? 'besok' : `dalam ${daysResulting} hari`} (${eventDate.toLocaleDateString('id-ID')}) di ${location}`;

    return await this.createNotificationForAllUsers({
      title,
      message,
      type: `AGENDA_H${daysResulting}`,
      entityId: invitationId,
      entityType: 'INVITATION',
    });
  }

  /**
   * Notify about action item due soon
   */
  async notifyActionDue(actionItemId: number, dueDate: Date, daysRemaining: number) {
    const title = `Pengingat Tindakan (H-${daysRemaining})`;
    const message = `Tindakan harus diselesaikan ${daysRemaining === 1 ? 'besok' : `dalam ${daysRemaining} hari`} (${dueDate.toLocaleDateString('id-ID')})`;

    return await this.createNotificationForAllUsers({
      title,
      message,
      type: `ACTION_H${daysRemaining}`,
      entityId: actionItemId,
      entityType: 'ACTION_ITEM',
    });
  }

  /**
   * Mark all notifications as read for user
   */
  async markAllAsRead(userId: number) {
    return await prisma.notification.updateMany({
      where: {
        userId,
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  }

  /**
   * Count unread notifications
   */
  async countUnread(userId: number) {
    return await prisma.notification.count({
      where: {
        userId,
        isRead: false,
      },
    });
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: number, userId: number) {
    return await prisma.notification.updateMany({
      where: {
        id: notificationId,
        userId,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  }

  /**
   * Get user notifications
   */
  async getUserNotifications(userId: number, unreadOnly = false) {
    return await prisma.notification.findMany({
      where: {
        userId,
        ...(unreadOnly && { isRead: false }),
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}

export const notificationService = new NotificationService();
