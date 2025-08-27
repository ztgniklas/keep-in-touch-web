import { useState, useEffect, useCallback } from 'react';
import { simpleReminderService, SimpleReminder } from '../services/simple-reminder.service';


export function useSimpleReminders() {
  const [reminders, setReminders] = useState<SimpleReminder[]>([]);
  const [loading, setLoading] = useState(false);

  const refreshReminders = useCallback(() => {
    setLoading(true);
    try {
      const allReminders = simpleReminderService.getRemindersForPage();
      setReminders(allReminders);
    } catch (error) {
      console.error('Error loading reminders:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const getOverdueReminders = useCallback(() => {
    return simpleReminderService.getOverdueReminders();
  }, []);

  const getUpcomingReminders = useCallback((daysAhead: number = 7) => {
    return simpleReminderService.getUpcomingReminders(daysAhead);
  }, []);

  const completeReminder = useCallback((reminderId: string) => {
    simpleReminderService.completeReminder(reminderId);
    refreshReminders();
  }, [refreshReminders]);

  const skipReminder = useCallback((reminderId: string) => {
    simpleReminderService.skipReminder(reminderId);
    refreshReminders();
  }, [refreshReminders]);

  const getAllContacts = useCallback(() => {
    return simpleReminderService.getAllContacts();
  }, []);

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
  };
}

export function useContactReminder(contactId: string) {
  const [nextReminder, setNextReminder] = useState<SimpleReminder | null>(null);
  const [loading, setLoading] = useState(true);

  const loadNextReminder = useCallback(() => {
    if (!contactId) return;
    
    setLoading(true);
    try {
      const reminder = simpleReminderService.getNextReminderForContact(contactId);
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