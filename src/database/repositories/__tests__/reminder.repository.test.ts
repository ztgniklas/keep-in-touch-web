import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ReminderRepository } from '../reminder.repository';
import { prisma } from '../../index';

// Mock Prisma
vi.mock('../../index', () => ({
  prisma: {
    reminder: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
      deleteMany: vi.fn(),
    },
  },
}));

describe('ReminderRepository', () => {
  let repository: ReminderRepository;

  beforeEach(() => {
    repository = new ReminderRepository();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('create', () => {
    it('should create a reminder', async () => {
      const reminderData = {
        contactId: 'contact1',
        scheduledDate: new Date('2023-12-01'),
        frequency: 'monthly',
        status: 'PENDING',
      };

      const expectedReminder = {
        id: 'reminder1',
        ...reminderData,
        createdAt: new Date(),
        completedAt: null,
        contact: { id: 'contact1', name: 'John Doe' },
      };

      (prisma.reminder.create as any).mockResolvedValue(expectedReminder);

      const result = await repository.create(reminderData);

      expect(prisma.reminder.create).toHaveBeenCalledWith({
        data: reminderData,
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(expectedReminder);
    });
  });

  describe('findActiveReminders', () => {
    it('should find all pending reminders', async () => {
      const expectedReminders = [
        {
          id: 'reminder1',
          contactId: 'contact1',
          status: 'PENDING',
          scheduledDate: new Date('2023-12-01'),
          contact: { id: 'contact1', name: 'John Doe' },
        },
        {
          id: 'reminder2',
          contactId: 'contact2',
          status: 'PENDING',
          scheduledDate: new Date('2023-12-02'),
          contact: { id: 'contact2', name: 'Jane Doe' },
        },
      ];

      (prisma.reminder.findMany as any).mockResolvedValue(expectedReminders);

      const result = await repository.findActiveReminders();

      expect(prisma.reminder.findMany).toHaveBeenCalledWith({
        where: {
          status: 'PENDING',
        },
        orderBy: { scheduledDate: 'asc' },
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(expectedReminders);
    });
  });

  describe('findOverdueReminders', () => {
    it('should find overdue reminders', async () => {
      const now = new Date();
      const expectedReminders = [
        {
          id: 'reminder1',
          contactId: 'contact1',
          status: 'PENDING',
          scheduledDate: new Date(now.getTime() - 24 * 60 * 60 * 1000), // Yesterday
          contact: { id: 'contact1', name: 'John Doe' },
        },
      ];

      (prisma.reminder.findMany as any).mockResolvedValue(expectedReminders);

      const result = await repository.findOverdueReminders();

      expect(prisma.reminder.findMany).toHaveBeenCalledWith({
        where: {
          status: 'PENDING',
          scheduledDate: {
            lt: expect.any(Date),
          },
        },
        orderBy: { scheduledDate: 'asc' },
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(expectedReminders);
    });
  });

  describe('findUpcomingReminders', () => {
    it('should find upcoming reminders within default 7 days', async () => {
      const now = new Date();
      const expectedReminders = [
        {
          id: 'reminder1',
          contactId: 'contact1',
          status: 'PENDING',
          scheduledDate: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
          contact: { id: 'contact1', name: 'John Doe' },
        },
      ];

      (prisma.reminder.findMany as any).mockResolvedValue(expectedReminders);

      const result = await repository.findUpcomingReminders();

      expect(prisma.reminder.findMany).toHaveBeenCalledWith({
        where: {
          status: 'PENDING',
          scheduledDate: {
            gte: expect.any(Date),
            lte: expect.any(Date),
          },
        },
        orderBy: { scheduledDate: 'asc' },
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(expectedReminders);
    });

    it('should find upcoming reminders within custom days', async () => {
      const daysAhead = 14;
      const expectedReminders = [
        {
          id: 'reminder1',
          contactId: 'contact1',
          status: 'PENDING',
          scheduledDate: new Date(),
          contact: { id: 'contact1', name: 'John Doe' },
        },
      ];

      (prisma.reminder.findMany as any).mockResolvedValue(expectedReminders);

      const result = await repository.findUpcomingReminders(daysAhead);

      expect(prisma.reminder.findMany).toHaveBeenCalledWith({
        where: {
          status: 'PENDING',
          scheduledDate: {
            gte: expect.any(Date),
            lte: expect.any(Date),
          },
        },
        orderBy: { scheduledDate: 'asc' },
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(expectedReminders);
    });
  });

  describe('completeReminder', () => {
    it('should mark reminder as completed', async () => {
      const reminderId = 'reminder1';
      const expectedReminder = {
        id: reminderId,
        status: 'COMPLETED',
        completedAt: new Date(),
        contact: { id: 'contact1', name: 'John Doe' },
      };

      (prisma.reminder.update as any).mockResolvedValue(expectedReminder);

      const result = await repository.completeReminder(reminderId);

      expect(prisma.reminder.update).toHaveBeenCalledWith({
        where: { id: reminderId },
        data: {
          status: 'COMPLETED',
          completedAt: expect.any(Date),
        },
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(expectedReminder);
    });
  });

  describe('skipReminder', () => {
    it('should mark reminder as skipped', async () => {
      const reminderId = 'reminder1';
      const expectedReminder = {
        id: reminderId,
        status: 'SKIPPED',
        contact: { id: 'contact1', name: 'John Doe' },
      };

      (prisma.reminder.update as any).mockResolvedValue(expectedReminder);

      const result = await repository.skipReminder(reminderId);

      expect(prisma.reminder.update).toHaveBeenCalledWith({
        where: { id: reminderId },
        data: {
          status: 'SKIPPED',
        },
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(expectedReminder);
    });
  });

  describe('rescheduleReminder', () => {
    it('should reschedule reminder to new date', async () => {
      const reminderId = 'reminder1';
      const newDate = new Date('2023-12-15');
      const expectedReminder = {
        id: reminderId,
        scheduledDate: newDate,
        status: 'PENDING',
        contact: { id: 'contact1', name: 'John Doe' },
      };

      (prisma.reminder.update as any).mockResolvedValue(expectedReminder);

      const result = await repository.rescheduleReminder(reminderId, newDate);

      expect(prisma.reminder.update).toHaveBeenCalledWith({
        where: { id: reminderId },
        data: {
          scheduledDate: newDate,
          status: 'PENDING',
        },
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(expectedReminder);
    });
  });

  describe('deleteCompletedReminders', () => {
    it('should delete completed reminders older than default 30 days', async () => {
      const deleteResult = { count: 5 };

      (prisma.reminder.deleteMany as any).mockResolvedValue(deleteResult);

      const result = await repository.deleteCompletedReminders();

      expect(prisma.reminder.deleteMany).toHaveBeenCalledWith({
        where: {
          status: 'COMPLETED',
          completedAt: {
            lt: expect.any(Date),
          },
        },
      });
      expect(result).toBe(5);
    });

    it('should delete completed reminders older than custom days', async () => {
      const olderThanDays = 60;
      const deleteResult = { count: 3 };

      (prisma.reminder.deleteMany as any).mockResolvedValue(deleteResult);

      const result = await repository.deleteCompletedReminders(olderThanDays);

      expect(prisma.reminder.deleteMany).toHaveBeenCalledWith({
        where: {
          status: 'COMPLETED',
          completedAt: {
            lt: expect.any(Date),
          },
        },
      });
      expect(result).toBe(3);
    });
  });

  describe('search', () => {
    it('should search reminders by contact and status', async () => {
      const searchOptions = {
        contactId: 'contact1',
        status: 'PENDING' as const,
      };

      const expectedReminders = [
        {
          id: 'reminder1',
          contactId: 'contact1',
          status: 'PENDING',
          contact: { id: 'contact1', name: 'John Doe' },
        },
      ];

      (prisma.reminder.findMany as any).mockResolvedValue(expectedReminders);

      const result = await repository.search(searchOptions);

      expect(prisma.reminder.findMany).toHaveBeenCalledWith({
        where: {
          contactId: 'contact1',
          status: 'PENDING',
        },
        orderBy: { scheduledDate: 'asc' },
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(expectedReminders);
    });

    it('should search overdue reminders', async () => {
      const searchOptions = {
        overdue: true,
      };

      const expectedReminders = [
        {
          id: 'reminder1',
          status: 'PENDING',
          scheduledDate: new Date('2023-01-01'),
          contact: { id: 'contact1', name: 'John Doe' },
        },
      ];

      (prisma.reminder.findMany as any).mockResolvedValue(expectedReminders);

      const result = await repository.search(searchOptions);

      expect(prisma.reminder.findMany).toHaveBeenCalledWith({
        where: {
          scheduledDate: {
            lt: expect.any(Date),
          },
          status: 'PENDING',
        },
        orderBy: { scheduledDate: 'asc' },
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(expectedReminders);
    });

    it('should search upcoming reminders', async () => {
      const searchOptions = {
        upcoming: true,
        daysAhead: 14,
      };

      const expectedReminders = [
        {
          id: 'reminder1',
          status: 'PENDING',
          scheduledDate: new Date(),
          contact: { id: 'contact1', name: 'John Doe' },
        },
      ];

      (prisma.reminder.findMany as any).mockResolvedValue(expectedReminders);

      const result = await repository.search(searchOptions);

      expect(prisma.reminder.findMany).toHaveBeenCalledWith({
        where: {
          scheduledDate: {
            gte: expect.any(Date),
            lte: expect.any(Date),
          },
          status: 'PENDING',
        },
        orderBy: { scheduledDate: 'asc' },
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(expectedReminders);
    });
  });
});