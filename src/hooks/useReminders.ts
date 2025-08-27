import { useState, useEffect, useCallback } from 'react';
import { ReminderService } from '../services/reminder.service';
import { ContactService } from '../services/contact.service';
import { ReminderRepository } from '../database/repositories/reminder.repository';
import { ContactRepository } from '../database/repositories/contact.repository';
import { Reminder, Contact } from '../types/models';

// Create service instances
const reminderRepository = new ReminderRepository();
const contactRepository = new ContactRepository();
const reminderService = new ReminderService(reminderRepository, contactRepository);
const contactService = new ContactService();

export function useReminders() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshReminders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const activeReminders = await reminderService.getActiveReminders();
      setReminders(activeReminders);
    } catch (err) {
      console.error('Error loading reminders:', err);
      setError(err instanceof Error ? err.message : 'Failed to load reminders');
    } finally {
      setLoading(false);
    }
  }, []);

  const getOverdueReminders = useCallback(async () => {
    try {
      return await reminderService.getOverdueReminders();
    } catch (err) {
      console.error('Error loading overdue reminders:', err);
      return [];
    }
  }, []);

  const getUpcomingReminders = useCallback(async (daysAhead: number = 7) => {
    try {
      return await reminderService.getUpcomingReminders(daysAhead);
    } catch (err) {
      console.error('Error loading upcoming reminders:', err);
      return [];
    }
  }, []);

  const completeReminder = useCallback(async (reminderId: string) => {
    try {
      await reminderService.completeReminder(reminderId);
      await refreshReminders();
    } catch (err) {
      console.error('Error completing reminder:', err);
      setError(err instanceof Error ? err.message : 'Failed to complete reminder');
    }
  }, [refreshReminders]);

  const skipReminder = useCallback(async (reminderId: string) => {
    try {
      await reminderService.skipReminder(reminderId);
      await refreshReminders();
    } catch (err) {
      console.error('Error skipping reminder:', err);
      setError(err instanceof Error ? err.message : 'Failed to skip reminder');
    }
  }, [refreshReminders]);

  const scheduleReminder = useCallback(async (contactId: string) => {
    try {
      await reminderService.scheduleReminder(contactId);
      await refreshReminders();
    } catch (err) {
      console.error('Error scheduling reminder:', err);
      setError(err instanceof Error ? err.message : 'Failed to schedule reminder');
    }
  }, [refreshReminders]);

  useEffect(() => {
    refreshReminders();
  }, [refreshReminders]);

  return {
    reminders,
    loading,
    error,
    refreshReminders,
    getOverdueReminders,
    getUpcomingReminders,
    completeReminder,
    skipReminder,
    scheduleReminder,
  };
}

export function useContacts() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshContacts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await contactService.getAllContacts();
      if (response.success) {
        setContacts(response.data);
      } else {
        setError(response.message);
      }
    } catch (err) {
      console.error('Error loading contacts:', err);
      setError(err instanceof Error ? err.message : 'Failed to load contacts');
    } finally {
      setLoading(false);
    }
  }, []);

  const createContact = useCallback(async (contactData: {
    name: string;
    email?: string;
    phone?: string;
    reminderFrequency?: any;
    groupIds?: string[];
  }) => {
    try {
      const response = await contactService.createContact(contactData);
      if (response.success) {
        await refreshContacts();
        // Schedule a reminder for the new contact
        const reminderService = new ReminderService(reminderRepository, contactRepository);
        await reminderService.scheduleReminder(response.data.id);
        return response.data;
      } else {
        setError(response.message);
        return null;
      }
    } catch (err) {
      console.error('Error creating contact:', err);
      setError(err instanceof Error ? err.message : 'Failed to create contact');
      return null;
    }
  }, [refreshContacts]);

  const updateContact = useCallback(async (id: string, updates: {
    name?: string;
    email?: string;
    phone?: string;
    reminderFrequency?: any;
    groupIds?: string[];
  }) => {
    try {
      const response = await contactService.updateContact(id, updates);
      if (response.success) {
        await refreshContacts();
        return response.data;
      } else {
        setError(response.message);
        return null;
      }
    } catch (err) {
      console.error('Error updating contact:', err);
      setError(err instanceof Error ? err.message : 'Failed to update contact');
      return null;
    }
  }, [refreshContacts]);

  const deleteContact = useCallback(async (id: string) => {
    try {
      const response = await contactService.deleteContact(id);
      if (response.success) {
        await refreshContacts();
        return true;
      } else {
        setError(response.message);
        return false;
      }
    } catch (err) {
      console.error('Error deleting contact:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete contact');
      return false;
    }
  }, [refreshContacts]);

  useEffect(() => {
    refreshContacts();
  }, [refreshContacts]);

  return {
    contacts,
    loading,
    error,
    refreshContacts,
    createContact,
    updateContact,
    deleteContact,
  };
}

export function useContactReminder(contactId: string) {
  const [nextReminder, setNextReminder] = useState<Reminder | null>(null);
  const [loading, setLoading] = useState(true);

  const loadNextReminder = useCallback(async () => {
    if (!contactId) return;
    
    setLoading(true);
    try {
      const reminder = await reminderService.getNextReminderForContact(contactId);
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