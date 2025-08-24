import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { NotificationService } from '../notification.service';
import { ReminderFrequency, ReminderStatus } from '../../types/models';
import { afterEach } from 'node:test';

// Mock the Notification API
const mockNotification = {
  close: vi.fn(),
  onclick: null,
};

const mockNotificationConstructor = vi.fn(() => mockNotification);

// Mock global objects
Object.defineProperty(globalThis, 'Notification', {
  value: mockNotificationConstructor,
  writable: true,
  configurable: true,
});

Object.defineProperty(globalThis, 'navigator', {
  value: {
    serviceWorker: {
      ready: Promise.resolve({
        getNotifications: vi.fn(() => Promise.resolve([])),
      }),
      addEventListener: vi.fn(),
    },
  },
  writable: true,
  configurable: true,
});

Object.defineProperty(globalThis, 'window', {
  value: {
    focus: vi.fn(),
    setTimeout: globalThis.setTimeout,
  },
  writable: true,
  configurable: true,
});

describe('NotificationService', () => {
  let notificationService: NotificationService;

  const mockReminder = {
    id: 'reminder-1',
    contactId: 'contact-1',
    scheduledDate: new Date('2025-01-15T09:00:00'),
    frequency: JSON.stringify(ReminderFrequency.WEEKLY),
    status: ReminderStatus.PENDING,
    customFrequencyDays: null,
    createdAt: new Date('2024-01-01'),
    completedAt: null,
    skippedAt: null,
    contact: {
      id: 'contact-1',
      name: 'John Doe',
      email: 'john@example.com',
      phone: '+1234567890',
      groups: [],
      notes: [],
      reminderFrequency: JSON.stringify(ReminderFrequency.WEEKLY),
      lastContactDate: new Date('2024-01-01'),
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Reset Notification permission
    Object.defineProperty(Notification, 'permission', {
      value: 'granted',
      writable: true,
    });

    // Reset requestPermission mock
    Notification.requestPermission = vi.fn(() => Promise.resolve('granted'));

    notificationService = NotificationService.getInstance();
  });

  describe('isNotificationSupported', () => {
    it('should return true when Notification and serviceWorker are available', () => {
      expect(notificationService.isNotificationSupported()).toBe(true);
    });
  });

  describe('getPermissionStatus', () => {
    it('should return correct permission status when granted', () => {
      const status = notificationService.getPermissionStatus();
      
      expect(status.granted).toBe(true);
      expect(status.denied).toBe(false);
      expect(status.default).toBe(false);
    });

    it('should return correct permission status when denied', () => {
      Object.defineProperty(Notification, 'permission', {
        value: 'denied',
        writable: true,
      });

      const service = new (NotificationService as any)();
      const status = service.getPermissionStatus();
      
      expect(status.granted).toBe(false);
      expect(status.denied).toBe(true);
      expect(status.default).toBe(false);
    });
  });

  describe('requestPermission', () => {
    it('should request permission and return status', async () => {
      const mockRequestPermission = vi.fn(() => Promise.resolve('granted'));
      Notification.requestPermission = mockRequestPermission;

      const result = await notificationService.requestPermission();

      expect(mockRequestPermission).toHaveBeenCalled();
      expect(result.granted).toBe(true);
    });

    it('should handle permission request failure', async () => {
      const mockRequestPermission = vi.fn(() => Promise.reject(new Error('Permission denied')));
      Notification.requestPermission = mockRequestPermission;

      await expect(notificationService.requestPermission()).rejects.toThrow(
        'Failed to request notification permission'
      );
    });
  });

  describe('showNotification', () => {
    it('should show notification when permission is granted', async () => {
      const options = {
        title: 'Test Notification',
        body: 'This is a test',
        icon: '/test-icon.png',
      };

      const result = await notificationService.showNotification(options);

      expect(mockNotificationConstructor).toHaveBeenCalledWith(
        'Test Notification',
        expect.objectContaining({
          body: 'This is a test',
          icon: '/test-icon.png',
          requireInteraction: false,
          silent: false,
        })
      );
      expect(result).toBe(mockNotification);
    });

    it('should return null when permission is not granted', async () => {
      Object.defineProperty(Notification, 'permission', {
        value: 'denied',
        writable: true,
      });

      const service = new (NotificationService as unknown)();
      const options = {
        title: 'Test Notification',
        body: 'This is a test',
      };

      const result = await service.showNotification(options);

      expect(result).toBeNull();
      expect(mockNotificationConstructor).not.toHaveBeenCalled();
    });
  });

  describe('showReminderNotification', () => {
    it('should show reminder notification with correct content', async () => {
      const result = await notificationService.showReminderNotification(mockReminder);

      expect(mockNotificationConstructor).toHaveBeenCalledWith(
        'Time to contact John Doe',
        expect.objectContaining({
          body: expect.stringContaining('john@example.com'),
          tag: 'reminder-reminder-1',
          data: expect.objectContaining({
            type: 'reminder',
            reminderId: 'reminder-1',
            contactId: 'contact-1',
          }),
          requireInteraction: true,
        })
      );
      expect(result).toBe(mockNotification);
    });

    it('should generate correct body for reminder without contact info', async () => {
      const reminderWithoutInfo = {
        ...mockReminder,
        contact: {
          ...mockReminder.contact,
          email: undefined,
          phone: undefined,
          lastContactDate: undefined,
        },
      };

      await notificationService.showReminderNotification(reminderWithoutInfo);

      expect(mockNotificationConstructor).toHaveBeenCalledWith(
        'Time to contact John Doe',
        expect.objectContaining({
          body: 'Click to view contact details and mark as contacted.',
        })
      );
    });
  });

  describe('testNotification', () => {
    it('should show test notification', async () => {
      const result = await notificationService.testNotification();

      expect(mockNotificationConstructor).toHaveBeenCalledWith(
        'Keep in Touch - Test Notification',
        expect.objectContaining({
          body: 'Notifications are working correctly! 🎉',
          tag: 'test-notification',
          data: { type: 'test' },
        })
      );
      expect(result).toBe(mockNotification);
    });
  });

  describe('scheduleNotification', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should schedule notification for future time', async () => {
      const futureTime = new Date(Date.now() + 60000); // 1 minute from now
      
      await notificationService.scheduleNotification(mockReminder, futureTime);

      // Fast-forward time
      vi.advanceTimersByTime(60000);

      expect(mockNotificationConstructor).toHaveBeenCalled();
    });

    it('should show notification immediately for past time', async () => {
      const pastTime = new Date(Date.now() - 60000); // 1 minute ago
      
      await notificationService.scheduleNotification(mockReminder, pastTime);

      expect(mockNotificationConstructor).toHaveBeenCalled();
    });
  });

  describe('getNotificationCapabilities', () => {
    it('should return correct capabilities', () => {
      const capabilities = notificationService.getNotificationCapabilities();

      expect(capabilities).toEqual({
        supported: true,
        permission: expect.objectContaining({
          granted: true,
          denied: false,
          default: false,
        }),
        maxActions: 0,
        canSchedule: true,
      });
    });
  });
});