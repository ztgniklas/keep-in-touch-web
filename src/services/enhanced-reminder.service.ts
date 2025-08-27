import { Contact, ReminderFrequency } from '../types/models';

export interface EnhancedReminder {
  id: string;
  contactId: string;
  contactName: string;
  scheduledDate: Date;
  frequency: ReminderFrequency;
  isOverdue: boolean;
}

export class EnhancedReminderService {
  private reminders: Map<string, EnhancedReminder> = new Map();
  private contacts: Map<string, Contact> = new Map();
  private storageKey = 'keep-in-touch-data';

  constructor() {
    this.loadFromStorage();
  }

  // Storage methods
  private saveToStorage(): void {
    const data = {
      contacts: Array.from(this.contacts.entries()),
      reminders: Array.from(this.reminders.entries()).map(([id, reminder]) => [
        id,
        {
          ...reminder,
          scheduledDate: reminder.scheduledDate.toISOString(),
        }
      ]),
    };
    localStorage.setItem(this.storageKey, JSON.stringify(data));
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        const data = JSON.parse(stored);
        
        // Load contacts
        if (data.contacts) {
          this.contacts = new Map(data.contacts.map(([id, contact]: [string, any]) => [
            id,
            {
              ...contact,
              createdAt: new Date(contact.createdAt),
              updatedAt: new Date(contact.updatedAt),
              lastContactDate: contact.lastContactDate ? new Date(contact.lastContactDate) : undefined,
            }
          ]));
        }
        
        // Load reminders
        if (data.reminders) {
          this.reminders = new Map(data.reminders.map(([id, reminder]: [string, any]) => [
            id,
            {
              ...reminder,
              scheduledDate: new Date(reminder.scheduledDate),
            }
          ]));
        }
      }
    } catch (error) {
      console.error('Error loading from storage:', error);
      this.initializeSampleData();
    }
  }

  // Contact management
  addContact(contact: Contact): void {
    // Set default frequency to daily if not specified
    const contactWithDefaults = {
      ...contact,
      reminderFrequency: contact.reminderFrequency || ReminderFrequency.DAILY
    };
    
    this.contacts.set(contact.id, contactWithDefaults);
    
    // Create initial reminder
    this.createReminderForContact(contactWithDefaults);
    this.saveToStorage();
  }

  updateContact(id: string, updates: Partial<Contact>): Contact | null {
    const contact = this.contacts.get(id);
    if (!contact) return null;

    const updatedContact = {
      ...contact,
      ...updates,
      updatedAt: new Date(),
    };

    this.contacts.set(id, updatedContact);
    
    // If reminder frequency changed, update reminders
    if (updates.reminderFrequency && updates.reminderFrequency !== contact.reminderFrequency) {
      // Remove old reminders for this contact
      const oldReminders = Array.from(this.reminders.entries())
        .filter(([_, reminder]) => reminder.contactId === id);
      
      oldReminders.forEach(([reminderId]) => {
        this.reminders.delete(reminderId);
      });
      
      // Create new reminder with updated frequency
      this.createReminderForContact(updatedContact);
    }
    
    this.saveToStorage();
    return updatedContact;
  }

  deleteContact(id: string): boolean {
    const deleted = this.contacts.delete(id);
    
    // Remove all reminders for this contact
    const remindersToDelete = Array.from(this.reminders.entries())
      .filter(([_, reminder]) => reminder.contactId === id)
      .map(([reminderId]) => reminderId);
    
    remindersToDelete.forEach(reminderId => {
      this.reminders.delete(reminderId);
    });
    
    if (deleted) {
      this.saveToStorage();
    }
    
    return deleted;
  }

  getAllContacts(): Contact[] {
    return Array.from(this.contacts.values());
  }

  getContact(id: string): Contact | null {
    return this.contacts.get(id) || null;
  }

  // Reminder management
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
      case ReminderFrequency.BIWEEKLY:
        scheduledDate.setDate(now.getDate() + 14);
        break;
      case ReminderFrequency.MONTHLY:
        scheduledDate.setMonth(now.getMonth() + 1);
        break;
      case ReminderFrequency.QUARTERLY:
        scheduledDate.setMonth(now.getMonth() + 3);
        break;
      case ReminderFrequency.YEARLY:
        scheduledDate.setFullYear(now.getFullYear() + 1);
        break;
      default:
        scheduledDate.setDate(now.getDate() + 1); // Default to daily
    }

    const reminder: EnhancedReminder = {
      id: `reminder-${contact.id}-${Date.now()}`,
      contactId: contact.id,
      contactName: contact.name,
      scheduledDate,
      frequency: contact.reminderFrequency || ReminderFrequency.DAILY,
      isOverdue: false
    };

    this.reminders.set(reminder.id, reminder);
  }

  getNextReminderForContact(contactId: string): EnhancedReminder | null {
    const contactReminders = Array.from(this.reminders.values())
      .filter(r => r.contactId === contactId)
      .sort((a, b) => a.scheduledDate.getTime() - b.scheduledDate.getTime());
    
    return contactReminders[0] || null;
  }

  getOverdueReminders(): EnhancedReminder[] {
    const now = new Date();
    return Array.from(this.reminders.values())
      .filter(reminder => reminder.scheduledDate < now)
      .map(reminder => ({ ...reminder, isOverdue: true }))
      .sort((a, b) => a.scheduledDate.getTime() - b.scheduledDate.getTime());
  }

  getUpcomingReminders(daysAhead: number = 7): EnhancedReminder[] {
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

  getRemindersForPage(): EnhancedReminder[] {
    const overdue = this.getOverdueReminders();
    const upcoming = this.getUpcomingReminders(7);
    
    // Combine and remove duplicates
    const allReminders = [...overdue, ...upcoming];
    const uniqueReminders = allReminders.filter((reminder, index, self) => 
      index === self.findIndex(r => r.id === reminder.id)
    );
    
    return uniqueReminders.sort((a, b) => a.scheduledDate.getTime() - b.scheduledDate.getTime());
  }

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
    this.saveToStorage();
  }

  skipReminder(reminderId: string): void {
    const reminder = this.reminders.get(reminderId);
    if (!reminder) return;

    const contact = this.contacts.get(reminder.contactId);
    if (!contact) return;

    // Remove current reminder
    this.reminders.delete(reminderId);

    // Create next reminder
    this.createReminderForContact(contact);
    this.saveToStorage();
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
    const overdueReminder1: EnhancedReminder = {
      id: 'overdue-1',
      contactId: '1',
      contactName: 'John Doe',
      scheduledDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day overdue
      frequency: ReminderFrequency.DAILY,
      isOverdue: true
    };

    const overdueReminder2: EnhancedReminder = {
      id: 'overdue-2',
      contactId: '2',
      contactName: 'Jane Smith',
      scheduledDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days overdue
      frequency: ReminderFrequency.WEEKLY,
      isOverdue: true
    };

    this.reminders.set(overdueReminder1.id, overdueReminder1);
    this.reminders.set(overdueReminder2.id, overdueReminder2);
    
    this.saveToStorage();
  }
}

// Create a singleton instance
export const enhancedReminderService = new EnhancedReminderService();