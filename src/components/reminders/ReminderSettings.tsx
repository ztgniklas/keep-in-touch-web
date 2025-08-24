import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Settings, Save, RotateCcw } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '../ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Input } from '../ui/input';
import { Switch } from '../ui/switch';
import { Alert, AlertDescription } from '../ui/alert';
import { ReminderFrequency } from '../../types/models';

const reminderSettingsSchema = z.object({
  defaultFrequency: z.nativeEnum(ReminderFrequency),
  customDefaultDays: z.number().min(1).max(365).optional(),
  enableNotifications: z.boolean(),
  notificationTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format'),
  skipWeekends: z.boolean(),
  autoRescheduleSkipped: z.boolean(),
  maxOverdueDays: z.number().min(1).max(90),
});

type ReminderSettingsFormData = z.infer<typeof reminderSettingsSchema>;

interface ReminderSettingsProps {
  initialSettings?: Partial<ReminderSettingsFormData>;
  onSave: (settings: ReminderSettingsFormData) => Promise<void>;
  loading?: boolean;
  error?: string;
}

const defaultSettings: ReminderSettingsFormData = {
  defaultFrequency: ReminderFrequency.WEEKLY,
  customDefaultDays: 7,
  enableNotifications: true,
  notificationTime: '09:00',
  skipWeekends: false,
  autoRescheduleSkipped: true,
  maxOverdueDays: 7,
};

export const ReminderSettings: React.FC<ReminderSettingsProps> = ({
  initialSettings = {},
  onSave,
  loading = false,
  error,
}) => {
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const form = useForm<ReminderSettingsFormData>({
    resolver: zodResolver(reminderSettingsSchema),
    defaultValues: {
      ...defaultSettings,
      ...initialSettings,
    },
  });

  const watchedFrequency = form.watch('defaultFrequency');

  useEffect(() => {
    if (saveSuccess) {
      const timer = setTimeout(() => setSaveSuccess(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [saveSuccess]);

  const handleSave = async (data: ReminderSettingsFormData) => {
    setIsSaving(true);
    setSaveSuccess(false);
    
    try {
      await onSave(data);
      setSaveSuccess(true);
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    form.reset(defaultSettings);
  };

  const getFrequencyDescription = (frequency: ReminderFrequency) => {
    switch (frequency) {
      case ReminderFrequency.DAILY:
        return 'Contact reminders will be scheduled daily';
      case ReminderFrequency.WEEKLY:
        return 'Contact reminders will be scheduled weekly';
      case ReminderFrequency.BIWEEKLY:
        return 'Contact reminders will be scheduled every two weeks';
      case ReminderFrequency.MONTHLY:
        return 'Contact reminders will be scheduled monthly';
      case ReminderFrequency.QUARTERLY:
        return 'Contact reminders will be scheduled every three months';
      case ReminderFrequency.YEARLY:
        return 'Contact reminders will be scheduled yearly';
      case ReminderFrequency.CUSTOM:
        return 'Contact reminders will be scheduled based on custom days';
      default:
        return '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-2">
        <Settings className="w-6 h-6 text-gray-600" />
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Reminder Settings</h2>
          <p className="text-gray-600">Configure default reminder preferences</p>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {saveSuccess && (
        <Alert>
          <AlertDescription>Settings saved successfully!</AlertDescription>
        </Alert>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSave)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Default Reminder Frequency</CardTitle>
              <CardDescription>
                Set the default frequency for new contact reminders
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="defaultFrequency"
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
                  name="customDefaultDays"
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
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notification Settings</CardTitle>
              <CardDescription>
                Configure how and when you receive reminder notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="enableNotifications"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Enable Notifications</FormLabel>
                      <FormDescription>
                        Receive browser notifications for reminders
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="notificationTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notification Time</FormLabel>
                    <FormControl>
                      <Input
                        type="time"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Default time to send daily reminder notifications
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Advanced Settings</CardTitle>
              <CardDescription>
                Additional options for reminder behavior
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="skipWeekends"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Skip Weekends</FormLabel>
                      <FormDescription>
                        Automatically move weekend reminders to Monday
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="autoRescheduleSkipped"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Auto-reschedule Skipped</FormLabel>
                      <FormDescription>
                        Automatically create new reminders when skipping
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="maxOverdueDays"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Max Overdue Days</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="1"
                        max="90"
                        placeholder="Enter number of days"
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormDescription>
                      Number of days before overdue reminders are archived (1-90)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex items-center justify-between pt-6 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              disabled={isSaving}
              className="flex items-center space-x-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset to Defaults</span>
            </Button>

            <Button
              type="submit"
              disabled={isSaving || loading}
              className="flex items-center space-x-2"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
};