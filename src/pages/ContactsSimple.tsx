import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Users, Plus, Mail, Phone } from 'lucide-react';
import { ContactFormDialog } from '@/components/contacts/ContactFormDialog';
import { ContactService } from '@/services/contact.service';
import type { Contact } from '@/types/models';

const contactService = new ContactService();

function Contacts() {
  const [showContactDialog, setShowContactDialog] = useState(false);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadContacts = async () => {
    try {
      setIsLoading(true);
      const response = await contactService.getAllContacts();
      if (response.success) {
        setContacts(response.data);
      }
    } catch (error) {
      console.error('Failed to load contacts:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadContacts();
  }, []);

  const handleContactCreated = () => {
    setShowContactDialog(false);
    loadContacts(); // Refresh the list
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Contacts</h1>
          <Button disabled>
            <Plus className="h-4 w-4 mr-2" />
            Add Contact
          </Button>
        </div>
        <Card className="p-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-muted border-t-primary mx-auto mb-4" />
            <p className="text-muted-foreground">Loading contacts...</p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Contacts</h1>
        <Button onClick={() => setShowContactDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Contact
        </Button>
      </div>

      {contacts.length === 0 ? (
        /* Empty State */
        <Card className="p-8">
          <div className="text-center">
            <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No contacts yet</h3>
            <p className="text-muted-foreground mb-4">
              Add your first contact to start building your network and setting up reminders.
            </p>
            <Button onClick={() => setShowContactDialog(true)}>Add Your First Contact</Button>
          </div>
        </Card>
      ) : (
        /* Contacts List */
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {contacts.length} contact{contacts.length !== 1 ? 's' : ''}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {contacts.map((contact) => (
              <Card key={contact.id} className="p-4">
                <div className="space-y-3">
                  <div>
                    <h3 className="font-semibold text-lg">{contact.name}</h3>
                    {contact.lastContactDate && (
                      <p className="text-sm text-muted-foreground">
                        Last contact: {new Date(contact.lastContactDate).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  
                  {(contact.email || contact.phone) && (
                    <div className="space-y-1">
                      {contact.email && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Mail className="h-4 w-4" />
                          {contact.email}
                        </div>
                      )}
                      {contact.phone && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Phone className="h-4 w-4" />
                          {contact.phone}
                        </div>
                      )}
                    </div>
                  )}

                  {contact.groups && contact.groups.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {contact.groups.map((group) => (
                        <Badge
                          key={group.id}
                          variant="secondary"
                          className="text-xs"
                          style={{ backgroundColor: `${group.color}20`, borderColor: group.color }}
                        >
                          {group.name}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <div className="text-xs text-muted-foreground">
                    Added {new Date(contact.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Contact Form Dialog */}
      <ContactFormDialog 
        open={showContactDialog} 
        onOpenChange={setShowContactDialog}
        mode="create"
        onSuccess={handleContactCreated}
      />
    </div>
  );
}

export default Contacts;