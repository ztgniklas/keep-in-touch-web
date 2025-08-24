import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ContactForm } from './ContactForm';
import type { Contact } from '@/types/models';
import type { CreateContactFormData, UpdateContactFormData } from '@/types/forms';
import { ContactService } from '@/services/contact.service';

const contactService = new ContactService();

interface ContactFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'edit';
  contact?: Contact;
  onSuccess?: (contact: Contact) => void;
}

export function ContactFormDialog({
  open,
  onOpenChange,
  mode,
  contact,
  onSuccess,
}: ContactFormDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (data: CreateContactFormData | UpdateContactFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      let response;

      if (mode === 'create') {
        response = await contactService.createContact(data as CreateContactFormData);
      } else if (mode === 'edit' && contact) {
        response = await contactService.updateContact(contact.id, data as UpdateContactFormData);
      } else {
        throw new Error('Invalid form mode or missing contact data');
      }

      if (!response.success) {
        throw new Error(response.message);
      }

      onSuccess?.(response.data);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setError(null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>
            {mode === 'create' ? 'Add New Contact' : 'Edit Contact'}
          </DialogTitle>
          <DialogDescription>
            {mode === 'create'
              ? 'Create a new contact. You can add more details after creation.'
              : 'Update contact information and settings.'}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <ContactForm
          mode={mode}
          contact={contact}
          onSubmit={handleSubmit}
          onCancel={handleCancel}
          isLoading={isLoading}
        />
      </DialogContent>
    </Dialog>
  );
}