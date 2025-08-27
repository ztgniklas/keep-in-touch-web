import { useCreateContact, useUpdateContact } from '@/hooks/useContacts';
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
  const createContactMutation = useCreateContact();
  const updateContactMutation = useUpdateContact();

  const handleSubmit = async (data: CreateContactFormData | UpdateContactFormData) => {
    if (mode === 'create') {
      createContactMutation.mutate(data as CreateContactFormData, {
        onSuccess: (response) => {
          if (response.success) {
            onSuccess?.(response.data);
            onOpenChange(false);
          }
        },
      });
    } else if (mode === 'edit' && contact) {
      updateContactMutation.mutate({ id: contact.id, updates: data as UpdateContactFormData }, {
        onSuccess: (response) => {
          if (response.success) {
            onSuccess?.(response.data);
            onOpenChange(false);
          }
        },
      });
    } else {
      console.error('Invalid form mode or missing contact data');
    }
  };

  const handleCancel = () => {
    onOpenChange(false);
  };

  const isLoading = createContactMutation.isPending || updateContactMutation.isPending;
  const error = createContactMutation.error || updateContactMutation.error;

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
            {error.message}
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