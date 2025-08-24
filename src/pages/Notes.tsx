import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { NotesSearch } from '@/components/notes';
import { noteService } from '@/services';
import { 
  Search,
  MessageSquare,
  Calendar,
  User,
  Filter,
  Plus
} from 'lucide-react';
import type { Note } from '@/types/models';

export function Notes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [filteredNotes, setFilteredNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Mock data for demonstration
  const mockNotes: Note[] = [
    {
      id: 'note-1',
      contactId: 'contact-1',
      content: 'Had a great conversation about the new project proposal. Alice seems very interested and wants to schedule a follow-up meeting next week.',
      createdAt: new Date('2024-01-15T10:30:00Z'),
      updatedAt: new Date('2024-01-15T10:30:00Z'),
    },
    {
      id: 'note-2',
      contactId: 'contact-2',
      content: 'Bob mentioned he\'s looking for new opportunities in the tech space. Might be a good fit for our open positions.',
      createdAt: new Date('2024-01-14T14:20:00Z'),
      updatedAt: new Date('2024-01-14T14:20:00Z'),
    },
    {
      id: 'note-3',
      contactId: 'contact-1',
      content: 'Follow-up: Alice confirmed the meeting for next Tuesday at 2 PM. Need to prepare the presentation materials.',
      createdAt: new Date('2024-01-16T09:15:00Z'),
      updatedAt: new Date('2024-01-16T09:15:00Z'),
    },
    {
      id: 'note-4',
      contactId: 'contact-3',
      content: 'Charlie shared some interesting insights about market trends. Worth exploring further for our Q2 strategy.',
      createdAt: new Date('2024-01-13T16:45:00Z'),
      updatedAt: new Date('2024-01-13T16:45:00Z'),
    },
  ];

  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = async () => {
    try {
      setLoading(true);
      setError(null);

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));

      // TODO: Replace with actual service call when backend is ready
      // const allNotes = await noteService.searchNotes({});
      setNotes(mockNotes);
      setFilteredNotes(mockNotes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notes');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchResults = (results: Note[]) => {
    setFilteredNotes(results);
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(date));
  };

  const formatRelativeDate = (date: Date) => {
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.ceil(diffDays / 30)} months ago`;
    return `${Math.ceil(diffDays / 365)} years ago`;
  };

  const getContactName = (contactId: string) => {
    // Mock contact names - in real app, this would come from contact service
    const contactNames: Record<string, string> = {
      'contact-1': 'Alice Johnson',
      'contact-2': 'Bob Smith',
      'contact-3': 'Charlie Brown',
    };
    return contactNames[contactId] || 'Unknown Contact';
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded-md w-48 mb-6"></div>
          <div className="h-64 bg-muted rounded-md mb-6"></div>
          <div className="space-y-4">
            <div className="h-32 bg-muted rounded-md"></div>
            <div className="h-32 bg-muted rounded-md"></div>
            <div className="h-32 bg-muted rounded-md"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Notes</h1>
        <Card className="p-6">
          <div className="text-center">
            <p className="text-destructive font-medium">{error}</p>
            <Button variant="outline" onClick={loadNotes} className="mt-4">
              Try Again
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notes</h1>
          <p className="text-muted-foreground">
            All your contact notes in one place
          </p>
        </div>
        
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Note
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <MessageSquare className="h-8 w-8 text-primary" />
            <div>
              <p className="text-2xl font-bold">{notes.length}</p>
              <p className="text-sm text-muted-foreground">Total Notes</p>
            </div>
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <User className="h-8 w-8 text-primary" />
            <div>
              <p className="text-2xl font-bold">
                {new Set(notes.map(n => n.contactId)).size}
              </p>
              <p className="text-sm text-muted-foreground">Contacts with Notes</p>
            </div>
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <Calendar className="h-8 w-8 text-primary" />
            <div>
              <p className="text-2xl font-bold">
                {notes.filter(n => {
                  const daysSince = Math.ceil(
                    (new Date().getTime() - new Date(n.createdAt).getTime()) / (1000 * 60 * 60 * 24)
                  );
                  return daysSince <= 7;
                }).length}
              </p>
              <p className="text-sm text-muted-foreground">This Week</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Search */}
      <NotesSearch
        notes={notes}
        onSearchResults={handleSearchResults}
        placeholder="Search all notes..."
      />

      {/* Notes List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">
            {searchQuery ? 'Search Results' : 'Recent Notes'}
          </h2>
          <Badge variant="outline">
            {filteredNotes.length} of {notes.length} notes
          </Badge>
        </div>

        {filteredNotes.length > 0 ? (
          <div className="space-y-4">
            {filteredNotes.map((note) => (
              <Card key={note.id} className="p-4 hover:shadow-sm transition-shadow">
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{getContactName(note.contactId)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      <span>{formatRelativeDate(note.createdAt)}</span>
                    </div>
                  </div>
                  
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {note.content}
                  </p>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      {formatDate(note.createdAt)}
                      {note.updatedAt.getTime() !== note.createdAt.getTime() && (
                        <span> • Edited {formatRelativeDate(note.updatedAt)}</span>
                      )}
                    </span>
                    
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm">
                        View Contact
                      </Button>
                      <Button variant="ghost" size="sm">
                        Edit
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-8">
            <div className="text-center">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="font-medium mb-2">
                {searchQuery ? 'No notes found' : 'No notes yet'}
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                {searchQuery 
                  ? `No notes match your search for "${searchQuery}"`
                  : 'Start adding notes to your contacts to see them here.'
                }
              </p>
              {!searchQuery && (
                <Button variant="outline">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Note
                </Button>
              )}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}