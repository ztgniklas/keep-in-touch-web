import { Reminder, ReminderFrequency, ReminderStatus } from '../types/models';
import { ReminderRepository } from '../database/repositories/reminder.repository';
import { ContactRepository } from '../database/repositories/contact.repository';

export interface CreateReminderRequest {
  contactId: string;
  frequency: ReminderFrequency;
  customFrequencyDays?: number;
  scheduledDate?: Date;
}

export interface UpdateReminderRequest {
  frequency?: ReminderFrequency;
  customFrequencyDays?: number;
  scheduledDate?: Date;
  status?: ReminderStatus;
}

export interface ReminderSchedulingOptions {
  defaultFrequencies?: Partial<Record<ReminderFrequency, number>>;
  skipWeekends?: boolean;
  businessHoursOnly?: boolean;
}

export class ReminderService {
  private reminderRepository: ReminderRepository;
  private contactRepository: ContactRepository;
  private defaultFrequencies: Record<ReminderFrequency, number>;

  constructor(
    reminderRepository: ReminderRepository,
    contactRepository: ContactRepository,
    options: ReminderSchedulingOptions = {}
  ) {
    this.reminderRepository = reminderRepository;
    this.contactRepository = contactRepository;
    
    // Default frequency mappings in days
    this.defaultFrequencies = {
      [ReminderFrequency.DAILY]: 1,
      [ReminderFrequency.WEEKLY]: 7,
      [ReminderFrequency.BIWEEKLY]: 14,
      [ReminderFrequency.MONTHLY]: 30,
      [ReminderFrequency.QUARTERLY]: 90,
      [ReminderFrequency.YEARLY]: 365,
      [ReminderFrequency.CUSTOM]: 0, // Will use customFrequencyDays
      ...options.defaultFrequencies,
    };
  }

  /**
   * Create a new reminder with automatic scheduling
   */
  async createReminder(request: CreateReminderRequest): Promise<Reminder> {
    const scheduledDate = request.scheduledDate || this.calculateNextReminderDate(
      request.frequency,
      request.customFrequencyDays
    );

    const reminderData = {
      contactId: request.contactId,
      scheduledDate,
      frequency: JSON.stringify(request.frequency),
      status: ReminderStatus.PENDING,
      ...(request.customFrequencyDays && { customFrequencyDays: request.customFrequencyDays }),
    };

    return this.reminderRepository.create(reminderData);
  }

  /**
   * Update an existing reminder
   */
  async updateReminder(id: string, updates: UpdateReminderRequest): Promise<Reminder> {
    const updateData: any = {};

    if (updates.frequency !== undefined) {
      updateData.frequency = JSON.stringify(updates.frequency);
    }

    if (updates.scheduledDate !== undefined) {
      updateData.scheduledDate = updates.scheduledDate;
    }

    if (updates.status !== undefined) {
      updateData.status = updates.status;
    }

    if (updates.customFrequencyDays !== undefined) {
      updateData.customFrequencyDays = updates.customFrequencyDays;
    }

    return this.reminderRepository.update(id, updateData);
  }

  /**
   * Delete a reminder
   */
  async deleteReminder(id: string): Promise<void> {
    return this.reminderRepository.delete(id);
  }

  /**
   * Get a reminder by ID
   */
  async getReminder(id: string): Promise<Reminder | null> {
    return this.reminderRepository.findById(id);
  }

  /**
   * Get all active reminders
   */
  async getActiveReminders(): Promise<Reminder[]> {
    return this.reminderRepository.findActiveReminders();
  }

  /**
   * Get overdue reminders
   */
  async getOverdueReminders(): Promise<Reminder[]> {
    return this.reminderRepository.findOverdueReminders();
  }

  /**
   * Get upcoming reminders within specified days
   */
  async getUpcomingReminders(daysAhead: number = 7): Promise<Reminder[]> {
    return this.reminderRepository.findUpcomingReminders(daysAhead);
  }

  /**
   * Schedule a reminder for a contact based on their frequency settings
   */
  async scheduleReminder(contactId: string, frequency?: ReminderFrequency): Promise<Reminder> {
    const contact = await this.contactRepository.findById(contactId);
    if (!contact) {
      throw new Error(`Contact with ID ${contactId} not found`);
    }

    // Use provided frequency or contact's default frequency or weekly as fallback
    const reminderFrequency = frequency || 
      (contact.reminderFrequency ? JSON.parse(contact.reminderFrequency) : ReminderFrequency.WEEKLY);

    // Check if there's already an active reminder for this contact
    const existingReminders = await this.reminderRepository.findByContactId(contactId, 'PENDING');
    if (existingReminders.length > 0) {
      throw new Error(`Contact ${contactId} already has an active reminder`);
    }

    return this.createReminder({
      contactId,
      frequency: reminderFrequency,
    });
  }

