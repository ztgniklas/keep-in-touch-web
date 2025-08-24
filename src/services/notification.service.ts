import { Reminder, Contact } from '../types/models';

export interface NotificationOptions {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: any;
  requireInteraction?: boolean;
  silent?: boolean;
}

export interface NotificationPermissionResult {
  granted: boolean;
  denied: boolean;
  default: boolean;
}

export class NotificationService {
  private static instance: NotificationService;
  private isSupported: boolean;
  private permission: NotificationPermission = 'default';

  constructor() {
    this.isSupported = 'Notification' in window && 'serviceWorker' in navigator;
    if (this.isSupported) {
      this.permission = Notification.permission;
    }
  }

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  /**
   * Check if notifications are supported in the current browser
   */
  isNotificationSupported(): boolean {
    return this.isSupported;
  }

  /**
   * Get current notification permission status
   */
  getPermissionStatus(): NotificationPermissionResult {
    return {
      granted: this.permission === 'granted',
      denied: this.permission === 'denied',
      default: this.permission === 'default',
    };
  }

  /**
   * Request notification permission from the user
   */
  async requestPermission(): Promise<NotificationPermissionResult> {
    if (!this.isSupported) {
      throw new Error('Notifications are not supported in this browser');
    }

    try {
      this.permission = await Notification.requestPermission();
      return this.getPermissionStatus();
    } catch (error) {
      console.error('Failed to request notification permission:', error);
      throw new Error('Failed to request notification permission');
    }
  }

  /**
   * Show a notification
   */
  async showNotification(options: NotificationOptions): Promise<Notification | null> {
    if (!this.isSupported) {
      console.warn('Notifications are not supported in this browser');
      return null;
    }

    if (this.permission !== 'granted') {
      console.warn('Notification permission not granted');
      return null;
    }

    try {
      const notification = new Notification(options.title, {
        body: options.body,
        icon: options.icon || '/favicon.ico',
        badge: options.badge,
        tag: options.tag,
        data: options.data,
        requireInteraction: options.requireInteraction || false,
        silent: options.silent || false,
      });

      return notification;
    } catch (error) {
      console.error('Failed to show notification:', error);
      throw new Error('Failed to show notification');
    }
  }

  /**
   * Show a reminder notification
   */
  async showReminderNotification(
    reminder: Reminder & { contact: Contact }
  ): Promise<Notification | null> {
    const options: NotificationOptions = {
      title: `Time to contact ${reminder.contact.name}`,
      body: this.generateReminderBody(reminder),
      icon: '/favicon.ico',
      tag: `reminder-${reminder.id}`,
      data: {
        type: 'reminder',
        reminderId: reminder.id,
        contactId: reminder.contact.id,
        url: `/reminders?reminder=${reminder.id}`,
      },
      requireInteraction: true,
    };

    return this.showNotification(options);
  }

  /**
   * Generate notification body text for a reminder
   */
  private generateReminderBody(reminder: Reminder & { contact: Contact }): string {
    const contact = reminder.contact;
    const parts: string[] = [];

    // Add contact info
    if (contact.email) {
      parts.push(`📧 ${contact.email}`);
    }
    if (contact.phone) {
      parts.push(`📞 ${contact.phone}`);
    }

    // Add last contact info
    if (contact.lastContactDate) {
      const daysSince = Math.floor(
        (Date.now() - contact.lastContactDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      parts.push(`Last contacted ${daysSince} days ago`);
    }

    return parts.length > 0 
      ? parts.join(' • ') 
      : 'Click to view contact details and mark as contacted.';
  }

  /**
   * Schedule a notification for a specific time
   */
  async scheduleNotification(
    reminder: Reminder & { contact: Contact },
    scheduledTime: Date
  ): Promise<void> {
    if (!this.isSupported) {
      console.warn('Notifications are not supported in this browser');
      return;
    }

    const now = new Date();
    const delay = scheduledTime.getTime() - now.getTime();

    if (delay <= 0) {
      // Show immediately if the time has passed
      await this.showReminderNotification(reminder);
      return;
    }

    // Schedule for later
    setTimeout(async () => {
      await this.showReminderNotification(reminder);
    }, delay);
  }

  /**
   * Set up notification click handling
   */
  setupNotificationHandlers(): void {
    if (!this.isSupported) {
      return;
    }

    // Handle notification clicks
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data && event.data.type === 'notification-click') {
          this.handleNotificationClick(event.data);
        }
      });
    }
  }

  /**
   * Handle notification click events
   */
  private handleNotificationClick(data: any): void {
    if (data.url) {
      // Navigate to the specified URL
      window.location.href = data.url;
    }

    // Focus the window
    if (window.focus) {
      window.focus();
    }
  }

  /**
   * Clear all notifications with a specific tag
   */
  async clearNotifications(tag: string): Promise<void> {
    if (!this.isSupported || !('serviceWorker' in navigator)) {
      return;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      const notifications = await registration.getNotifications({ tag });
      
      notifications.forEach(notification => {
        notification.close();
      });
    } catch (error) {
      console.error('Failed to clear notifications:', error);
    }
  }

  /**
   * Clear all reminder notifications
   */
  async clearReminderNotifications(): Promise<void> {
    if (!this.isSupported || !('serviceWorker' in navigator)) {
      return;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      const notifications = await registration.getNotifications();
      
      notifications
        .filter(notification => 
          notification.tag && notification.tag.startsWith('reminder-')
        )
        .forEach(notification => {
          notification.close();
        });
    } catch (error) {
      console.error('Failed to clear reminder notifications:', error);
    }
  }

  /**
   * Test notification functionality
   */
  async testNotification(): Promise<Notification | null> {
    const options: NotificationOptions = {
      title: 'Keep in Touch - Test Notification',
      body: 'Notifications are working correctly! 🎉',
      icon: '/favicon.ico',
      tag: 'test-notification',
      data: { type: 'test' },
    };

    return this.showNotification(options);
  }

  /**
   * Get notification settings and capabilities
   */
  getNotificationCapabilities(): {
    supported: boolean;
    permission: NotificationPermissionResult;
    maxActions: number;
    canSchedule: boolean;
  } {
    return {
      supported: this.isSupported,
      permission: this.getPermissionStatus(),
      maxActions: this.isSupported ? (Notification as any).maxActions || 0 : 0,
      canSchedule: this.isSupported && 'serviceWorker' in navigator,
    };
  }
}