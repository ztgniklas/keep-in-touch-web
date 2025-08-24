import React, { useState } from 'react';
import { format, isToday, isTomorrow, isYesterday, isPast } from 'date-fns';
import { Clock, User, Calendar, SkipForward, CheckCircle, Edit, MessageCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Reminder, ReminderStatus, Contact } from '../../types/models';
import { ConversationSuggestions } from '../suggestions/ConversationSuggestions';

interface ReminderCardProps {
  reminder: Reminder & { contact: Contact };
  onSkip: (reminderId: string) => void;
  onComplete: (reminderId: string) => void;
  onReschedule: (reminderId: string) => void;
  onEdit: (reminderId: string) => void;
}

export const ReminderCard: React.FC<ReminderCardProps> = ({
  reminder,
  onSkip,
  onComplete,
  onReschedule,
  onEdit,
}) => {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const formatReminderDate = (date: Date) => {
    if (isToday(date)) return 'Today';
    if (isTomorrow(date)) return 'Tomorrow';
    if (isYesterday(date)) return 'Yesterday';
    return format(date, 'MMM d, yyyy');
  };

  const formatReminderTime = (date: Date) => {
    return format(date, 'h:mm a');
  };

  const getReminderStatusBadge = (status: ReminderStatus, scheduledDate: Date) => {
    if (status === ReminderStatus.OVERDUE || (status === ReminderStatus.PENDING && isPast(scheduledDate))) {
      return <Badge variant="destructive">Overdue</Badge>;
    }
    
    switch (status) {
      case ReminderStatus.PENDING:
        return <Badge variant="default">Pending</Badge>;
      case ReminderStatus.COMPLETED:
        return <Badge variant="secondary">Completed</Badge>;
      case ReminderStatus.SKIPPED:
        return <Badge variant="outline">Skipped</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getFrequencyDisplay = (frequency: string) => {
    try {
      const freq = JSON.parse(frequency);
      switch (freq) {
        case 'daily':
          return 'Daily';
        case 'weekly':
          return 'Weekly';
        case 'biweekly':
          return 'Bi-weekly';
        case 'monthly':
          return 'Monthly';
        case 'quarterly':
          return 'Quarterly';
        case 'yearly':
          return 'Yearly';
        case 'custom':
          return `Every ${reminder.customFrequencyDays} days`;
        default:
          return freq;
      }
    } catch {
      return frequency;
    }
  };

  const isActionable = reminder.status === ReminderStatus.PENDING;
  const isOverdue = isPast(reminder.scheduledDate) && reminder.status === ReminderStatus.PENDING;

  return (
    <Card 
      className={`transition-all duration-200 hover:shadow-md focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 ${isOverdue ? 'border-red-200 bg-red-50' : ''}`}
      role="article"
      aria-labelledby={`reminder-${reminder.id}-title`}
      aria-describedby={`reminder-${reminder.id}-details`}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center" aria-hidden="true">
                <User className="w-5 h-5 text-blue-600" aria-hidden="true" />
              </div>
            </div>
            <div>
              <h3 
                id={`reminder-${reminder.id}-title`}
                className="font-semibold text-lg text-gray-900"
              >
                Reminder for {reminder.contact.name}
              </h3>
              <div 
                className="flex items-center space-x-2 text-sm text-gray-500"
                id={`reminder-${reminder.id}-details`}
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                <span aria-label={`Scheduled for ${formatReminderDate(reminder.scheduledDate)}`}>
                  {formatReminderDate(reminder.scheduledDate)}
                </span>
                <Clock className="w-4 h-4 ml-2" aria-hidden="true" />
                <span aria-label={`At ${formatReminderTime(reminder.scheduledDate)}`}>
                  {formatReminderTime(reminder.scheduledDate)}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-2" role="status" aria-label="Reminder status">
            {getReminderStatusBadge(reminder.status, reminder.scheduledDate)}
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <div className="space-y-3">
          {/* Contact Information */}
          <div className="text-sm text-gray-600" role="group" aria-label="Contact information">
            {reminder.contact.email && (
              <div className="flex items-center space-x-2">
                <span className="font-medium">Email:</span>
                <span aria-label={`Email address: ${reminder.contact.email}`}>
                  {reminder.contact.email}
                </span>
              </div>
            )}
            {reminder.contact.phone && (
              <div className="flex items-center space-x-2">
                <span className="font-medium">Phone:</span>
                <span aria-label={`Phone number: ${reminder.contact.phone}`}>
                  {reminder.contact.phone}
                </span>
              </div>
            )}
          </div>

          {/* Frequency Information */}
          <div className="text-sm text-gray-600">
            <span className="font-medium">Frequency:</span>
            <span className="ml-2">{getFrequencyDisplay(reminder.frequency)}</span>
          </div>

          {/* Last Contact Date */}
          {reminder.contact.lastContactDate && (
            <div className="text-sm text-gray-600">
              <span className="font-medium">Last contacted:</span>
              <span className="ml-2">
                {format(reminder.contact.lastContactDate, 'MMM d, yyyy')}
              </span>
            </div>
          )}

          {/* Action Buttons */}
          {isActionable && (
            <div className="space-y-3 pt-2 border-t">
              <div className="flex items-center justify-between">
                <div 
                  className="flex items-center space-x-2" 
                  role="group" 
                  aria-label={`Actions for reminder to contact ${reminder.contact.name}`}
                >
                  <Button
                    onClick={() => onComplete(reminder.id)}
                    size="sm"
                    className="flex items-center space-x-1 min-h-[44px]"
                    aria-label={`Mark reminder for ${reminder.contact.name} as complete`}
                  >
                    <CheckCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Mark Complete</span>
                  </Button>
                  
                  <Button
                    onClick={() => onSkip(reminder.id)}
                    variant="outline"
                    size="sm"
                    className="flex items-center space-x-1 min-h-[44px]"
                    aria-label={`Skip reminder for ${reminder.contact.name}`}
                  >
                    <SkipForward className="w-4 h-4" aria-hidden="true" />
                    <span>Skip</span>
                  </Button>
                  
                  <Button
                    onClick={() => onReschedule(reminder.id)}
                    variant="outline"
                    size="sm"
                    className="flex items-center space-x-1 min-h-[44px]"
                    aria-label={`Reschedule reminder for ${reminder.contact.name}`}
                  >
                    <Calendar className="w-4 h-4" aria-hidden="true" />
                    <span>Reschedule</span>
                  </Button>
                  
                  <Button
                    onClick={() => onEdit(reminder.id)}
                    variant="ghost"
                    size="sm"
                    className="flex items-center space-x-1 min-h-[44px]"
                    aria-label={`Edit reminder for ${reminder.contact.name}`}
                  >
                    <Edit className="w-4 h-4" aria-hidden="true" />
                    <span>Edit</span>
                  </Button>
                </div>

                <Button
                  onClick={() => setShowSuggestions(!showSuggestions)}
                  variant="ghost"
                  size="sm"
                  className="flex items-center space-x-1 min-h-[44px]"
                  aria-expanded={showSuggestions}
                  aria-controls={`suggestions-${reminder.id}`}
                  aria-label={`${showSuggestions ? 'Hide' : 'Show'} conversation suggestions for ${reminder.contact.name}`}
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Ideas</span>
                  {showSuggestions ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </Button>
              </div>

              {/* Conversation Suggestions */}
              {showSuggestions && (
                <div 
                  className="mt-3" 
                  id={`suggestions-${reminder.id}`}
                  role="region"
                  aria-label={`Conversation suggestions for ${reminder.contact.name}`}
                >
                  <ConversationSuggestions
                    contactId={reminder.contactId}
                    contactName={reminder.contact.name}
                    showHeader={false}
                    maxSuggestions={3}
                    className="border-0 shadow-none bg-gray-50"
                  />
                </div>
              )}
            </div>
          )}

          {/* Completed/Skipped Information */}
          {reminder.status === ReminderStatus.COMPLETED && reminder.completedAt && (
            <div className="text-sm text-green-600 bg-green-50 p-2 rounded">
              <span className="font-medium">Completed:</span>
              <span className="ml-2">
                {format(reminder.completedAt, 'MMM d, yyyy \'at\' h:mm a')}
              </span>
            </div>
          )}

          {reminder.status === ReminderStatus.SKIPPED && reminder.skippedAt && (
            <div className="text-sm text-yellow-600 bg-yellow-50 p-2 rounded">
              <span className="font-medium">Skipped:</span>
              <span className="ml-2">
                {format(reminder.skippedAt, 'MMM d, yyyy \'at\' h:mm a')}
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};