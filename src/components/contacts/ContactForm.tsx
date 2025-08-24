import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { GroupSelector } from '@/components/groups/GroupSelector';
import type {
  CreateContactFormData,
  UpdateContactFormData,
} from '@/types/forms';
import {
  CreateContactFormSchema,
  UpdateContactFormSchema,
} from '@/types/forms';
import type { Contact } from '@/types/models';
import { ReminderFrequency } from '@/types/models';
import { Loader2 } from 'lucide-react';

interface ContactFormProps {
  mode: 'create' | 'edit';
  contact?: Contact;
  onSubmit: (data: CreateContactFormData | UpdateContactFormData) => Promise<void>;
  onCancel?: () => void;
  isLoading?: boolean;
}

export function ContactForm({
  mode,
  contact,
  onSubmit,
  onCancel,
  isLoading = false,
}: ContactFormProps) {
  const isEditMode = mode === 'edit';
  
  const form = useForm<CreateContactFormData | UpdateContactFormData>({
    resolver: zodResolver(
      isEditMode ? UpdateContactFormSchema : CreateContactFormSchema
    ),
    defaultValues: isEditMode && contact
      ? {
          name: contact.name,
          email: contact.email || '',
          phone: contact.phone || '',
          reminderFrequency: contact.reminderFrequency,
          groupIds: contact.groups?.map(group => group.id) || [],
        }
      : {
          name: '',
          groupIds: [],
        },
  });

  const handleSubmit = async (data: CreateContactFormData | UpdateContactFormData) => {
    try {
      await onSubmit(data);
      if (!isEditMode) {
        form.reset();
      }
    } catch (error) {
      // Error handling is managed by the parent component
      console.error('Form submission error:', error);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name *</FormLabel>
              <FormControl>
                <Input
                  placeholder="Enter contact name"
                  {...field}
                  disabled={isLoading}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="groupIds"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Groups</FormLabel>
              <FormControl>
                <GroupSelector
                  selectedGroupIds={field.value || []}
                  onSelectionChange={field.onChange}
                  disabled={isLoading}
                  placeholder="Select groups for this contact"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {isEditMode && (
          <>
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="Enter email address"
                      {...field}
                      disabled={isLoading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone</FormLabel>
                  <FormControl>
                    <Input
                      type="tel"
                      placeholder="Enter phone number"
                      {...field}
                      disabled={isLoading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="reminderFrequency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reminder Frequency</FormLabel>
                  <FormControl>
                    <select
                      {...field}
                      disabled={isLoading}
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="">Select frequency</option>
                      <option value={ReminderFrequency.DAILY}>Daily</option>
                      <option value={ReminderFrequency.WEEKLY}>Weekly</option>
                      <option value={ReminderFrequency.BIWEEKLY}>Bi-weekly</option>
                      <option value={ReminderFrequency.MONTHLY}>Monthly</option>
                      <option value={ReminderFrequency.QUARTERLY}>Quarterly</option>
                      <option value={ReminderFrequency.YEARLY}>Yearly</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        )}

        <div className="flex gap-2 pt-4">
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEditMode ? 'Update Contact' : 'Create Contact'}
          </Button>
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
              Cancel
            </Button>
          )}
        </div>
      </form>
    </Form>
  );
}