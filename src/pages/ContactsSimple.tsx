import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, Plus } from 'lucide-react';
import { ContactFormDialog } from '@/components/contacts/ContactFormDialog';

function Contacts() {
  const [showContactDialog, setShowContactDialog] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Contacts</h1>
        <Button onClick={() => setShowContactDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Contact
        </Button>
      </div>

      {/* Empty State */}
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

      {/* Contact Form Dialog */}
      <ContactFormDialog 
        open={showContactDialog} 
        onOpenChange={setShowContactDialog}
        mode="create"
        onSuccess={() => {
          // Optionally refresh data or show success message
          console.log('Contact created successfully!');
        }}
      />
    </div>
  );
}

export default Contacts;