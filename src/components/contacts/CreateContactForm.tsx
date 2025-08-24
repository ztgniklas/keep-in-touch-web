import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import type {
  CreateContactFormData,
} from '@/types/forms';
import {
  CreateContactFormSchema,
} from '@/types/forms';
import type { Contact } from '@/types/models';
import { ContactService } from '@/services/contact.service';
import { Loader2, Plus } from 'lucide-react';

const contactService = new ContactService();

interface CreateContactFormProps {
  onSuccess?: (contact: Contact) => void;
  className?: string;
}

export function CreateContactForm({ onSuccess, className }: CreateContactFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<CreateContactFormData>({
    resolver: zodResolver(CreateContactFormSchema),
    defaultValues: {
      name: '',
    },
  });

  const handleSubmit = async (data: CreateContactFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await contactService.createContact(data);
      if (!response.success) {
        throw new Error(response.message);
      }
      form.reset();
      onSuccess?.(response.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create contact');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Plus className="h-5 w-5" />
          Add New Contact
        </CardTitle>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="mb-4 rounded-md bg-destructive/15 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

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

            <Button type="submit" disabled={isLoading} className="w-full">
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Contact
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}