  /**
   * Skip a reminder and reschedule based on original frequency
   */
  async skipReminder(reminderId: string): Promise<Reminder> {
    const reminder = await this.reminderRepository.findById(reminderId);
    if (!reminder) {
      throw new Error(`Reminder with ID ${reminderId} not found`);
    }

    // Mark current reminder as skipped
    await this.reminderRepository.skipReminder(reminderId);

    // Create a new reminder with the same frequency
    const frequency = JSON.parse(reminder.frequency) as ReminderFrequency;
    const newScheduledDate = this.calculateNextReminderDate(
      frequency,
      reminder.customFrequencyDays || undefined
    );

    return this.createReminder({
      contactId: reminder.contactId,
      frequency,
      customFrequencyDays: reminder.customFrequencyDays || undefined,
      scheduledDate: newScheduledDate,
    });
  }

  /**
   * Reschedule a reminder to a specific date
   */
  async rescheduleReminder(reminderId: string, newDate: Date): Promise<Reminder> {
    return this.reminderRepository.rescheduleReminder(reminderId, newDate);
  }

  /**
   * Complete a reminder and schedule the next one
   */
  async completeReminder(reminderId: string): Promise<{ completed: Reminder; next?: Reminder }> {
    const reminder = await this.reminderRepository.findById(reminderId);
    if (!reminder) {
      throw new Error(`Reminder with ID ${reminderId} not found`);
    }

    // Mark current reminder as completed
    const completed = await this.reminderRepository.completeReminder(reminderId);

    // Update contact's last contact date
    await this.contactRepository.update(reminder.contactId, {
      lastContactDate: new Date(),
    });

    // Schedule next reminder based on frequency
    const frequency = JSON.parse(reminder.frequency) as ReminderFrequency;
    const nextScheduledDate = this.calculateNextReminderDate(
      frequency,
      reminder.customFrequencyDays || undefined
    );

    const next = await this.createReminder({
      contactId: reminder.contactId,
      frequency,
      customFrequencyDays: reminder.customFrequencyDays || undefined,
      scheduledDate: nextScheduledDate,
    });

    return { completed, next };
  }

  /**
   * Calculate the next reminder date based on frequency
   */
  private calculateNextReminderDate(
    frequency: ReminderFrequency,
    customFrequencyDays?: number,
    baseDate: Date = new Date()
  ): Date {
    const nextDate = new Date(baseDate);

    if (frequency === ReminderFrequency.CUSTOM) {
      if (!customFrequencyDays) {
        throw new Error('Custom frequency requires customFrequencyDays to be specified');
      }
      nextDate.setDate(nextDate.getDate() + customFrequencyDays);
    } else {
      const daysToAdd = this.defaultFrequencies[frequency];
      nextDate.setDate(nextDate.getDate() + daysToAdd);
    }

    return nextDate;
  }

  /**
   * Calculate when the next reminder should be scheduled based on last contact date
   */
  calculateNextReminderFromLastContact(
    lastContactDate: Date,
    frequency: ReminderFrequency,
    customFrequencyDays?: number
  ): Date {
    return this.calculateNextReminderDate(frequency, customFrequencyDays, lastContactDate);
  }

  /**
   * Get frequency in days for a given reminder frequency
   */
  getFrequencyInDays(frequency: ReminderFrequency, customFrequencyDays?: number): number {
    if (frequency === ReminderFrequency.CUSTOM) {
      if (!customFrequencyDays) {
        throw new Error('Custom frequency requires customFrequencyDays to be specified');
      }
      return customFrequencyDays;
    }
    return this.defaultFrequencies[frequency];
  }

  /**
   * Bulk schedule reminders for multiple contacts
   */
  async bulkScheduleReminders(
    contactIds: string[],
    frequency: ReminderFrequency,
    customFrequencyDays?: number
  ): Promise<Reminder[]> {
    const reminders: Reminder[] = [];

    for (const contactId of contactIds) {
      try {
        const reminder = await this.scheduleReminder(contactId, frequency);
        reminders.push(reminder);
      } catch (error) {
        // Log error but continue with other contacts
        console.warn(`Failed to schedule reminder for contact ${contactId}:`, error);
      }
    }

    return reminders;
  }

  /**
   * Get the next reminder for a specific contact
   */
  async getNextReminderForContact(contactId: string): Promise<Reminder | null> {
    return this.reminderRepository.findNextReminderForContact(contactId);
  }

  /**
   * Update reminder status and handle automatic rescheduling
   */
  async updateReminderStatus(
    reminderId: string,
    status: ReminderStatus
  ): Promise<{ updated: Reminder; next?: Reminder }> {
    switch (status) {
      case ReminderStatus.COMPLETED:
        const result = await this.completeReminder(reminderId);
        return { updated: result.completed, next: result.next };
      
      case ReminderStatus.SKIPPED:
        const skipped = await this.skipReminder(reminderId);
        return { updated: skipped };
      
      default:
        const updated = await this.updateReminder(reminderId, { status });
        return { updated };
    }
  }
}