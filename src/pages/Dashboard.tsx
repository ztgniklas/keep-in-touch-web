import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, Bell, Calendar, Plus } from 'lucide-react';
import { ContactFormDialog } from '@/components/contacts/ContactFormDialog';

function Dashboard() {
  const [showContactDialog, setShowContactDialog] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <Button onClick={() => setShowContactDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Quick Add Contact
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="p-6">
          <div className="flex items-center">
            <Users className="h-4 w-4 text-muted-foreground" />
            <h3 className="ml-2 text-sm font-medium">Total Contacts</h3>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">
              No contacts added yet
            </p>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center">
            <Bell className="h-4 w-4 text-muted-foreground" />
            <h3 className="ml-2 text-sm font-medium">Active Reminders</h3>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">
              No reminders set
            </p>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <h3 className="ml-2 text-sm font-medium">This Week</h3>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">
              Contacts to reach out to
            </p>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center">
            <Users className="h-4 w-4 text-muted-foreground" />
            <h3 className="ml-2 text-sm font-medium">Groups</h3>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">
              Contact groups created
            </p>
          </div>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Recent Activity</h3>
          <div className="text-center py-8 text-muted-foreground">
            <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No recent activity</p>
            <p className="text-sm">Start by adding your first contact!</p>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Upcoming Reminders</h3>
          <div className="text-center py-8 text-muted-foreground">
            <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No upcoming reminders</p>
            <p className="text-sm">Add contacts to get started with reminders</p>
          </div>
        </Card>
      </div>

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

export default Dashboard;