import { useState, useEffect, useCallback } from 'react';
import { enhancedReminderService, EnhancedReminder } from '../services/enhanced-reminder.service';
import { Contact, ReminderFrequency } from '../types/models';
import { v4 as uuidv4 } from 'uuid';

export function useEnhancedReminders() {
  const [reminders, setReminders] = useState<EnhancedReminder[]>([]);
  const [loading, setLoading] = useState(false);

  const refreshReminders = useCallback(() => {
    setLoading(true);
    try {
      const allReminders = enhancedReminderService.getRemindersForPage();
      setReminders(allReminders);
    } catch (error) {
      console.error('Error loading reminders:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const getOverdueReminders = useCallback(() => {
    return enhancedReminderService.getOverdueReminders();
  }, []);

  const getUpcomingReminders = useCallback((daysAhead: number = 7) => {
    return enhancedReminderService.getUpcomingReminders(daysAhead);
  }, []);

  const completeReminder = useCallback((reminderId: string) => {
    enhancedReminderService.completeReminder(reminderId);
    refreshReminders();
  }, [refreshReminders]);

  const skipReminder = useCallback((reminderId: string) => {
    enhancedReminderService.skipReminder(reminderId);
    refreshReminders();
  }, [refreshReminders]);

  const getAllContacts = useCallback(() => {
    return enhancedReminderService.getAllContacts();
  }, []);

  const createContact = useCallback((contactData: {
    name: string;
    email?: string;
    phone?: string;
    reminderFrequency?: ReminderFrequency;
  }) => {
    const contact: Contact = {
      id: uuidv4(),
      name: contactData.name,
      email: contactData.email,
      phone: contactData.phone,
      reminderFrequency: contactData.reminderFrequency || ReminderFrequency.DAILY,
      groups: [],
      notes: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    enhancedReminderService.addContact(contact);
    refreshReminders();
    return contact;
  }, [refreshReminders]);

  const updateContact = useCallback((id: string, updates: Partial<Contact>) => {
    const updatedContact = enhancedReminderService.updateContact(id, updates);
    if (updatedContact) {
      refreshReminders();
    }
    return updatedContact;
  }, [refreshReminders]);

  const deleteContact = useCallback((id: string) => {
    const deleted = enhancedReminderService.deleteContact(id);
    if (deleted) {
      refreshReminders();
    }
    return deleted;
  }, [refreshReminders]);

  useEffect(() => {
    refreshReminders();
  }, [refreshReminders]);

  return {
    reminders,
    loading,
    refreshReminders,
    getOverdueReminders,
    getUpcomingReminders,
    completeReminder,
    skipReminder,
    getAllContacts,
    createContact,
    updateContact,
    deleteContact,
  };
}

export function useEnhancedContactReminder(contactId: string) {
  const [nextReminder, setNextReminder] = useState<EnhancedReminder | null>(null);
  const [loading, setLoading] = useState(true);

  const loadNextReminder = useCallback(() => {
    if (!contactId) return;
    
    setLoading(true);
    try {
      const reminder = enhancedReminderService.getNextReminderForContact(contactId);
      setNextReminder(reminder);
    } catch (error) {
      console.error('Error loading next reminder:', error);
      setNextReminder(null);
    } finally {
      setLoading(false);
    }
  }, [contactId]);

  useEffect(() => {
    loadNextReminder();
  }, [loadNextReminder]);

  return {
    nextReminder,
    loading,
    refresh: loadNextReminder,
  };
}