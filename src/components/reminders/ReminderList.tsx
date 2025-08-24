import React, { useState, useEffect } from 'react';
import { AlertCircle, Calendar, Clock, Filter } from 'lucide-react';
import { ReminderCard } from './ReminderCard';
import { Button } from '../ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Badge } from '../ui/badge';
import { Alert, AlertDescription } from '../ui/alert';
import { Reminder, ReminderStatus, Contact } from '../../types/models';

interface ReminderListProps {
  reminders: (Reminder & { contact: Contact })[];
  loading?: boolean;
  error?: string;
  onSkipReminder: (reminderId: string) => void;
  onCompleteReminder: (reminderId: string) => void;
  onRescheduleReminder: (reminderId: string) => void;
  onEditReminder: (reminderId: string) => void;
  onRefresh?: () => void;
}

type FilterType = 'all' | 'pending' | 'overdue' | 'upcoming' | 'completed' | 'skipped';
type SortType = 'date-asc' | 'date-desc' | 'name-asc' | 'name-desc';

export const ReminderList: React.FC<ReminderListProps> = ({
  reminders,
  loading = false,
  error,
  onSkipReminder,
  onCompleteReminder,
  onRescheduleReminder,
  onEditReminder,
  onRefresh,
}) => {
  const [filter, setFilter] = useState<FilterType>('all');
  const [sort, setSort] = useState<SortType>('date-asc');
  const [filteredReminders, setFilteredReminders] = useState<(Reminder & { contact: Contact })[]>([]);

  useEffect(() => {
    let filtered = [...reminders];

    // Apply filters
    switch (filter) {
      case 'pending':
        filtered = filtered.filter(r => r.status === ReminderStatus.PENDING);
        break;
      case 'overdue':
        filtered = filtered.filter(r => 
          r.status === ReminderStatus.PENDING && new Date(r.scheduledDate) < new Date()
        );
        break;
      case 'upcoming':
        const now = new Date();
        const nextWeek = new Date();
        nextWeek.setDate(now.getDate() + 7);
        filtered = filtered.filter(r => 
          r.status === ReminderStatus.PENDING && 
          new Date(r.scheduledDate) >= now && 
          new Date(r.scheduledDate) <= nextWeek
        );
        break;
      case 'completed':
        filtered = filtered.filter(r => r.status === ReminderStatus.COMPLETED);
        break;
      case 'skipped':
        filtered = filtered.filter(r => r.status === ReminderStatus.SKIPPED);
        break;
      default:
        // 'all' - no filtering
        break;
    }

    // Apply sorting
    switch (sort) {
      case 'date-asc':
        filtered.sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime());
        break;
      case 'date-desc':
        filtered.sort((a, b) => new Date(b.scheduledDate).getTime() - new Date(a.scheduledDate).getTime());
        break;
      case 'name-asc':
        filtered.sort((a, b) => a.contact.name.localeCompare(b.contact.name));
        break;
      case 'name-desc':
        filtered.sort((a, b) => b.contact.name.localeCompare(a.contact.name));
        break;
    }

    setFilteredReminders(filtered);
  }, [reminders, filter, sort]);

  const getFilterCounts = () => {
    const now = new Date();
    const nextWeek = new Date();
    nextWeek.setDate(now.getDate() + 7);

    return {
      all: reminders.length,
      pending: reminders.filter(r => r.status === ReminderStatus.PENDING).length,
      overdue: reminders.filter(r => 
        r.status === ReminderStatus.PENDING && new Date(r.scheduledDate) < now
      ).length,
      upcoming: reminders.filter(r => 
        r.status === ReminderStatus.PENDING && 
        new Date(r.scheduledDate) >= now && 
        new Date(r.scheduledDate) <= nextWeek
      ).length,
      completed: reminders.filter(r => r.status === ReminderStatus.COMPLETED).length,
      skipped: reminders.filter(r => r.status === ReminderStatus.SKIPPED).length,
    };
  };

  const counts = getFilterCounts();

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">Reminders</h2>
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

  if (error) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">Reminders</h2>
          {onRefresh && (
            <Button onClick={onRefresh} variant="outline">
              Try Again
            </Button>
          )}
        </div>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Reminders</h2>
          <p className="text-gray-600 mt-1">
            Manage your contact reminders and stay connected
          </p>
        </div>
        {onRefresh && (
          <Button onClick={onRefresh} variant="outline" size="sm">
            Refresh
          </Button>
        )}
      </div>

      {/* Filter and Sort Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between bg-gray-50 p-4 rounded-lg">
        <div className="flex flex-wrap gap-2">
          <Button
            variant={filter === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter('all')}
            className="flex items-center space-x-1"
          >
            <span>All</span>
            <Badge variant="secondary" className="ml-1">{counts.all}</Badge>
          </Button>
          
          <Button
            variant={filter === 'pending' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter('pending')}
            className="flex items-center space-x-1"
          >
            <Clock className="w-3 h-3" />
            <span>Pending</span>
            <Badge variant="secondary" className="ml-1">{counts.pending}</Badge>
          </Button>
          
          <Button
            variant={filter === 'overdue' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter('overdue')}
            className="flex items-center space-x-1"
          >
            <AlertCircle className="w-3 h-3" />
            <span>Overdue</span>
            {counts.overdue > 0 && (
              <Badge variant="destructive" className="ml-1">{counts.overdue}</Badge>
            )}
          </Button>
          
          <Button
            variant={filter === 'upcoming' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter('upcoming')}
            className="flex items-center space-x-1"
          >
            <Calendar className="w-3 h-3" />
            <span>Upcoming</span>
            <Badge variant="secondary" className="ml-1">{counts.upcoming}</Badge>
          </Button>
          
          <Button
            variant={filter === 'completed' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter('completed')}
            className="flex items-center space-x-1"
          >
            <span>Completed</span>
            <Badge variant="secondary" className="ml-1">{counts.completed}</Badge>
          </Button>
          
          <Button
            variant={filter === 'skipped' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter('skipped')}
            className="flex items-center space-x-1"
          >
            <span>Skipped</span>
            <Badge variant="secondary" className="ml-1">{counts.skipped}</Badge>
          </Button>
        </div>

        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-gray-500" />
          <Select value={sort} onValueChange={(value: SortType) => setSort(value)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date-asc">Date (Earliest)</SelectItem>
              <SelectItem value="date-desc">Date (Latest)</SelectItem>
              <SelectItem value="name-asc">Name (A-Z)</SelectItem>
              <SelectItem value="name-desc">Name (Z-A)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Reminders List */}
      <div className="space-y-4">
        {filteredReminders.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {filter === 'all' ? 'No reminders found' : `No ${filter} reminders`}
            </h3>
            <p className="text-gray-600">
              {filter === 'all' 
                ? 'Create your first reminder to stay connected with your contacts.'
                : `There are no ${filter} reminders at the moment.`
              }
            </p>
          </div>
        ) : (
          filteredReminders.map((reminder) => (
            <ReminderCard
              key={reminder.id}
              reminder={reminder}
              onSkip={onSkipReminder}
              onComplete={onCompleteReminder}
              onReschedule={onRescheduleReminder}
              onEdit={onEditReminder}
            />
          ))
        )}
      </div>

      {/* Summary */}
      {filteredReminders.length > 0 && (
        <div className="text-sm text-gray-600 text-center py-4 border-t">
          Showing {filteredReminders.length} of {reminders.length} reminders
        </div>
      )}
    </div>
  );
};