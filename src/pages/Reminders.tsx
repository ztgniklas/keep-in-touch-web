import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Settings, Bell } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { 
  ReminderList, 
  ReminderSettings, 
  ReminderFormDialog, 
  RescheduleDialog 
} from '../components/reminders';
import { NotificationSettings } from '../components/notifications';
import { ErrorDisplay } from '../components/error/ErrorDisplay';
import { LoadingState } from '../components/ui/loading';
import { ReminderService } from '../services/reminder.service';
import { ContactService } from '../services/contact.service';
import { ReminderRepository } from '../database/repositories/reminder.repository';
import { ContactRepository } from '../database/repositories/contact.repository';
import { useNotifications } from '../hooks/useNotifications';
import { useAsyncOperation } from '../hooks/useErrorHandling';
import { Reminder, Contact, ReminderFrequency } from '../types/models';

const Reminders: React.FC = () => {
  const [reminders, setReminders] = useState<(Reminder & { contact: Contact })[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedReminder, setSelectedReminder] = useState<(Reminder & { contact: Contact }) | null>(null);

  // Initialize services
  const reminderRepository = new ReminderRepository();
  const contactRepository = new ContactRepository();
  const reminderService = new ReminderService(reminderRepository, contactRepository);
  const contactService = new ContactService(contactRepository);
  
  // Notification hook
  const { scheduleReminder, cancelReminder } = useNotifications();
  
  // Error handling hooks
  const {
    isLoading,
    error,
    execute: executeWithErrorHandling,
    showSuccessToast,
    showErrorToast,
  } = useAsyncOperation({
    showToast: true,
    toastTitle: 'Reminders',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = useCallback(async () => {
    await executeWithErrorHandling(
      async () => {
        const [overdueReminders, upcomingReminders, contactsResponse] = await Promise.all([
          reminderService.getOverdueReminders(),
          reminderService.getUpcomingReminders(7), // Get reminders for next 7 days
          contactService.getAllContacts(),
        ]);
        
        // Combine overdue and upcoming reminders, removing duplicates
        const combinedReminders = [...overdueReminders, ...upcomingReminders];
        const uniqueReminders = combinedReminders.filter((reminder, index, self) => 
          index === self.findIndex(r => r.id === reminder.id)
        );
        
        setReminders(uniqueReminders as (Reminder & { contact: Contact })[]);
        setContacts(contactsResponse.data || []);
      },
      { operation: 'loadRemindersData' },
      { toastTitle: 'Loading Error' }
    );
  }, [reminderService, contactService, executeWithErrorHandling]);

  const handleCreateReminder = async (data: {
    contactId: string;
    frequency: ReminderFrequency;
    customFrequencyDays?: number;
    scheduledDate: Date;
  }) => {
    await executeWithErrorHandling(
      async () => {
        const newReminder = await reminderService.createReminder(data);
        
        // Schedule notification for the new reminder
        if (newReminder) {
          const reminderWithContact = newReminder as Reminder & { contact: Contact };
          await scheduleReminder(reminderWithContact);
        }
        
        await loadData(); // Refresh the list
        showSuccessToast('Reminder created successfully');
      },
      { operation: 'createReminder', contactId: data.contactId },
      { toastTitle: 'Create Reminder' }
    );
  };

  const handleEditReminder = async (data: {
    contactId: string;
    frequency: ReminderFrequency;
    customFrequencyDays?: number;
    scheduledDate: Date;
  }) => {
    if (!selectedReminder) return;
    
    try {
      await reminderService.updateReminder(selectedReminder.id, {
        frequency: data.frequency,
        customFrequencyDays: data.customFrequencyDays,
        scheduledDate: data.scheduledDate,
      });
      await loadData(); // Refresh the list
      setSelectedReminder(null);
    } catch (err) {
      console.error('Failed to update reminder:', err);
      throw new Error('Failed to update reminder');
    }
  };

  const handleSkipReminder = async (reminderId: string) => {
    await executeWithErrorHandling(
      async () => {
        // Cancel notification for the current reminder
        cancelReminder(reminderId);
        
        const newReminder = await reminderService.skipReminder(reminderId);
        
        // Schedule notification for the new reminder
        if (newReminder) {
          const reminderWithContact = newReminder as Reminder & { contact: Contact };
          await scheduleReminder(reminderWithContact);
        }
        
        await loadData(); // Refresh the list
        showSuccessToast('Reminder skipped successfully');
      },
      { operation: 'skipReminder', reminderId },
      { toastTitle: 'Skip Reminder' }
    );
  };

  const handleCompleteReminder = async (reminderId: string) => {
    try {
      // Cancel notification for the current reminder
      cancelReminder(reminderId);
      
      const result = await reminderService.completeReminder(reminderId);
      
      // Schedule notification for the next reminder
      if (result.next) {
        const reminderWithContact = result.next as Reminder & { contact: Contact };
        await scheduleReminder(reminderWithContact);
      }
      
      await loadData(); // Refresh the list
    } catch (err) {
      console.error('Failed to complete reminder:', err);
      setError('Failed to complete reminder. Please try again.');
    }
  };

  const handleRescheduleReminder = async (reminderId: string, newDate: Date) => {
    try {
      const updatedReminder = await reminderService.rescheduleReminder(reminderId, newDate);
      
      // Reschedule notification
      if (updatedReminder) {
        const reminderWithContact = updatedReminder as Reminder & { contact: Contact };
        await scheduleReminder(reminderWithContact);
      }
      
      await loadData(); // Refresh the list
    } catch (err) {
      console.error('Failed to reschedule reminder:', err);
      throw new Error('Failed to reschedule reminder');
    }
  };

  const handleEditReminderClick = (reminderId: string) => {
    const reminder = reminders.find(r => r.id === reminderId);
    if (reminder) {
      setSelectedReminder(reminder);
    }
  };

  const handleSaveSettings = async (settings: any) => {
    // In a real app, you would save these settings to a backend or local storage
    console.log('Saving reminder settings:', settings);
    // For now, just simulate a successful save
    await new Promise(resolve => setTimeout(resolve, 1000));
  };

  // Show loading state on initial load
  if (isLoading && reminders.length === 0) {
    return <LoadingState message="Loading reminders..." />;
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* Show error if there's a critical error */}
      {error && reminders.length === 0 && (
        <ErrorDisplay
          error={error}
          title="Failed to Load Reminders"
          variant="card"
          showRetry
          onRetry={loadData}
          className="mb-6"
        />
      )}

      <Tabs defaultValue="reminders" className="space-y-6">
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="reminders">Reminders</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
          </TabsList>
          
          <ReminderFormDialog
            trigger={
              <Button className="flex items-center space-x-2" disabled={isLoading}>
                <Plus className="w-4 h-4" />
                <span>New Reminder</span>
              </Button>
            }
            contacts={contacts}
            onSubmit={handleCreateReminder}
            loading={isLoading}
            error={error?.message}
          />
        </div>

        <TabsContent value="reminders" className="space-y-6">
          <ReminderList
            reminders={reminders}
            loading={isLoading}
            error={error?.message}
            onSkipReminder={handleSkipReminder}
            onCompleteReminder={handleCompleteReminder}
            onRescheduleReminder={(reminderId) => {
              const reminder = reminders.find(r => r.id === reminderId);
              if (reminder) {
                // This will be handled by the RescheduleDialog component
                // We need to pass the reminder to it
              }
            }}
            onEditReminder={handleEditReminderClick}
            onRefresh={loadData}
          />
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <ReminderSettings
            onSave={handleSaveSettings}
            loading={isLoading}
            error={error?.message}
          />
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <NotificationSettings />
        </TabsContent>
      </Tabs>

      {/* Edit Reminder Dialog */}
      {selectedReminder && (
        <ReminderFormDialog
          trigger={<div />} // Hidden trigger since we control open state
          contacts={contacts}
          reminder={selectedReminder}
          onSubmit={handleEditReminder}
          loading={isLoading}
          error={error?.message}
        />
      )}
    </div>
  );
};

export default Reminders;