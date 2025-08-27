import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bell, Calendar, User, CheckCircle, SkipForward, AlertCircle } from 'lucide-react';
import { useIndexedDBReminders, SimpleReminder } from '@/hooks/useIndexedDBReminders';

interface ReminderCardProps {
  reminder: SimpleReminder;
  onComplete: (id: string) => void;
  onSkip: (id: string) => void;
}

function ReminderCard({ reminder, onComplete, onSkip }: ReminderCardProps) {
  const formatReminderTime = (date: Date) => {
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffTime < 0) {
      const overdueDays = Math.abs(diffDays);
      if (overdueDays === 1) return '1 day overdue';
      return `${overdueDays} days overdue`;
    }
    
    if (diffDays === 0) return 'Due today';
    if (diffDays === 1) return 'Due tomorrow';
    if (diffDays < 7) return `Due in ${diffDays} days`;
    return `Due in ${Math.ceil(diffDays / 7)} weeks`;
  };

  const isOverdue = reminder.scheduledDate < new Date();
  const isDueToday = Math.ceil((reminder.scheduledDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) === 0;

  return (
    <Card className={`p-4 ${isOverdue ? 'border-red-200 bg-red-50' : isDueToday ? 'border-orange-200 bg-orange-50' : ''}`}>
      <div className="space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <h3 className="font-semibold">{reminder.contactName}</h3>
          </div>
          <div className="flex items-center gap-2">
            {isOverdue && <AlertCircle className="h-4 w-4 text-red-500" />}
            <Badge variant={isOverdue ? "destructive" : isDueToday ? "default" : "secondary"}>
              {reminder.frequency}
            </Badge>
          </div>
        </div>

        {/* Timing */}
        <div className="flex items-center gap-2 text-sm">
          <Calendar className="h-3 w-3" />
          <span className={isOverdue ? 'text-red-600 font-medium' : isDueToday ? 'text-orange-600 font-medium' : 'text-muted-foreground'}>
            {formatReminderTime(reminder.scheduledDate)}
          </span>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <Button 
            size="sm" 
            className="flex-1"
            onClick={() => onComplete(reminder.id)}
          >
            <CheckCircle className="h-3 w-3 mr-1" />
            Mark as Contacted
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => onSkip(reminder.id)}
          >
            <SkipForward className="h-3 w-3 mr-1" />
            Skip
          </Button>
        </div>
      </div>
    </Card>
  );
}

function RemindersSimple() {
  const { 
    reminders, 
    loading, 
    completeReminder, 
    skipReminder, 
    getOverdueReminders, 
    getUpcomingReminders 
  } = useIndexedDBReminders();

  const [filter, setFilter] = useState<'all' | 'overdue' | 'upcoming'>('all');
  const [overdueReminders, setOverdueReminders] = useState<SimpleReminder[]>([]);
  const [upcomingReminders, setUpcomingReminders] = useState<SimpleReminder[]>([]);

  // Load filtered reminders
  useEffect(() => {
    const loadFilteredReminders = () => {
      const overdue = getOverdueReminders();
      const upcoming = getUpcomingReminders(7);
      setOverdueReminders(overdue);
      setUpcomingReminders(upcoming);
    };
    
    loadFilteredReminders();
  }, [getOverdueReminders, getUpcomingReminders, reminders]);

  const handleComplete = async (reminderId: string) => {
    await completeReminder(reminderId);
  };

  const handleSkip = async (reminderId: string) => {
    await skipReminder(reminderId);
  };

  const getFilteredReminders = () => {
    switch (filter) {
      case 'overdue':
        return overdueReminders;
      case 'upcoming':
        return upcomingReminders;
      default:
        return reminders;
    }
  };

  const filteredReminders = getFilteredReminders();
  const overdueCount = overdueReminders.length;
  const upcomingCount = upcomingReminders.length;

  if (loading) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Reminders</h1>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="bg-gray-200 rounded-lg h-32"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reminders</h1>
          <p className="text-muted-foreground mt-1">
            Stay connected with your contacts
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            {reminders.length} active reminders
          </span>
        </div>
      </div>

      {/* Filter Buttons */}
      <div className="flex gap-2">
        <Button
          variant={filter === 'all' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilter('all')}
        >
          All ({reminders.length})
        </Button>
        <Button
          variant={filter === 'overdue' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilter('overdue')}
          className={overdueCount > 0 ? 'text-red-600 border-red-200' : ''}
        >
          <AlertCircle className="h-3 w-3 mr-1" />
          Overdue ({overdueCount})
        </Button>
        <Button
          variant={filter === 'upcoming' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilter('upcoming')}
        >
          <Calendar className="h-3 w-3 mr-1" />
          Next 7 Days ({upcomingCount})
        </Button>
      </div>

      {/* Reminders List */}
      <div className="space-y-4">
        {filteredReminders.length === 0 ? (
          <div className="text-center py-12">
            <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium text-muted-foreground mb-2">
              {filter === 'all' ? 'No reminders' : `No ${filter} reminders`}
            </h3>
            <p className="text-muted-foreground">
              {filter === 'all' 
                ? 'All caught up! Your reminders will appear here.'
                : `No ${filter} reminders at the moment.`
              }
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredReminders.map((reminder) => (
              <ReminderCard
                key={reminder.id}
                reminder={reminder}
                onComplete={handleComplete}
                onSkip={handleSkip}
              />
            ))}
          </div>
        )}
      </div>

      {/* Summary */}
      {filteredReminders.length > 0 && (
        <div className="text-sm text-muted-foreground text-center py-4 border-t">
          Showing {filteredReminders.length} reminder{filteredReminders.length !== 1 ? 's' : ''}
          {filter !== 'all' && ` (${filter})`}
        </div>
      )}
    </div>
  );
}

export default RemindersSimple;