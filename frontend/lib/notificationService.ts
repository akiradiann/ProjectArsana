const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface Notification {
  id: number;
  title: string;
  message: string;
  type: string;
  entityId: number;
  entityType: string;
  isRead: boolean;
  createdAt: string;
}

class NotificationService {
  private baseUrl = `${API_BASE_URL}/api/notifications`;

  async getAll(): Promise<Notification[]> {
    const response = await fetch(this.baseUrl, {
        credentials: 'include'
    });
    if (!response.ok) throw new Error('Failed to fetch notifications');
    const data = await response.json();
    return data.data;
  }

  async getUnreadCount(): Promise<number> {
    try {
      const response = await fetch(`${this.baseUrl}/unread-count`, {
          credentials: 'include'
      });
      if (!response.ok) throw new Error(`Failed to fetch unread count: ${response.status} ${response.statusText}`);
      const data = await response.json();
      return data.data.count;
    } catch (error) {
      console.error('getUnreadCount error:', error);
      throw error;
    }
  }

  async markAsRead(id: number): Promise<void> {
    const response = await fetch(`${this.baseUrl}/${id}/read`, {
        method: 'PATCH',
        credentials: 'include'
    });
    if (!response.ok) throw new Error('Failed to mark as read');
  }

  async markAllAsRead(): Promise<void> {
    const response = await fetch(`${this.baseUrl}/read-all`, {
        method: 'PATCH',
        credentials: 'include'
    });
    if (!response.ok) throw new Error('Failed to mark all as read');
  }
}

export const notificationService = new NotificationService();
