import { useState, useEffect, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  User, 
  Mail, 
  Phone, 
  Calendar, 
  Edit,
  ArrowLeft,
  Clock
} from 'lucide-react';
import { NotesList } from '@/components/notes';
import { noteService } from '@/services';
import { createMockContact } from '@/types/adapters';
import type { Contact, Note } from '@/types/models';

interface ContactDetailViewProps {
  contactId: string;
  onBack?: () => void;
  onEdit?: (contact: Contact) => void;
  className?: string;
}

export function ContactDetailView({ contactId, onBack, onEdit, className }: ContactDetailViewProps) {
  const [contact, setContact] = useState<Contact | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [notesLoading, setNotesLoading] = useState(false);

  // Mock data for demonstration - TODO: Replace with actual service calls
  const mockContacts: Record<string, Contact> = {
    '1': createMockContact({
      id: '1',
      name: 'Alice Johnson',
      email: 'alice@example.com',
      phone: '+1234567890',
      groups: [{
        id: 'group1',
        name: 'Work',
        color: '#3b82f6',
        contactCount: 5,
        createdAt: new Date(),
        updatedAt: new Date()
      }],
      notes: [
        {
          id: 'note1',
          contactId: '1',
          content: 'Met at the conference last week. Very interested in our new product line.',
          createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
        },
        {
          id: 'note2',
          contactId: '1',
          content: 'Follow up on the proposal we discussed.',
          createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
          updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
        }
      ],
      lastContactDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      reminderFrequency: 'monthly' as any
    }),
    '2': createMockContact({
      id: '2',
      name: 'Bob Smith',
      email: 'bob@example.com',
      groups: [{
        id: 'group2',
        name: 'Friends',
        color: '#10b981',
        contactCount: 3,
        createdAt: new Date(),
        updatedAt: new Date()
      }],
      notes: [],
      lastContactDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
    })
  };

  useEffect(() => {
    loadContact();
    loadNotes();
  }, [contactId]);

  const loadContact = async () => {
    try {
      setLoading(true);
      setError(null);

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 300));

      const mockContact = mockContacts[contactId];
      if (mockContact) {
        // Remove notes from contact since we'll load them separately
        const { notes: _, ...contactWithoutNotes } = mockContact;
        setContact({ ...contactWithoutNotes, notes: [] });
      } else {
        setError('Contact not found');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const loadNotes = async () => {
    try {
      setNotesLoading(true);
      
      // For now, use mock data. In a real app, this would call the note service
      const mockContact = mockContacts[contactId];
      if (mockContact?.notes) {
        setNotes(mockContact.notes);
      } else {
        setNotes([]);
      }
      
      // TODO: Replace with actual service call when backend is ready
      // const contactNotes = await noteService.getNotesByContact(contactId);
      // setNotes(contactNotes);
    } catch (err) {
      console.error('Failed to load notes:', err);
      setNotes([]);
    } finally {
      setNotesLoading(false);
    }
  };

  const handleAddNote = async (content: string) => {
    if (!contact) return;

    try {
      // TODO: Replace with actual service call when backend is ready
      // const newNote = await noteService.createNote({
      //   contactId: contact.id,
      //   content
      // });
      
      // For now, simulate adding a note
      const newNote: Note = {
        id: `note-${Date.now()}`,
        contactId: contact.id,
        content: content.trim(),
        createdAt: new Date(),
        updatedAt: new Date()
      };

      setNotes(prev => [newNote, ...prev]);
    } catch (err) {
      console.error('Failed to add note:', err);
      throw err; // Re-throw to let the component handle the error
    }
  };

  const handleUpdateNote = async (noteId: string, content: string) => {
    try {
      // TODO: Replace with actual service call when backend is ready
      // const updatedNote = await noteService.updateNote(noteId, { content });
      
      // For now, simulate updating a note
      const updatedNote: Note = {
        ...notes.find(n => n.id === noteId)!,
        content: content.trim(),
        updatedAt: new Date()
      };

      setNotes(prev => prev.map(note => 
        note.id === noteId ? updatedNote : note
      ));
    } catch (err) {
      console.error('Failed to update note:', err);
      throw err;
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    try {
      // TODO: Replace with actual service call when backend is ready
      // await noteService.deleteNote(noteId);
      
      // For now, simulate deleting a note
      setNotes(prev => prev.filter(note => note.id !== noteId));
    } catch (err) {
      console.error('Failed to delete note:', err);
      throw err;
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(date));
  };

  const formatLastContact = (date?: Date) => {
    if (!date) return 'Never';
    
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.ceil(diffDays / 30)} months ago`;
    return `${Math.ceil(diffDays / 365)} years ago`;
  };

  if (loading) {
    return (
      <div className={`space-y-6 ${className}`}>
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded-md w-48 mb-6"></div>
          <div className="h-64 bg-muted rounded-md mb-6"></div>
          <div className="h-48 bg-muted rounded-md"></div>
        </div>
      </div>
    );
  }

  if (error || !contact) {
    return (
      <div className={`${className}`}>
        <Card className="p-6">
          <div className="text-center">
            <p className="text-destructive font-medium">
              {error || 'Contact not found'}
            </p>
            <div className="flex gap-2 justify-center mt-4">
              {onBack && (
                <Button variant="outline" onClick={onBack}>
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back
                </Button>
              )}
              <Button variant="outline" onClick={loadContact}>
                Try Again
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {onBack && (
            <Button variant="ghost" size="sm" onClick={onBack}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{contact.name}</h1>
            <p className="text-muted-foreground">
              Added {formatDate(contact.createdAt)}
            </p>
          </div>
        </div>
        
        {onEdit && (
          <Button onClick={() => onEdit(contact)}>
            <Edit className="h-4 w-4 mr-2" />
            Edit Contact
          </Button>
        )}
      </div>

      {/* Contact Information */}
      <Card className="p-6">
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold mb-4">Contact Information</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Basic Info */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <User className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{contact.name}</p>
                    <p className="text-sm text-muted-foreground">Full Name</p>
                  </div>
                </div>

                {contact.email && (
                  <div className="flex items-center gap-3">
                    <Mail className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{contact.email}</p>
                      <p className="text-sm text-muted-foreground">Email Address</p>
                    </div>
                  </div>
                )}

                {contact.phone && (
                  <div className="flex items-center gap-3">
                    <Phone className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{contact.phone}</p>
                      <p className="text-sm text-muted-foreground">Phone Number</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Contact History */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{formatLastContact(contact.lastContactDate)}</p>
                    <p className="text-sm text-muted-foreground">Last Contact</p>
                  </div>
                </div>

                {contact.reminderFrequency && (
                  <div className="flex items-center gap-3">
                    <Clock className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium capitalize">{contact.reminderFrequency}</p>
                      <p className="text-sm text-muted-foreground">Reminder Frequency</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Groups */}
          {contact.groups && contact.groups.length > 0 && (
            <div>
              <h3 className="font-medium mb-3">Groups</h3>
              <div className="flex flex-wrap gap-2">
                {contact.groups.map((group) => (
                  <Badge 
                    key={group.id} 
                    variant="secondary"
                    style={{ backgroundColor: `${group.color}20`, color: group.color }}
                  >
                    {group.name}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Notes Section */}
      <NotesList
        contactId={contact.id}
        notes={notes}
        onAddNote={handleAddNote}
        onUpdateNote={handleUpdateNote}
        onDeleteNote={handleDeleteNote}
        loading={notesLoading}
      />

      {/* Quick Actions */}
      <Card className="p-4">
        <div className="flex gap-3">
          <Button className="flex-1">
            Contact Now
          </Button>
          <Button variant="outline" className="flex-1">
            Schedule Reminder
          </Button>
          {onEdit && (
            <Button variant="outline" onClick={() => onEdit(contact)}>
              <Edit className="h-4 w-4" />
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}