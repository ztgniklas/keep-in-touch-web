import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { ReminderService } from '../reminder.service';
import { ReminderRepository } from '../../database/repositories/reminder.repository';
import { ContactRepository } from '../../database/repositories/contact.repository';
import { ReminderFrequency, ReminderStatus } from '../../types/models';

// Mock the repositories
vi.mock('../../database/repositories/reminder.repository');
vi.mock('../../database/repositories/contact.repository');

describe('ReminderService', () => {
  let reminderService: ReminderService;
  let mockReminderRepository: vi.Mocked<ReminderRepository>;
  let mockContactRepository: vi.Mocked<ContactRepository>;

  const mockContact = {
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
  };

  const mockReminder = {
    id: 'reminder-1',
    contactId: 'contact-1',
    scheduledDate: new Date('2024-01-08'),
    frequency: JSON.stringify(ReminderFrequency.WEEKLY),
    status: ReminderStatus.PENDING,
    customFrequencyDays: null,
    createdAt: new Date('2024-01-01'),
    completedAt: null,
    skippedAt: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    mockReminderRepository = new ReminderRepository() as vi.Mocked<ReminderRepository>;
    mockContactRepository = new ContactRepository() as vi.Mocked<ContactRepository>;
    
    reminderService = new ReminderService(mockReminderRepository, mockContactRepository);
  });

  describe('createReminder', () => {
    it('should create a reminder with calculated scheduled date', async () => {
      const createRequest = {
        contactId: 'contact-1',
        frequency: ReminderFrequency.WEEKLY,
      };

      mockReminderRepository.create.mockResolvedValue(mockReminder);

      const result = await reminderService.createReminder(createRequest);

      expect(mockReminderRepository.create).toHaveBeenCalledWith({
        contactId: 'contact-1',
        scheduledDate: expect.any(Date),
        frequency: JSON.stringify(ReminderFrequency.WEEKLY),
        status: ReminderStatus.PENDING,
      });
      expect(result).toEqual(mockReminder);
    });

    it('should create a reminder with custom frequency', async () => {
      const createRequest = {
        contactId: 'contact-1',
        frequency: ReminderFrequency.CUSTOM,
        customFrequencyDays: 21,
      };

      const customReminder = {
        ...mockReminder,
        frequency: JSON.stringify(ReminderFrequency.CUSTOM),
        customFrequencyDays: 21,
      };

      mockReminderRepository.create.mockResolvedValue(customReminder);

      const result = await reminderService.createReminder(createRequest);

      expect(mockReminderRepository.create).toHaveBeenCalledWith({
        contactId: 'contact-1',
        scheduledDate: expect.any(Date),
        frequency: JSON.stringify(ReminderFrequency.CUSTOM),
        status: ReminderStatus.PENDING,
        customFrequencyDays: 21,
      });
      expect(result).toEqual(customReminder);
    });

    it('should use provided scheduled date if given', async () => {
      const scheduledDate = new Date('2024-02-01');
      const createRequest = {
        contactId: 'contact-1',
        frequency: ReminderFrequency.WEEKLY,
        scheduledDate,
      };

      mockReminderRepository.create.mockResolvedValue(mockReminder);

      await reminderService.createReminder(createRequest);

      expect(mockReminderRepository.create).toHaveBeenCalledWith({
        contactId: 'contact-1',
        scheduledDate,
        frequency: JSON.stringify(ReminderFrequency.WEEKLY),
        status: ReminderStatus.PENDING,
      });
    });
  });

  describe('scheduleReminder', () => {
    it('should schedule a reminder for a contact using their default frequency', async () => {
      mockContactRepository.findById.mockResolvedValue(mockContact);
      mockReminderRepository.findByContactId.mockResolvedValue([]);
      mockReminderRepository.create.mockResolvedValue(mockReminder);

      const result = await reminderService.scheduleReminder('contact-1');

      expect(mockContactRepository.findById).toHaveBeenCalledWith('contact-1');
      expect(mockReminderRepository.findByContactId).toHaveBeenCalledWith('contact-1', 'PENDING');
      expect(result).toEqual(mockReminder);
    });

    it('should use provided frequency over contact default', async () => {
      mockContactRepository.findById.mockResolvedValue(mockContact);
      mockReminderRepository.findByContactId.mockResolvedValue([]);
      mockReminderRepository.create.mockResolvedValue(mockReminder);

      await reminderService.scheduleReminder('contact-1', ReminderFrequency.MONTHLY);

      expect(mockReminderRepository.create).toHaveBeenCalledWith({
        contactId: 'contact-1',
        scheduledDate: expect.any(Date),
        frequency: JSON.stringify(ReminderFrequency.MONTHLY),
        status: ReminderStatus.PENDING,
      });
    });

    it('should throw error if contact not found', async () => {
      mockContactRepository.findById.mockResolvedValue(null);

      await expect(reminderService.scheduleReminder('nonexistent')).rejects.toThrow(
        'Contact with ID nonexistent not found'
      );
    });

    it('should throw error if contact already has active reminder', async () => {
      mockContactRepository.findById.mockResolvedValue(mockContact);
      mockReminderRepository.findByContactId.mockResolvedValue([mockReminder]);

      await expect(reminderService.scheduleReminder('contact-1')).rejects.toThrow(
        'Contact contact-1 already has an active reminder'
      );
    });
  });

  describe('completeReminder', () => {
    it('should complete reminder and schedule next one', async () => {
      const completedReminder = {
        ...mockReminder,
        status: ReminderStatus.COMPLETED,
        completedAt: new Date(),
      };

      const nextReminder = {
        ...mockReminder,
        id: 'reminder-2',
        scheduledDate: new Date('2024-01-15'),
      };

      mockReminderRepository.findById.mockResolvedValue(mockReminder);
      mockReminderRepository.completeReminder.mockResolvedValue(completedReminder);
      mockContactRepository.update.mockResolvedValue(mockContact);
      mockReminderRepository.create.mockResolvedValue(nextReminder);

      const result = await reminderService.completeReminder('reminder-1');

      expect(mockReminderRepository.completeReminder).toHaveBeenCalledWith('reminder-1');
      expect(mockContactRepository.update).toHaveBeenCalledWith('contact-1', {
        lastContactDate: expect.any(Date),
      });
      expect(result.completed).toEqual(completedReminder);
      expect(result.next).toEqual(nextReminder);
    });

    it('should throw error if reminder not found', async () => {
      mockReminderRepository.findById.mockResolvedValue(null);

      await expect(reminderService.completeReminder('nonexistent')).rejects.toThrow(
        'Reminder with ID nonexistent not found'
      );
    });
  });

  describe('skipReminder', () => {
    it('should skip reminder and create new one with same frequency', async () => {
      const skippedReminder = {
        ...mockReminder,
        status: ReminderStatus.SKIPPED,
        skippedAt: new Date(),
      };

      const newReminder = {
        ...mockReminder,
        id: 'reminder-2',
        scheduledDate: new Date('2024-01-15'),
      };

      mockReminderRepository.findById.mockResolvedValue(mockReminder);
      mockReminderRepository.skipReminder.mockResolvedValue(skippedReminder);
      mockReminderRepository.create.mockResolvedValue(newReminder);

      const result = await reminderService.skipReminder('reminder-1');

      expect(mockReminderRepository.skipReminder).toHaveBeenCalledWith('reminder-1');
      expect(mockReminderRepository.create).toHaveBeenCalledWith({
        contactId: 'contact-1',
        scheduledDate: expect.any(Date),
        frequency: JSON.stringify(ReminderFrequency.WEEKLY),
        status: ReminderStatus.PENDING,
      });
      expect(result).toEqual(newReminder);
    });

    it('should handle custom frequency when skipping', async () => {
      const customReminder = {
        ...mockReminder,
        frequency: JSON.stringify(ReminderFrequency.CUSTOM),
        customFrequencyDays: 21,
      };

      mockReminderRepository.findById.mockResolvedValue(customReminder);
      mockReminderRepository.skipReminder.mockResolvedValue(customReminder);
      mockReminderRepository.create.mockResolvedValue(customReminder);

      await reminderService.skipReminder('reminder-1');

      expect(mockReminderRepository.create).toHaveBeenCalledWith({
        contactId: 'contact-1',
        scheduledDate: expect.any(Date),
        frequency: JSON.stringify(ReminderFrequency.CUSTOM),
        status: ReminderStatus.PENDING,
        customFrequencyDays: 21,
      });
    });
  });

  describe('calculateNextReminderDate', () => {
    it('should calculate correct dates for different frequencies', () => {
      const baseDate = new Date('2024-01-01');
      
      // Test daily frequency
      const dailyDate = reminderService['calculateNextReminderDate'](
        ReminderFrequency.DAILY,
        undefined,
        baseDate
      );
      expect(dailyDate).toEqual(new Date('2024-01-02'));

      // Test weekly frequency
      const weeklyDate = reminderService['calculateNextReminderDate'](
        ReminderFrequency.WEEKLY,
        undefined,
        baseDate
      );
      expect(weeklyDate).toEqual(new Date('2024-01-08'));

      // Test monthly frequency
      const monthlyDate = reminderService['calculateNextReminderDate'](
        ReminderFrequency.MONTHLY,
        undefined,
        baseDate
      );
      expect(monthlyDate).toEqual(new Date('2024-01-31'));
    });

    it('should handle custom frequency correctly', () => {
      const baseDate = new Date('2024-01-01');
      
      const customDate = reminderService['calculateNextReminderDate'](
        ReminderFrequency.CUSTOM,
        21,
        baseDate
      );
      expect(customDate).toEqual(new Date('2024-01-22'));
    });

    it('should throw error for custom frequency without days specified', () => {
      const baseDate = new Date('2024-01-01');
      
      expect(() => {
        reminderService['calculateNextReminderDate'](
          ReminderFrequency.CUSTOM,
          undefined,
          baseDate
        );
      }).toThrow('Custom frequency requires customFrequencyDays to be specified');
    });
  });

  describe('getFrequencyInDays', () => {
    it('should return correct days for standard frequencies', () => {
      expect(reminderService.getFrequencyInDays(ReminderFrequency.DAILY)).toBe(1);
      expect(reminderService.getFrequencyInDays(ReminderFrequency.WEEKLY)).toBe(7);
      expect(reminderService.getFrequencyInDays(ReminderFrequency.BIWEEKLY)).toBe(14);
      expect(reminderService.getFrequencyInDays(ReminderFrequency.MONTHLY)).toBe(30);
      expect(reminderService.getFrequencyInDays(ReminderFrequency.QUARTERLY)).toBe(90);
      expect(reminderService.getFrequencyInDays(ReminderFrequency.YEARLY)).toBe(365);
    });

    it('should return custom days for custom frequency', () => {
      expect(reminderService.getFrequencyInDays(ReminderFrequency.CUSTOM, 21)).toBe(21);
    });

    it('should throw error for custom frequency without days', () => {
      expect(() => {
        reminderService.getFrequencyInDays(ReminderFrequency.CUSTOM);
      }).toThrow('Custom frequency requires customFrequencyDays to be specified');
    });
  });

  describe('bulkScheduleReminders', () => {
    it('should schedule reminders for multiple contacts', async () => {
      const contactIds = ['contact-1', 'contact-2', 'contact-3'];
      
      mockContactRepository.findById
        .mockResolvedValueOnce(mockContact)
        .mockResolvedValueOnce({ ...mockContact, id: 'contact-2' })
        .mockResolvedValueOnce({ ...mockContact, id: 'contact-3' });
      
      mockReminderRepository.findByContactId.mockResolvedValue([]);
      mockReminderRepository.create
        .mockResolvedValueOnce(mockReminder)
        .mockResolvedValueOnce({ ...mockReminder, id: 'reminder-2', contactId: 'contact-2' })
        .mockResolvedValueOnce({ ...mockReminder, id: 'reminder-3', contactId: 'contact-3' });

      const result = await reminderService.bulkScheduleReminders(
        contactIds,
        ReminderFrequency.WEEKLY
      );

      expect(result).toHaveLength(3);
      expect(mockReminderRepository.create).toHaveBeenCalledTimes(3);
    });

    it('should continue with other contacts if one fails', async () => {
      const contactIds = ['contact-1', 'nonexistent', 'contact-3'];
      
      mockContactRepository.findById
        .mockResolvedValueOnce(mockContact)
        .mockResolvedValueOnce(null) // This will cause an error
        .mockResolvedValueOnce({ ...mockContact, id: 'contact-3' });
      
      mockReminderRepository.findByContactId.mockResolvedValue([]);
      mockReminderRepository.create
        .mockResolvedValueOnce(mockReminder)
        .mockResolvedValueOnce({ ...mockReminder, id: 'reminder-3', contactId: 'contact-3' });

      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const result = await reminderService.bulkScheduleReminders(
        contactIds,
        ReminderFrequency.WEEKLY
      );

      expect(result).toHaveLength(2);
      expect(consoleSpy).toHaveBeenCalledWith(
        'Failed to schedule reminder for contact nonexistent:',
        expect.any(Error)
      );

      consoleSpy.mockRestore();
    });
  });

  describe('updateReminderStatus', () => {
    it('should complete reminder when status is COMPLETED', async () => {
      const completedReminder = {
        ...mockReminder,
        status: ReminderStatus.COMPLETED,
        completedAt: new Date(),
      };

      const nextReminder = {
        ...mockReminder,
        id: 'reminder-2',
      };

      mockReminderRepository.findById.mockResolvedValue(mockReminder);
      mockReminderRepository.completeReminder.mockResolvedValue(completedReminder);
      mockContactRepository.update.mockResolvedValue(mockContact);
      mockReminderRepository.create.mockResolvedValue(nextReminder);

      const result = await reminderService.updateReminderStatus('reminder-1', ReminderStatus.COMPLETED);

      expect(result.updated).toEqual(completedReminder);
      expect(result.next).toEqual(nextReminder);
    });

    it('should skip reminder when status is SKIPPED', async () => {
      const newReminder = {
        ...mockReminder,
        id: 'reminder-2',
      };

      mockReminderRepository.findById.mockResolvedValue(mockReminder);
      mockReminderRepository.skipReminder.mockResolvedValue(mockReminder);
      mockReminderRepository.create.mockResolvedValue(newReminder);

      const result = await reminderService.updateReminderStatus('reminder-1', ReminderStatus.SKIPPED);

      expect(result.updated).toEqual(newReminder);
      expect(result.next).toBeUndefined();
    });

    it('should update status for other statuses', async () => {
      const updatedReminder = {
        ...mockReminder,
        status: ReminderStatus.PENDING,
      };

      mockReminderRepository.update.mockResolvedValue(updatedReminder);

      const result = await reminderService.updateReminderStatus('reminder-1', ReminderStatus.PENDING);

      expect(mockReminderRepository.update).toHaveBeenCalledWith('reminder-1', {
        status: ReminderStatus.PENDING,
      });
      expect(result.updated).toEqual(updatedReminder);
      expect(result.next).toBeUndefined();
    });
  });

  describe('repository delegation methods', () => {
    it('should delegate getActiveReminders to repository', async () => {
      const activeReminders = [mockReminder];
      mockReminderRepository.findActiveReminders.mockResolvedValue(activeReminders);

      const result = await reminderService.getActiveReminders();

      expect(mockReminderRepository.findActiveReminders).toHaveBeenCalled();
      expect(result).toEqual(activeReminders);
    });

    it('should delegate getOverdueReminders to repository', async () => {
      const overdueReminders = [mockReminder];
      mockReminderRepository.findOverdueReminders.mockResolvedValue(overdueReminders);

      const result = await reminderService.getOverdueReminders();

      expect(mockReminderRepository.findOverdueReminders).toHaveBeenCalled();
      expect(result).toEqual(overdueReminders);
    });

    it('should delegate getUpcomingReminders to repository', async () => {
      const upcomingReminders = [mockReminder];
      mockReminderRepository.findUpcomingReminders.mockResolvedValue(upcomingReminders);

      const result = await reminderService.getUpcomingReminders(7);

      expect(mockReminderRepository.findUpcomingReminders).toHaveBeenCalledWith(7);
      expect(result).toEqual(upcomingReminders);
    });
  });
});