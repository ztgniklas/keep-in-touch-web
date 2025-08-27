import { useState, useEffect } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Bell, X, Users, Calendar } from 'lucide-react';
import { useIndexedDBReminders, SimpleReminder } from '@/hooks/useIndexedDBReminders';

interface ReminderAlertProps {
  onDismiss?: () => void;
  onViewReminders?: () => void;
}

export function ReminderAlert({ onDismiss, onViewReminders }: ReminderAlertProps) {
  const [overdueReminders, setOverdueReminders] = useState<SimpleReminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState(false);
  const { getOverdueReminders } = useIndexedDBReminders();

  useEffect(() => {
    const loadOverdueReminders = () => {
      try {
        const reminders = getOverdueReminders();
        setOverdueReminders(reminders);
      } catch (error) {
        console.error('Error loading overdue reminders:', error);
      } finally {
        setLoading(false);
      }
    };

    loadOverdueReminders();
  }, [getOverdueReminders]);

  const handleDismiss = () => {
    setDismissed(true);
    onDismiss?.();
  };

  const handleViewReminders = () => {
    onViewReminders?.();
    setDismissed(true);
  };

  // Don't show if loading, dismissed, or no overdue reminders
  if (loading || dismissed || overdueReminders.length === 0) {
    return null;
  }

  const formatOverdueTime = (date: Date) => {
    const now = new Date();
    const diffTime = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return '1 day ago';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`;
    return `${Math.ceil(diffDays / 30)} months ago`;
  };

  return (
    <Alert className="border-orange-200 bg-orange-50 dark:border-orange-800 dark:bg-orange-950">
      <div className="flex items-start justify-between">
        <div className="flex items-start space-x-3 flex-1">
          <Bell className="h-5 w-5 text-orange-600 dark:text-orange-400 mt-0.5" />
          <div className="flex-1 space-y-2">
            <AlertTitle className="text-orange-800 dark:text-orange-200">
              {overdueReminders.length === 1 
                ? 'You have 1 overdue reminder' 
                : `You have ${overdueReminders.length} overdue reminders`
              }
            </AlertTitle>
            <AlertDescription className="text-orange-700 dark:text-orange-300">
              <div className="space-y-2">
                <p>It's time to reach out to these contacts:</p>
                <div className="space-y-1">
                  {overdueReminders.slice(0, 3).map((reminder) => (
                    <div key={reminder.id} className="flex items-center justify-between text-sm">
                      <div className="flex items-center space-x-2">
                        <Users className="h-3 w-3" />
                        <span className="font-medium">{reminder.contactName}</span>
                      </div>
                      <div className="flex items-center space-x-1 text-xs">
                        <Calendar className="h-3 w-3" />
                        <span>{formatOverdueTime(reminder.scheduledDate)}</span>
                      </div>
                    </div>
                  ))}
                  {overdueReminders.length > 3 && (
                    <div className="text-sm text-orange-600 dark:text-orange-400">
                      And {overdueReminders.length - 3} more...
                    </div>
                  )}
                </div>
              </div>
            </AlertDescription>
            <div className="flex items-center space-x-2 pt-2">
              <Button 
                size="sm" 
                onClick={handleViewReminders}
                className="bg-orange-600 hover:bg-orange-700 text-white"
              >
                View All Reminders
              </Button>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={handleDismiss}
                className="border-orange-300 text-orange-700 hover:bg-orange-100 dark:border-orange-700 dark:text-orange-300 dark:hover:bg-orange-900"
              >
                Dismiss
              </Button>
            </div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDismiss}
          className="text-orange-600 hover:text-orange-800 hover:bg-orange-100 dark:text-orange-400 dark:hover:text-orange-200 dark:hover:bg-orange-900 p-1 h-auto"
          aria-label="Dismiss reminder alert"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </Alert>
  );
}