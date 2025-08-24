import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, ArrowLeft } from 'lucide-react';
import { 
  CreateContactForm, 
  ContactFormDialog, 
  ContactList, 
  ContactDetailView 
} from '@/components/contacts';
import type { Contact } from '@/types/models';

type ViewMode = 'list' | 'detail';

function Contacts() {
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);

  const handleContactCreated = (contact: Contact) => {
    // The ContactList component will handle refreshing the list
    setShowCreateDialog(false);
  };

  const handleContactView = (contact: Contact) => {
    setSelectedContactId(contact.id);
    setViewMode('detail');
  };

  const handleContactEdit = (contact: Contact) => {
    setEditingContact(contact);
    setShowCreateDialog(true);
  };

  const handleBackToList = () => {
    setViewMode('list');
    setSelectedContactId(null);
  };

  if (viewMode === 'detail' && selectedContactId) {
    return (
      <ContactDetailView
        contactId={selectedContactId}
        onBack={handleBackToList}
        onEdit={handleContactEdit}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Contacts</h1>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Contact
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Add Form */}
        <div className="lg:col-span-1">
          <CreateContactForm 
            onSuccess={handleContactCreated}
            className="sticky top-6"
          />
        </div>

        {/* Contacts List */}
        <div className="lg:col-span-2">
          <ContactList
            onContactEdit={handleContactEdit}
            onContactView={handleContactView}
          />
        </div>
      </div>

      {/* Contact Form Dialog */}
      <ContactFormDialog
        open={showCreateDialog}
        onOpenChange={(open) => {
          setShowCreateDialog(open);
          if (!open) {
            setEditingContact(null);
          }
        }}
        mode={editingContact ? "edit" : "create"}
        contact={editingContact || undefined}
        onSuccess={handleContactCreated}
      />
    </div>
  );
}export 
default Contacts;