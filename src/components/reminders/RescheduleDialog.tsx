import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Calendar, Clock } from 'lucide-react';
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
import { Input } from '../ui/input';
import { Alert, AlertDescription } from '../ui/alert';
import { Reminder, Contact } from '../../types/models';

const rescheduleFormSchema = z.object({
  scheduledDate: z.string().min(1, 'Scheduled date is required'),
  scheduledTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format'),
});

type RescheduleFormData = z.infer<typeof rescheduleFormSchema>;

interface RescheduleDialogProps {
  trigger: React.ReactNode;
  reminder: Reminder & { contact: Contact };
  onReschedule: (reminderId: string, newDate: Date) => Promise<void>;
  loading?: boolean;
  error?: string;
}

export const RescheduleDialog: React.FC<RescheduleDialogProps> = ({
  trigger,
  reminder,
  onReschedule,
  loading = false,
  error,
}) => {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<RescheduleFormData>({
    resolver: zodResolver(rescheduleFormSchema),
    defaultValues: {
      scheduledDate: new Date(reminder.scheduledDate).toISOString().split('T')[0],
      scheduledTime: new Date(reminder.scheduledDate).toTimeString().slice(0, 5),
    },
  });

  const handleSubmit = async (data: RescheduleFormData) => {
    setIsSubmitting(true);
    
    try {
      // Combine date and time
      const scheduledDateTime = new Date(`${data.scheduledDate}T${data.scheduledTime}`);
      
      await onReschedule(reminder.id, scheduledDateTime);
      
      setOpen(false);
    } catch (error) {
      console.error('Failed to reschedule reminder:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getQuickRescheduleOptions = () => {
    const now = new Date();
    const options = [
      {
        label: 'Tomorrow',
        date: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      },
      {
        label: 'Next Week',
        date: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
      },
      {
        label: 'Next Month',
        date: new Date(now.getFullYear(), now.getMonth() + 1, now.getDate()),
      },
    ];

    return options;
  };

  const handleQuickReschedule = (date: Date) => {
    const currentTime = form.getValues('scheduledTime');
    form.setValue('scheduledDate', date.toISOString().split('T')[0]);
    form.setValue('scheduledTime', currentTime);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Calendar className="w-5 h-5" />
            <span>Reschedule Reminder</span>
          </DialogTitle>
          <DialogDescription>
            Reschedule the reminder for <strong>{reminder.contact.name}</strong>
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            {/* Quick Reschedule Options */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Quick Options</label>
              <div className="flex flex-wrap gap-2">
                {getQuickRescheduleOptions().map((option) => (
                  <Button
                    key={option.label}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuickReschedule(option.date)}
                    className="text-xs"
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
            </div>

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
                      New reminder date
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

            {/* Current vs New Schedule */}
            <div className="bg-gray-50 p-3 rounded-lg space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Current:</span>
                <span className="font-medium">
                  {new Date(reminder.scheduledDate).toLocaleDateString()} at{' '}
                  {new Date(reminder.scheduledDate).toLocaleTimeString([], { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">New:</span>
                <span className="font-medium">
                  {form.watch('scheduledDate') && form.watch('scheduledTime') && (
                    <>
                      {new Date(`${form.watch('scheduledDate')}T${form.watch('scheduledTime')}`).toLocaleDateString()} at{' '}
                      {new Date(`${form.watch('scheduledDate')}T${form.watch('scheduledTime')}`).toLocaleTimeString([], { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </>
                  )}
                </span>
              </div>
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
                <Clock className="w-4 h-4" />
                <span>{isSubmitting ? 'Rescheduling...' : 'Reschedule'}</span>
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};