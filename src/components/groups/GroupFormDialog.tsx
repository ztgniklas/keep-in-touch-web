import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../ui/form';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { ContactGroupService } from '../../services/contact-group.service';
import { ReminderFrequency } from '../../types/models';
import type { ContactGroup } from '../../types/models';

const groupFormSchema = z.object({
  name: z
    .string()
    .min(1, 'Group name is required')
    .max(50, 'Group name must be less than 50 characters'),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Color must be a valid hex color'),
  defaultReminderFrequency: z.union([z.nativeEnum(ReminderFrequency), z.literal('none')]).optional(),
});

type GroupFormData = z.infer<typeof groupFormSchema>;

interface GroupFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group?: ContactGroup;
  onSave: () => void;
}

const defaultColors = [
  '#3B82F6', // Blue
  '#EF4444', // Red
  '#10B981', // Green
  '#F59E0B', // Yellow
  '#8B5CF6', // Purple
  '#F97316', // Orange
  '#06B6D4', // Cyan
  '#84CC16', // Lime
  '#EC4899', // Pink
  '#6B7280', // Gray
];

export const GroupFormDialog: React.FC<GroupFormDialogProps> = ({
  open,
  onOpenChange,
  group,
  onSave,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const groupService = new ContactGroupService();
  const isEditing = !!group;

  const form = useForm<GroupFormData>({
    resolver: zodResolver(groupFormSchema),
    defaultValues: {
      name: '',
      color: '#3B82F6',
      defaultReminderFrequency: 'none',
    },
  });

  useEffect(() => {
    if (group) {
      form.reset({
        name: group.name,
        color: group.color,
        defaultReminderFrequency: group.defaultReminderFrequency as ReminderFrequency || 'none',
      });
    } else {
      form.reset({
        name: '',
        color: '#3B82F6',
        defaultReminderFrequency: 'none',
      });
    }
  }, [group, form]);

  const handleSubmit = async (data: GroupFormData) => {
    try {
      setLoading(true);
      setError(null);

      const groupData = {
        name: data.name,
        color: data.color,
        defaultReminderFrequency: data.defaultReminderFrequency === 'none' ? undefined : data.defaultReminderFrequency,
      };

      let response;
      if (isEditing && group) {
        response = await groupService.updateGroup(group.id, groupData);
      } else {
        response = await groupService.createGroup(groupData);
      }

      if (response.success) {
        onSave();
        onOpenChange(false);
      } else {
        setError(response.message || 'Failed to save group');
      }
    } catch (err) {
      setError('An unexpected error occurred');
      console.error('Error saving group:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    form.reset();
    setError(null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Edit Group' : 'Create New Group'}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Group Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter group name"
                      {...field}
                      disabled={loading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="color"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Color</FormLabel>
                  <FormControl>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-2">
                        <div
                          className="w-8 h-8 rounded-full border-2 border-border"
                          style={{ backgroundColor: field.value }}
                        />
                        <Input
                          type="color"
                          {...field}
                          disabled={loading}
                          className="w-20 h-8 p-1 border rounded"
                        />
                      </div>
                      <div className="grid grid-cols-5 gap-2">
                        {defaultColors.map((color) => (
                          <button
                            key={color}
                            type="button"
                            className={`w-8 h-8 rounded-full border-2 transition-all ${
                              field.value === color
                                ? 'border-primary scale-110'
                                : 'border-border hover:scale-105'
                            }`}
                            style={{ backgroundColor: color }}
                            onClick={() => field.onChange(color)}
                            disabled={loading}
                          />
                        ))}
                      </div>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="defaultReminderFrequency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Default Reminder Frequency (Optional)</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                    disabled={loading}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select frequency" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value={ReminderFrequency.DAILY}>Daily</SelectItem>
                      <SelectItem value={ReminderFrequency.WEEKLY}>Weekly</SelectItem>
                      <SelectItem value={ReminderFrequency.BIWEEKLY}>Bi-weekly</SelectItem>
                      <SelectItem value={ReminderFrequency.MONTHLY}>Monthly</SelectItem>
                      <SelectItem value={ReminderFrequency.QUARTERLY}>Quarterly</SelectItem>
                      <SelectItem value={ReminderFrequency.YEARLY}>Yearly</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {error && (
              <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
                {error}
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={handleCancel}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Saving...' : isEditing ? 'Update Group' : 'Create Group'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};