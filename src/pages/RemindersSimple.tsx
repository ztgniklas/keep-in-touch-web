import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Bell, Plus } from 'lucide-react';
import { SimpleReminderDialog } from '@/components/reminders/SimpleReminderDialog';

function Reminders() {
  const [showReminderDialog, setShowReminderDialog] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Reminders</h1>
        <Button onClick={() => setShowReminderDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Reminder
        </Button>
      </div>

      {/* Empty State */}
      <Card className="p-8">
        <div className="text-center">
          <Bell className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">No reminders yet</h3>
          <p className="text-muted-foreground mb-4">
            Start by adding contacts to create reminders for staying in touch.
          </p>
          <Button onClick={() => navigate('/contacts')}>Get Started</Button>
        </div>
      </Card>

      {/* Reminder Form Dialog */}
      <SimpleReminderDialog 
        open={showReminderDialog} 
        onOpenChange={setShowReminderDialog}
        mode="create"
        onSuccess={() => {
          console.log('Reminder created successfully!');
        }}
      />
    </div>
  );
}

export default Reminders;