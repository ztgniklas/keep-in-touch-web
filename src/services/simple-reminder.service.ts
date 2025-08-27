import { Contact, ReminderFrequency } from '../types/models';

export interface SimpleReminder {
  id: string;
  contactId: string;
  contactName: string;
  scheduledDate: Date;
  frequency: ReminderFrequency;
  isOverdue: boolean;
}

export class SimpleReminderService {
  private reminders: Map<string, SimpleReminder> = new Map();
  private contacts: Map<string, Contact> = new Map();

  // Add a contact with default daily frequency
  addContact(contact: Contact): void {
    // Set default frequency to daily if not specified
    const contactWithDefaults = {
      ...contact,
      reminderFrequency: contact.reminderFrequency || ReminderFrequency.DAILY
    };
    
    this.contacts.set(contact.id, contactWithDefaults);
    
    // Create initial reminder
    this.createReminderForContact(contactWithDefaults);
  }

  // Create a reminder for a contact
  private createReminderForContact(contact: Contact): void {
    const now = new Date();
    const scheduledDate = new Date();
    
    // Calculate next reminder date based on frequency
    switch (contact.reminderFrequency) {
      case ReminderFrequency.DAILY:
        scheduledDate.setDate(now.getDate() + 1);
        break;
      case ReminderFrequency.WEEKLY:
        scheduledDate.setDate(now.getDate() + 7);
        break;
      case ReminderFrequency.MONTHLY:
        scheduledDate.setMonth(now.getMonth() + 1);
        break;
      default:
        scheduledDate.setDate(now.getDate() + 1); // Default to daily
    }

    const reminder: SimpleReminder = {
      id: `reminder-${contact.id}-${Date.now()}`,
      contactId: contact.id,
      contactName: contact.name,
      scheduledDate,
      frequency: contact.reminderFrequency || ReminderFrequency.DAILY,
      isOverdue: false
    };

    this.reminders.set(reminder.id, reminder);
  }

  // Get next reminder for a specific contact
  getNextReminderForContact(contactId: string): SimpleReminder | null {
    const contactReminders = Array.from(this.reminders.values())
      .filter(r => r.contactId === contactId)
      .sort((a, b) => a.scheduledDate.getTime() - b.scheduledDate.getTime());
    
    return contactReminders[0] || null;
  }

  // Get all overdue reminders
  getOverdueReminders(): SimpleReminder[] {
    const now = new Date();
    return Array.from(this.reminders.values())
      .filter(reminder => reminder.scheduledDate < now)
      .map(reminder => ({ ...reminder, isOverdue: true }))
      .sort((a, b) => a.scheduledDate.getTime() - b.scheduledDate.getTime());
  }

  // Get reminders due in the next 7 days
  getUpcomingReminders(daysAhead: number = 7): SimpleReminder[] {
    const now = new Date();
    const futureDate = new Date();
    futureDate.setDate(now.getDate() + daysAhead);

    return Array.from(this.reminders.values())
      .filter(reminder => 
        reminder.scheduledDate >= now && 
        reminder.scheduledDate <= futureDate
      )
      .sort((a, b) => a.scheduledDate.getTime() - b.scheduledDate.getTime());
  }

  // Get reminders for the reminders page (overdue + upcoming 7 days)
  getRemindersForPage(): SimpleReminder[] {
    const overdue = this.getOverdueReminders();
    const upcoming = this.getUpcomingReminders(7);
    
    // Combine and remove duplicates
    const allReminders = [...overdue, ...upcoming];
    const uniqueReminders = allReminders.filter((reminder, index, self) => 
      index === self.findIndex(r => r.id === reminder.id)
    );
    
    return uniqueReminders.sort((a, b) => a.scheduledDate.getTime() - b.scheduledDate.getTime());
  }

  // Complete a reminder and create the next one
  completeReminder(reminderId: string): void {
    const reminder = this.reminders.get(reminderId);
    if (!reminder) return;

    const contact = this.contacts.get(reminder.contactId);
    if (!contact) return;

    // Remove current reminder
    this.reminders.delete(reminderId);

    // Update contact's last contact date
    contact.lastContactDate = new Date();
    this.contacts.set(contact.id, contact);

    // Create next reminder
    this.createReminderForContact(contact);
  }

  // Skip a reminder and create the next one
  skipReminder(reminderId: string): void {
    const reminder = this.reminders.get(reminderId);
    if (!reminder) return;

    const contact = this.contacts.get(reminder.contactId);
    if (!contact) return;

    // Remove current reminder
    this.reminders.delete(reminderId);

    // Create next reminder
    this.createReminderForContact(contact);
  }

  // Get all contacts
  getAllContacts(): Contact[] {
    return Array.from(this.contacts.values());
  }

  // Initialize with some sample data for testing
  initializeSampleData(): void {
    const sampleContacts: Contact[] = [
      {
        id: '1',
        name: 'John Doe',
        email: 'john@example.com',
        phone: '+1234567890',
        reminderFrequency: ReminderFrequency.DAILY,
        lastContactDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        groups: [],
        notes: [],
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '2',
        name: 'Jane Smith',
        email: 'jane@example.com',
        phone: '+1234567891',
        reminderFrequency: ReminderFrequency.WEEKLY,
        lastContactDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
        groups: [],
        notes: [],
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '3',
        name: 'Bob Johnson',
        email: 'bob@example.com',
        phone: '+1234567892',
        // No reminderFrequency specified - should default to DAILY
        lastContactDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
        groups: [],
        notes: [],
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    sampleContacts.forEach(contact => this.addContact(contact));

    // Create some overdue reminders for testing
    const overdueReminder1: SimpleReminder = {
      id: 'overdue-1',
      contactId: '1',
      contactName: 'John Doe',
      scheduledDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day overdue
      frequency: ReminderFrequency.DAILY,
      isOverdue: true
    };

    const overdueReminder2: SimpleReminder = {
      id: 'overdue-2',
      contactId: '2',
      contactName: 'Jane Smith',
      scheduledDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days overdue
      frequency: ReminderFrequency.WEEKLY,
      isOverdue: true
    };

    this.reminders.set(overdueReminder1.id, overdueReminder1);
    this.reminders.set(overdueReminder2.id, overdueReminder2);
  }
}

// Create a singleton instance
export const simpleReminderService = new SimpleReminderService();

// Initialize with sample data
simpleReminderService.initializeSampleData();