import { useState, useEffect, useCallback } from 'react';
import { NotificationService } from '../services/notification.service';
import { NotificationSchedulerService } from '../services/notification-scheduler.service';
import { Reminder, Contact } from '../types/models';

export interface UseNotificationsReturn {
  isSupported: boolean;
  permission: {
    granted: boolean;
    denied: boolean;
    default: boolean;
  };
  isRequesting: boolean;
  requestPermission: () => Promise<void>;
  showTestNotification: () => Promise<void>;
  scheduleReminder: (reminder: Reminder & { contact: Contact }) => Promise<void>;
  cancelReminder: (reminderId: string) => void;
  clearAllNotifications: () => void;
  scheduledCount: number;
}

export const useNotifications = (): UseNotificationsReturn => {
  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState({
    granted: false,
    denied: false,
    default: true,
  });
  const [isRequesting, setIsRequesting] = useState(false);
  const [scheduledCount, setScheduledCount] = useState(0);

  const notificationService = NotificationService.getInstance();
  const schedulerService = NotificationSchedulerService.getInstance();

  // Initialize notification status
  useEffect(() => {
    const supported = notificationService.isNotificationSupported();
    setIsSupported(supported);

    if (supported) {
      const status = notificationService.getPermissionStatus();
      setPermission(status);
    }

    // Update scheduled count
    const updateScheduledCount = () => {
      const stats = schedulerService.getNotificationStats();
      setScheduledCount(stats.total);
    };

    updateScheduledCount();
    
    // Update count periodically
    const interval = setInterval(updateScheduledCount, 30000); // Every 30 seconds
    
    return () => clearInterval(interval);
  }, []);

  const requestPermission = useCallback(async () => {
    if (!isSupported) {
      throw new Error('Notifications are not supported');
    }

    setIsRequesting(true);
    try {
      const result = await notificationService.requestPermission();
      setPermission(result);
    } catch (error) {
      console.error('Failed to request notification permission:', error);
      throw error;
    } finally {
      setIsRequesting(false);
    }
  }, [isSupported]);

  const showTestNotification = useCallback(async () => {
    if (!permission.granted) {
      throw new Error('Notification permission not granted');
    }

    try {
      await notificationService.testNotification();
    } catch (error) {
      console.error('Failed to show test notification:', error);
      throw error;
    }
  }, [permission.granted]);

  const scheduleReminder = useCallback(async (reminder: Reminder & { contact: Contact }) => {
    if (!permission.granted) {
      console.warn('Cannot schedule notification: permission not granted');
      return;
    }

    try {
      await schedulerService.scheduleReminderNotification(reminder);
      
      // Update scheduled count
      const stats = schedulerService.getNotificationStats();
      setScheduledCount(stats.total);
    } catch (error) {
      console.error('Failed to schedule reminder notification:', error);
      throw error;
    }
  }, [permission.granted]);

  const cancelReminder = useCallback((reminderId: string) => {
    schedulerService.cancelReminderNotifications(reminderId);
    
    // Update scheduled count
    const stats = schedulerService.getNotificationStats();
    setScheduledCount(stats.total);
  }, []);

  const clearAllNotifications = useCallback(() => {
    schedulerService.clearAllNotifications();
    setScheduledCount(0);
  }, []);

  return {
    isSupported,
    permission,
    isRequesting,
    requestPermission,
    showTestNotification,
    scheduleReminder,
    cancelReminder,
    clearAllNotifications,
    scheduledCount,
  };
};