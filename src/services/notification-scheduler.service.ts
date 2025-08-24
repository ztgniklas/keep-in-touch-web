import { NotificationService } from './notification.service';
import { ReminderService } from './reminder.service';
import { Reminder, Contact } from '../types/models';

export interface ScheduledNotification {
  id: string;
  reminderId: string;
  scheduledTime: Date;
  timeoutId?: number;
}

export class NotificationSchedulerService {
  private static instance: NotificationSchedulerService;
  private notificationService: NotificationService;
  private scheduledNotifications: Map<string, ScheduledNotification> = new Map();
  private checkInterval?: number;

  constructor() {
    this.notificationService = NotificationService.getInstance();
    this.startPeriodicCheck();
  }

  static getInstance(): NotificationSchedulerService {
    if (!NotificationSchedulerService.instance) {
      NotificationSchedulerService.instance = new NotificationSchedulerService();
    }
    return NotificationSchedulerService.instance;
  }

  /**
   * Schedule a notification for a reminder
   */
  async scheduleReminderNotification(
    reminder: Reminder & { contact: Contact }
  ): Promise<void> {
    const scheduledTime = new Date(reminder.scheduledDate);
    const now = new Date();

    // Don't schedule notifications for past reminders
    if (scheduledTime <= now) {
      return;
    }

    const notificationId = `reminder-${reminder.id}`;
    
    // Cancel existing notification if any
    this.cancelNotification(notificationId);

    const delay = scheduledTime.getTime() - now.getTime();
    
    // For notifications more than 24 hours away, we'll rely on periodic checks
    // For immediate notifications (within 24 hours), use setTimeout
    if (delay <= 24 * 60 * 60 * 1000) { // 24 hours
      const timeoutId = window.setTimeout(async () => {
        await this.sendReminderNotification(reminder);
        this.scheduledNotifications.delete(notificationId);
      }, delay);

      const scheduledNotification: ScheduledNotification = {
        id: notificationId,
        reminderId: reminder.id,
        scheduledTime,
        timeoutId,
      };

      this.scheduledNotifications.set(notificationId, scheduledNotification);
    } else {
      // For longer delays, just store the schedule info
      const scheduledNotification: ScheduledNotification = {
        id: notificationId,
        reminderId: reminder.id,
        scheduledTime,
      };

      this.scheduledNotifications.set(notificationId, scheduledNotification);
    }
  }

  /**
   * Cancel a scheduled notification
   */
  cancelNotification(notificationId: string): void {
    const scheduled = this.scheduledNotifications.get(notificationId);
    if (scheduled) {
      if (scheduled.timeoutId) {
        clearTimeout(scheduled.timeoutId);
      }
      this.scheduledNotifications.delete(notificationId);
    }
  }

  /**
   * Cancel all notifications for a specific reminder
   */
  cancelReminderNotifications(reminderId: string): void {
    const notificationId = `reminder-${reminderId}`;
    this.cancelNotification(notificationId);
  }

  /**
   * Send a reminder notification immediately
   */
  private async sendReminderNotification(
    reminder: Reminder & { contact: Contact }
  ): Promise<void> {
    try {
      const notification = await this.notificationService.showReminderNotification(reminder);
      
      if (notification) {
        // Set up click handler
        notification.onclick = () => {
          // Navigate to reminders page with the specific reminder
          window.location.href = `/reminders?reminder=${reminder.id}`;
          notification.close();
        };

        // Auto-close after 30 seconds if not interacted with
        setTimeout(() => {
          notification.close();
        }, 30000);
      }
    } catch (error) {
      console.error('Failed to send reminder notification:', error);
    }
  }

  /**
   * Reschedule notifications for updated reminders
   */
  async rescheduleReminderNotification(
    reminder: Reminder & { contact: Contact }
  ): Promise<void> {
    // Cancel existing notification
    this.cancelReminderNotifications(reminder.id);
    
    // Schedule new notification
    await this.scheduleReminderNotification(reminder);
  }

