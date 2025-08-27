import { useState, useEffect, useCallback } from 'react';
import { databaseService } from '../database/database.service';
import { Contact, ReminderFrequency } from '../types/models';
import { v4 as uuidv4 } from 'uuid';

// Simple reminder interface for the UI
export interface SimpleReminder {
  id: string;
  contactId: string;
  contactName: string;
  scheduledDate: Date;
  frequency: ReminderFrequency;
  isOverdue: boolean;
}

export function useIndexedDBReminders() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [reminders, setReminders] = useState<SimpleReminder[]>([]);
  const [loading, setLoading] = useState(false);

  // Load contacts from IndexedDB
  const loadContacts = useCallback(async () => {
    setLoading(true);
    try {
      const contactsData = await databaseService.getContacts();
      // Convert to our Contact interface format
      const formattedContacts: Contact[] = contactsData.map(contact => ({
        id: contact.id,
        name: contact.name,
        email: contact.email || undefined,
        phone: contact.phone || undefined,
        reminderFrequency: (contact.reminderFrequency as ReminderFrequency) || ReminderFrequency.DAILY,
        lastContactDate: contact.lastContactDate || undefined,
        groups: [], // TODO: Load actual groups
        notes: [], // TODO: Load actual notes
        createdAt: contact.createdAt,
        updatedAt: contact.updatedAt,
      }));
      setContacts(formattedContacts);
      
      // Generate reminders for contacts
      generateRemindersForContacts(formattedContacts);
    } catch (error) {
      console.error('Error loading contacts:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Generate simple reminders based on contacts
  const generateRemindersForContacts = useCallback((contactsList: Contact[]) => {
    const generatedReminders: SimpleReminder[] = [];
    const now = new Date();

    contactsList.forEach(contact => {
      if (!contact.reminderFrequency) return;

      // Calculate next reminder date
      const nextReminderDate = calculateNextReminderDate(
        contact.lastContactDate || contact.createdAt,
        contact.reminderFrequency
      );

      const reminder: SimpleReminder = {
        id: `reminder-${contact.id}`,
        contactId: contact.id,
        contactName: contact.name,
        scheduledDate: nextReminderDate,
        frequency: contact.reminderFrequency,
        isOverdue: nextReminderDate < now,
      };

      generatedReminders.push(reminder);
    });

    setReminders(generatedReminders);
  }, []);

  // Calculate next reminder date based on frequency
  const calculateNextReminderDate = (lastContactDate: Date, frequency: ReminderFrequency): Date => {
    const baseDate = new Date(lastContactDate);
    const nextDate = new Date(baseDate);

    switch (frequency) {
      case ReminderFrequency.DAILY:
        nextDate.setDate(baseDate.getDate() + 1);
        break;
      case ReminderFrequency.WEEKLY:
        nextDate.setDate(baseDate.getDate() + 7);
        break;
      case ReminderFrequency.BIWEEKLY:
        nextDate.setDate(baseDate.getDate() + 14);
        break;
      case ReminderFrequency.MONTHLY:
        nextDate.setMonth(baseDate.getMonth() + 1);
        break;
      case ReminderFrequency.QUARTERLY:
        nextDate.setMonth(baseDate.getMonth() + 3);
        break;
      case ReminderFrequency.YEARLY:
        nextDate.setFullYear(baseDate.getFullYear() + 1);
        break;
      default:
        nextDate.setDate(baseDate.getDate() + 1);
    }

    return nextDate;
  };

  // Create a new contact
  const createContact = useCallback(async (contactData: {
    name: string;
    email?: string;
    phone?: string;
    reminderFrequency?: ReminderFrequency;
  }) => {
    try {
      const newContact = await databaseService.createContact({
        name: contactData.name,
        email: contactData.email || null,
        phone: contactData.phone || null,
        reminderFrequency: contactData.reminderFrequency || ReminderFrequency.DAILY,
        lastContactDate: null,
      });

      // Reload contacts to update the UI
      await loadContacts();
      return newContact;
    } catch (error) {
      console.error('Error creating contact:', error);
      return null;
    }
  }, [loadContacts]);

  // Update a contact
  const updateContact = useCallback(async (id: string, updates: Partial<Contact>) => {
    try {
      const updatedContact = await databaseService.updateContact(id, {
        name: updates.name,
        email: updates.email || null,
        phone: updates.phone || null,
        reminderFrequency: updates.reminderFrequency,
        lastContactDate: updates.lastContactDate || null,
      });

      // Reload contacts to update the UI
      await loadContacts();
      return updatedContact;
    } catch (error) {
      console.error('Error updating contact:', error);
      return null;
    }
  }, [loadContacts]);

  // Delete a contact
  const deleteContact = useCallback(async (id: string) => {
    try {
      await databaseService.deleteContact(id);
      await loadContacts();
      return true;
    } catch (error) {
      console.error('Error deleting contact:', error);
      return false;
    }
  }, [loadContacts]);

  // Complete a reminder (mark contact as contacted)
  const completeReminder = useCallback(async (reminderId: string) => {
    const reminder = reminders.find(r => r.id === reminderId);
    if (!reminder) return;

    try {
      // Update the contact's last contact date
      await updateContact(reminder.contactId, {
        lastContactDate: new Date(),
      });
    } catch (error) {
      console.error('Error completing reminder:', error);
    }
  }, [reminders, updateContact]);

  // Skip a reminder (just regenerate with new date)
  const skipReminder = useCallback(async (reminderId: string) => {
    // For now, just reload to recalculate reminders
    await loadContacts();
  }, [loadContacts]);

  // Get overdue reminders
  const getOverdueReminders = useCallback(() => {
    const now = new Date();
    return reminders.filter(reminder => reminder.scheduledDate < now);
  }, [reminders]);

  // Get upcoming reminders
  const getUpcomingReminders = useCallback((daysAhead: number = 7) => {
    const now = new Date();
    const futureDate = new Date();
    futureDate.setDate(now.getDate() + daysAhead);

    return reminders.filter(reminder => 
      reminder.scheduledDate >= now && 
      reminder.scheduledDate <= futureDate
    );
  }, [reminders]);

  // Get next reminder for a specific contact
  const getNextReminderForContact = useCallback((contactId: string) => {
    return reminders.find(r => r.contactId === contactId) || null;
  }, [reminders]);

  // Get all reminders for the reminders page
  const getRemindersForPage = useCallback(() => {
    const overdue = getOverdueReminders();
    const upcoming = getUpcomingReminders(7);
    
    // Combine and remove duplicates
    const allReminders = [...overdue, ...upcoming];
    const uniqueReminders = allReminders.filter((reminder, index, self) => 
      index === self.findIndex(r => r.id === reminder.id)
    );
    
    return uniqueReminders.sort((a, b) => a.scheduledDate.getTime() - b.scheduledDate.getTime());
  }, [getOverdueReminders, getUpcomingReminders]);

  // Load data on mount
  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  return {
    contacts,
    reminders: getRemindersForPage(),
    loading,
    createContact,
    updateContact,
    deleteContact,
    completeReminder,
    skipReminder,
    getOverdueReminders,
    getUpcomingReminders,
    getNextReminderForContact,
    getAllContacts: () => contacts,
    refreshReminders: loadContacts,
  };
}

export function useIndexedDBContactReminder(contactId: string) {
  const [nextReminder, setNextReminder] = useState<SimpleReminder | null>(null);
  const [loading, setLoading] = useState(true);
  const { getNextReminderForContact, reminders } = useIndexedDBReminders();

  useEffect(() => {
    if (!contactId) return;
    
    setLoading(true);
    try {
      const reminder = getNextReminderForContact(contactId);
      setNextReminder(reminder);
    } catch (error) {
      console.error('Error loading next reminder:', error);
      setNextReminder(null);
    } finally {
      setLoading(false);
    }
  }, [contactId, getNextReminderForContact, reminders]);

  return {
    nextReminder,
    loading,
    refresh: () => {}, // Will be refreshed automatically when reminders change
  };
}