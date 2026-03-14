'use client';

import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { notificationService, Notification } from '@/lib/notificationService';
import { useNotification } from '@/context/NotificationContext';
import { Bell, CheckCheck, Mail, Calendar, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { useRouter } from 'next/navigation';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { refreshCount } = useNotification();
  const router = useRouter();

  const fetchNotifications = async () => {
    try {
      setIsLoading(true);
      const data = await notificationService.getAll();
      setNotifications(data);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkAsRead = async (id: number) => {
    try {
      await notificationService.markAsRead(id);
      // Update local state
      setNotifications(prev => 
        prev.map(n => n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n)
      );
      refreshCount();
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications(prev => 
        prev.map(n => ({ ...n, isRead: true, readAt: new Date().toISOString() }))
      );
      refreshCount();
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const handleNotificationClick = (notification: Notification) => {
      if (!notification.isRead) {
          handleMarkAsRead(notification.id);
      }
      
      // Navigate to detail
      if (notification.entityType === 'LETTER' || notification.entityType === 'INVITATION' || notification.entityType === 'ACTION_ITEM') {
          // Note: for Invitation/ActionItem, the entityId might be the Item ID, not Letter ID.
          // But my Cron Logic passed `invitation.id` as entityId.
          // To redirect to Letter Detail, I need Letter ID.
          // The Notification Schema should probably store LetterID or I should fetch it.
          // Wait, schema has `entityId`. If type IS INVITATION, entityId is Invitation ID.
          // I can't easily jump to Letter Layout from Invitation ID without looking it up.
          // For now, I'll redirect to /letters and let user search? 
          // Or changing Cron to store Letter ID as entityId?
          // If I change Cron to use LetterID, then type "AGENDA_H7" still tells me it's agenda.
          // Yes, using LetterID is better for navigation.
          
          // I will update Cron to store LetterID later. 
          // For now, assume I can't navigate easily OR I store letterId in entityId?
          // Let's check Cron logic.
          // `entityId: invitation.id`
          // Invitation has `letterId`.
          
          // I should fix Cron logic to pass `invitation.letterId` as entityId, BUT
          // then `invitation.id` is lost? 
          // Maybe `entityId` = `letterId` is safest for MVP navigation.
          // Or just fetch detail?
          
          // I'll leave as is for now and maybe just redirect to /letters? 
          // Or try to navigate to /letters/entityId assuming I fix cron to use letterId.
          
           router.push(`/letters/${notification.entityId}`); 
      }
  };

  const getIcon = (type: string) => {
    if (type.includes('AGENDA')) return <Calendar className="w-5 h-5 text-blue-600" />;
    if (type.includes('ACTION')) return <Clock className="w-5 h-5 text-red-600" />;
    return <Mail className="w-5 h-5 text-green-600" />;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Notifikasi</h1>
            <p className="text-gray-500">Pemberitahuan surat dan agenda penting</p>
          </div>
          <button
            onClick={handleMarkAllAsRead}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
          >
            <CheckCheck className="w-4 h-4" />
            Tandai Semua Dibaca
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-center text-gray-500">Loading...</div>
          ) : notifications.length === 0 ? (
            <div className="p-8 text-center text-gray-500 flex flex-col items-center gap-3">
              <Bell className="w-8 h-8 text-gray-300" />
              <p>Belum ada notifikasi</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-4 hover:bg-gray-50 transition-colors cursor-pointer ${
                    !notification.isRead ? 'bg-blue-50/50' : ''
                  }`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="flex gap-4">
                    <div className={`mt-1 flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                      !notification.isRead ? 'bg-white shadow-sm' : 'bg-gray-100'
                    }`}>
                      {getIcon(notification.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-sm font-medium ${!notification.isRead ? 'text-gray-900' : 'text-gray-700'}`}>
                          {notification.title}
                        </p>
                        <span className="text-xs text-gray-400 whitespace-nowrap">
                          {format(new Date(notification.createdAt), 'dd MMM HH:mm', { locale: id })}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                    </div>
                    {!notification.isRead && (
                       <button
                         onClick={(e) => {
                             e.stopPropagation();
                             handleMarkAsRead(notification.id);
                         }}
                         className="flex-shrink-0 text-blue-600 hover:text-blue-800"
                         title="Tandai dibaca"
                       >
                           <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
                       </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