  /**
   * Schedule notifications for multiple reminders
   */
  async scheduleMultipleNotifications(
    reminders: (Reminder & { contact: Contact })[]
  ): Promise<void> {
    for (const reminder of reminders) {
      await this.scheduleReminderNotification(reminder);
    }
  }

  /**
   * Get all scheduled notifications
   */
  getScheduledNotifications(): ScheduledNotification[] {
    return Array.from(this.scheduledNotifications.values());
  }

  /**
   * Check for reminders that need notifications (periodic check)
   */
  private async checkForDueNotifications(): Promise<void> {
    const now = new Date();
    const scheduledToCheck: ScheduledNotification[] = [];

    // Find notifications that are due but don't have timeouts set
    for (const scheduled of this.scheduledNotifications.values()) {
      if (!scheduled.timeoutId && scheduled.scheduledTime <= now) {
        scheduledToCheck.push(scheduled);
      }
    }

    // Process due notifications
    for (const scheduled of scheduledToCheck) {
      try {
        // We would need to fetch the reminder data here
        // For now, we'll just remove it from the schedule
        this.scheduledNotifications.delete(scheduled.id);
      } catch (error) {
        console.error('Failed to process due notification:', error);
      }
    }

    // Reschedule notifications that are now within 24 hours
    const toReschedule: ScheduledNotification[] = [];
    for (const scheduled of this.scheduledNotifications.values()) {
      if (!scheduled.timeoutId) {
        const delay = scheduled.scheduledTime.getTime() - now.getTime();
        if (delay > 0 && delay <= 24 * 60 * 60 * 1000) {
          toReschedule.push(scheduled);
        }
      }
    }

    // Set timeouts for notifications now within 24 hours
    for (const scheduled of toReschedule) {
      const delay = scheduled.scheduledTime.getTime() - now.getTime();
      const timeoutId = window.setTimeout(async () => {
        // We would fetch and send the reminder here
        this.scheduledNotifications.delete(scheduled.id);
      }, delay);

      scheduled.timeoutId = timeoutId;
    }
  }

  /**
   * Start periodic check for due notifications
   */
  private startPeriodicCheck(): void {
    // Check every 5 minutes
    this.checkInterval = window.setInterval(() => {
      this.checkForDueNotifications();
    }, 5 * 60 * 1000);
  }

  /**
   * Stop periodic check
   */
  stopPeriodicCheck(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = undefined;
    }
  }

  /**
   * Clear all scheduled notifications
   */
  clearAllNotifications(): void {
    for (const scheduled of this.scheduledNotifications.values()) {
      if (scheduled.timeoutId) {
        clearTimeout(scheduled.timeoutId);
      }
    }
    this.scheduledNotifications.clear();
  }

  /**
   * Initialize notification scheduling for existing reminders
   */
  async initializeFromReminders(
    reminderService: ReminderService
  ): Promise<void> {
    try {
      const activeReminders = await reminderService.getActiveReminders();
      await this.scheduleMultipleNotifications(activeReminders as (Reminder & { contact: Contact })[]);
    } catch (error) {
      console.error('Failed to initialize notifications from reminders:', error);
    }
  }

  /**
   * Get notification statistics
   */
  getNotificationStats(): {
    total: number;
    withTimeouts: number;
    pending: number;
    overdue: number;
  } {
    const now = new Date();
    let withTimeouts = 0;
    let pending = 0;
    let overdue = 0;

    for (const scheduled of this.scheduledNotifications.values()) {
      if (scheduled.timeoutId) {
        withTimeouts++;
      }
      
      if (scheduled.scheduledTime > now) {
        pending++;
      } else {
        overdue++;
      }
    }

    return {
      total: this.scheduledNotifications.size,
      withTimeouts,
      pending,
      overdue,
    };
  }
}