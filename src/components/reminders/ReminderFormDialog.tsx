import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Calendar, Clock, User, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '../ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Input } from '../ui/input';
import { Alert, AlertDescription } from '../ui/alert';
import { ReminderFrequency, Contact, Reminder } from '../../types/models';

const reminderFormSchema = z
  .object({
    contactId: z.string().min(1, 'Contact is required'),
    frequency: z.nativeEnum(ReminderFrequency),
    customFrequencyDays: z.number().min(1).max(365).optional(),
    scheduledDate: z.string().min(1, 'Scheduled date is required'),
    scheduledTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format'),
  })
  .refine(
    (data) => {
      if (data.frequency === ReminderFrequency.CUSTOM) {
        return data.customFrequencyDays !== undefined && data.customFrequencyDays > 0;
      }
      return true;
    },
    {
      message: 'Custom frequency days must be provided when frequency is custom',
      path: ['customFrequencyDays'],
    }
  );

type ReminderFormData = z.infer<typeof reminderFormSchema>;

interface ReminderFormDialogProps {
  trigger: React.ReactNode;
  contacts: Contact[];
  reminder?: Reminder & { contact: Contact };
  onSubmit: (data: {
    contactId: string;
    frequency: ReminderFrequency;
    customFrequencyDays?: number;
    scheduledDate: Date;
  }) => Promise<void>;
  loading?: boolean;
  error?: string;
}

export const ReminderFormDialog: React.FC<ReminderFormDialogProps> = ({
  trigger,
  contacts,
  reminder,
  onSubmit,
  loading = false,
  error,
}) => {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditing = !!reminder;

  const form = useForm<ReminderFormData>({
    resolver: zodResolver(reminderFormSchema),
    defaultValues: {
      contactId: reminder?.contactId || '',
      frequency: reminder ? JSON.parse(reminder.frequency) : ReminderFrequency.WEEKLY,
      customFrequencyDays: reminder?.customFrequencyDays || undefined,
      scheduledDate: reminder 
        ? new Date(reminder.scheduledDate).toISOString().split('T')[0]
        : new Date().toISOString().split('T')[0],
      scheduledTime: reminder 
        ? new Date(reminder.scheduledDate).toTimeString().slice(0, 5)
        : '09:00',
    },
  });

  const watchedFrequency = form.watch('frequency');

  useEffect(() => {
    if (open && reminder) {
      form.reset({
        contactId: reminder.contactId,
        frequency: JSON.parse(reminder.frequency),
        customFrequencyDays: reminder.customFrequencyDays || undefined,
        scheduledDate: new Date(reminder.scheduledDate).toISOString().split('T')[0],
        scheduledTime: new Date(reminder.scheduledDate).toTimeString().slice(0, 5),
      });
    }
  }, [open, reminder, form]);

  const handleSubmit = async (data: ReminderFormData) => {
    setIsSubmitting(true);
    
    try {
      // Combine date and time
      const scheduledDateTime = new Date(`${data.scheduledDate}T${data.scheduledTime}`);
      
      await onSubmit({
        contactId: data.contactId,
        frequency: data.frequency,
        customFrequencyDays: data.customFrequencyDays,
        scheduledDate: scheduledDateTime,
      });
      
      setOpen(false);
      form.reset();
    } catch (error) {
      console.error('Failed to save reminder:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getFrequencyDescription = (frequency: ReminderFrequency) => {
    switch (frequency) {
      case ReminderFrequency.DAILY:
        return 'Reminder will repeat daily';
      case ReminderFrequency.WEEKLY:
        return 'Reminder will repeat weekly';
      case ReminderFrequency.BIWEEKLY:
        return 'Reminder will repeat every two weeks';
      case ReminderFrequency.MONTHLY:
        return 'Reminder will repeat monthly';
      case ReminderFrequency.QUARTERLY:
        return 'Reminder will repeat every three months';
      case ReminderFrequency.YEARLY:
        return 'Reminder will repeat yearly';
      case ReminderFrequency.CUSTOM:
        return 'Reminder will repeat based on custom days';
      default:
        return '';
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Calendar className="w-5 h-5" />
            <span>{isEditing ? 'Edit Reminder' : 'Create New Reminder'}</span>
          </DialogTitle>
          <DialogDescription>
            {isEditing 
              ? 'Update the reminder details below.'
              : 'Set up a new reminder to stay connected with your contacts.'
            }
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="contactId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contact</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    defaultValue={field.value}
                    disabled={isEditing}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a contact">
                          {field.value && (
                            <div className="flex items-center space-x-2">
                              <User className="w-4 h-4" />
                              <span>
                                {contacts.find(c => c.id === field.value)?.name || 'Unknown Contact'}
                              </span>
                            </div>
                          )}
                        </SelectValue>
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {contacts.map((contact) => (
                        <SelectItem key={contact.id} value={contact.id}>
                          <div className="flex items-center space-x-2">
                            <User className="w-4 h-4" />
                            <span>{contact.name}</span>
                            {contact.email && (
                              <span className="text-sm text-gray-500">({contact.email})</span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    {isEditing ? 'Contact cannot be changed when editing' : 'Choose the contact for this reminder'}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="frequency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Frequency</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select frequency" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={ReminderFrequency.DAILY}>Daily</SelectItem>
                      <SelectItem value={ReminderFrequency.WEEKLY}>Weekly</SelectItem>
                      <SelectItem value={ReminderFrequency.BIWEEKLY}>Bi-weekly</SelectItem>
                      <SelectItem value={ReminderFrequency.MONTHLY}>Monthly</SelectItem>
                      <SelectItem value={ReminderFrequency.QUARTERLY}>Quarterly</SelectItem>
                      <SelectItem value={ReminderFrequency.YEARLY}>Yearly</SelectItem>
                      <SelectItem value={ReminderFrequency.CUSTOM}>Custom</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    {getFrequencyDescription(watchedFrequency)}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {watchedFrequency === ReminderFrequency.CUSTOM && (
              <FormField
                control={form.control}
                name="customFrequencyDays"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Custom Days</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="1"
                        max="365"
                        placeholder="Enter number of days"
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormDescription>
                      Number of days between reminders (1-365)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="scheduledDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        {...field}
                        min={new Date().toISOString().split('T')[0]}
                      />
                    </FormControl>
                    <FormDescription>
                      When to send the reminder
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="scheduledTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Time</FormLabel>
                    <FormControl>
                      <Input
                        type="time"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Time of day
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || loading}
                className="flex items-center space-x-2"
              >
                <Calendar className="w-4 h-4" />
                <span>{isSubmitting ? 'Saving...' : (isEditing ? 'Update Reminder' : 'Create Reminder')}</span>
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};