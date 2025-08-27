import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Bell, 
  Users, 
  Calendar, 
  AlertCircle, 
  CheckCircle,
  TrendingUp,
  Clock
} from 'lucide-react';
import { useIndexedDBReminders, SimpleReminder } from '@/hooks/useIndexedDBReminders';

function Dashboard() {
  const { 
    reminders, 
    contacts,
    getOverdueReminders, 
    getUpcomingReminders 
  } = useIndexedDBReminders();
  
  const [overdueReminders, setOverdueReminders] = useState<SimpleReminder[]>([]);
  const [upcomingReminders, setUpcomingReminders] = useState<SimpleReminder[]>([]);

  useEffect(() => {
    const loadDashboardData = () => {
      const overdue = getOverdueReminders();
      const upcoming = getUpcomingReminders(7);
      setOverdueReminders(overdue);
      setUpcomingReminders(upcoming);
    };
    
    loadDashboardData();
  }, [getOverdueReminders, getUpcomingReminders, reminders]);

  const enrichedOverdueReminders = overdueReminders;
  const enrichedUpcomingReminders = upcomingReminders;

  const stats = [
    {
      title: 'Total Contacts',
      value: contacts.length,
      icon: Users,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Overdue Reminders',
      value: overdueReminders.length,
      icon: AlertCircle,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
    },
    {
      title: 'Due This Week',
      value: upcomingReminders.length,
      icon: Calendar,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },
    {
      title: 'Total Reminders',
      value: reminders.length,
      icon: Bell,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
  ];

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Welcome back! Here's your connection overview.
          </p>
        </div>
        <TrendingUp className="h-8 w-8 text-muted-foreground" />
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.title} className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </p>
                <p className="text-2xl font-bold">{stat.value}</p>
              </div>
              <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Overdue Reminders */}
        <Card className="p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-red-600" />
                Overdue Reminders
              </h3>
              <Badge variant="destructive">{overdueReminders.length}</Badge>
            </div>
            
            {enrichedOverdueReminders.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">
                  All caught up! No overdue reminders.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {enrichedOverdueReminders.slice(0, 3).map((reminder) => (
                  <div key={reminder.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                    <div>
                      <p className="font-medium">{reminder.contactName}</p>
                      <p className="text-sm text-muted-foreground">
                        {Math.ceil((new Date().getTime() - reminder.scheduledDate.getTime()) / (1000 * 60 * 60 * 24))} days overdue
                      </p>
                    </div>
                    <Button size="sm" variant="outline">
                      Contact Now
                    </Button>
                  </div>
                ))}
                {enrichedOverdueReminders.length > 3 && (
                  <p className="text-sm text-muted-foreground text-center">
                    And {enrichedOverdueReminders.length - 3} more...
                  </p>
                )}
              </div>
            )}
          </div>
        </Card>

        {/* Upcoming Reminders */}
        <Card className="p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Clock className="h-5 w-5 text-orange-600" />
                This Week
              </h3>
              <Badge variant="secondary">{enrichedUpcomingReminders.length}</Badge>
            </div>
            
            {enrichedUpcomingReminders.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">
                  No reminders scheduled for this week.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {enrichedUpcomingReminders.slice(0, 3).map((reminder) => {
                  const daysUntil = Math.ceil((reminder.scheduledDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                  return (
                    <div key={reminder.id} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                      <div>
                        <p className="font-medium">{reminder.contactName}</p>
                        <p className="text-sm text-muted-foreground">
                          {daysUntil === 0 ? 'Today' : daysUntil === 1 ? 'Tomorrow' : `In ${daysUntil} days`}
                        </p>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {reminder.frequency}
                      </Badge>
                    </div>
                  );
                })}
                {enrichedUpcomingReminders.length > 3 && (
                  <p className="text-sm text-muted-foreground text-center">
                    And {enrichedUpcomingReminders.length - 3} more...
                  </p>
                )}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card className="p-6">
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Quick Actions</h3>
          <div className="flex flex-wrap gap-3">
            <Button>
              <Users className="h-4 w-4 mr-2" />
              Add Contact
            </Button>
            <Button variant="outline">
              <Bell className="h-4 w-4 mr-2" />
              View All Reminders
            </Button>
            <Button variant="outline">
              <Calendar className="h-4 w-4 mr-2" />
              Schedule Reminder
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default Dashboard;