import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, User, Mail, Phone, Bell, Calendar } from 'lucide-react';
import { useIndexedDBReminders, useIndexedDBContactReminder } from '@/hooks/useIndexedDBReminders';
import { Contact, ReminderFrequency } from '@/types/models';

interface SimpleContactCardProps {
  contact: Contact;
}

function SimpleContactCard({ contact }: SimpleContactCardProps) {
  const { nextReminder, loading: reminderLoading } = useIndexedDBContactReminder(contact.id);

  const formatNextReminder = (date?: Date) => {
    if (!date) return 'No reminder set';
    
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffTime < 0) return 'Overdue';
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays < 7) return `In ${diffDays} days`;
    if (diffDays < 30) return `In ${Math.ceil(diffDays / 7)} weeks`;
    return `In ${Math.ceil(diffDays / 30)} months`;
  };

  const formatLastContact = (date?: Date) => {
    if (!date) return 'Never';
    
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`;
    return `${Math.ceil(diffDays / 30)} months ago`;
  };

  return (
    <Card className="p-4 hover:shadow-md transition-shadow">
      <div className="space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <h3 className="font-semibold text-lg">{contact.name}</h3>
          </div>
          <Badge variant="secondary" className="text-xs">
            {contact.reminderFrequency || 'Daily'}
          </Badge>
        </div>

        {/* Contact Info */}
        <div className="space-y-1 text-sm text-muted-foreground">
          {contact.email && (
            <div className="flex items-center gap-2">
              <Mail className="h-3 w-3" />
              <span>{contact.email}</span>
            </div>
          )}
          {contact.phone && (
            <div className="flex items-center gap-2">
              <Phone className="h-3 w-3" />
              <span>{contact.phone}</span>
            </div>
          )}
        </div>

        {/* Reminder Info */}
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 text-orange-600">
            <Bell className="h-3 w-3" />
            <span className="font-medium">
              Next reminder: {reminderLoading ? 'Loading...' : formatNextReminder(nextReminder?.scheduledDate)}
            </span>
          </div>
          
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="h-3 w-3" />
            <span>Last contact: {formatLastContact(contact.lastContactDate)}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <Button variant="outline" size="sm" className="flex-1">
            Contact Now
          </Button>
          <Button variant="ghost" size="sm">
            Edit
          </Button>
        </div>
      </div>
    </Card>
  );
}

function AddContactDialog() {
  const { createContact } = useIndexedDBReminders();
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    reminderFrequency: ReminderFrequency.DAILY,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setIsSubmitting(true);
    try {
      const contact = await createContact({
        name: formData.name.trim(),
        email: formData.email.trim() || undefined,
        phone: formData.phone.trim() || undefined,
        reminderFrequency: formData.reminderFrequency,
      });

      if (contact) {
        setFormData({
          name: '',
          email: '',
          phone: '',
          reminderFrequency: ReminderFrequency.DAILY,
        });
        setOpen(false);
      }
    } catch (error) {
      console.error('Error creating contact:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Contact
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New Contact</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter contact name"
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="Enter email address"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="Enter phone number"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="frequency">Reminder Frequency</Label>
            <Select
              value={formData.reminderFrequency}
              onValueChange={(value) => setFormData({ ...formData, reminderFrequency: value as ReminderFrequency })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ReminderFrequency.DAILY}>Daily</SelectItem>
                <SelectItem value={ReminderFrequency.WEEKLY}>Weekly</SelectItem>
                <SelectItem value={ReminderFrequency.BIWEEKLY}>Bi-weekly</SelectItem>
                <SelectItem value={ReminderFrequency.MONTHLY}>Monthly</SelectItem>
                <SelectItem value={ReminderFrequency.QUARTERLY}>Quarterly</SelectItem>
                <SelectItem value={ReminderFrequency.YEARLY}>Yearly</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || !formData.name.trim()}>
              {isSubmitting ? 'Adding...' : 'Add Contact'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ContactsSimple() {
  const { contacts, loading } = useIndexedDBReminders();

  if (loading) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Contacts</h1>
          <AddContactDialog />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="bg-gray-200 rounded-lg h-48"></div>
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
          <h1 className="text-3xl font-bold tracking-tight">Contacts</h1>
          <p className="text-muted-foreground mt-1">
            Manage your contacts and stay connected
          </p>
        </div>
        <AddContactDialog />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {contacts.map((contact) => (
          <SimpleContactCard key={contact.id} contact={contact} />
        ))}
      </div>

      {contacts.length === 0 && (
        <div className="text-center py-12">
          <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-muted-foreground mb-2">
            No contacts yet
          </h3>
          <p className="text-muted-foreground">
            Add your first contact to start staying in touch.
          </p>
        </div>
      )}
    </div>
  );
}

export default ContactsSimple;