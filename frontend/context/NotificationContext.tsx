'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { notificationService } from '../lib/notificationService';
import { useAuth } from '../components/AuthProvider';

interface NotificationContextType {
  unreadCount: number;
  refreshCount: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [unreadCount, setUnreadCount] = useState(0);
  const { user } = useAuth();

  // Manual refresh action exposed to consumers
  const refreshCount = useCallback(async () => {
    if (!user) return;
    try {
      const count = await notificationService.getUnreadCount();
      setUnreadCount(count);
    } catch (error) {
      console.error('Failed to update notification count:', error);
    }
  }, [user]);

  // Sync effect: Handles initial fetch and polling
  useEffect(() => {
    if (!user) return;

    let isMounted = true;

    const fetchInternal = async () => {
      try {
        const count = await notificationService.getUnreadCount();
        if (isMounted) {
          setUnreadCount(count);
        }
      } catch (error) {
        if (isMounted) {
          console.error('Notification polling error:', error);
        }
      }
    };

    // Initial fetch
    fetchInternal();

    // Setup polling (5 seconds)
    const intervalId = setInterval(fetchInternal, 12000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [user]);

  // Derived state: if no user, count is always 0
  const exposedCount = user ? unreadCount : 0;

  return (
    <NotificationContext.Provider value={{ unreadCount: exposedCount, refreshCount }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
}
