import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { 
  MessageSquare,
  Plus,
  Save,
  X,
  Edit,
  Trash2,
  Search,
  Calendar
} from 'lucide-react';
import type { Note } from '@/types/models';

interface NotesListProps {
  contactId: string;
  notes: Note[];
  onAddNote?: (content: string) => Promise<void>;
  onUpdateNote?: (noteId: string, content: string) => Promise<void>;
  onDeleteNote?: (noteId: string) => Promise<void>;
  onSearchNotes?: (query: string) => void;
  loading?: boolean;
  className?: string;
}

export function NotesList({
  contactId,
  notes,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onSearchNotes,
  loading = false,
  className
}: NotesListProps) {
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [newNoteContent, setNewNoteContent] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const handleAddNote = async () => {
    if (!newNoteContent.trim() || !onAddNote) return;

    try {
      setSavingNote(true);
      await onAddNote(newNoteContent.trim());
      setNewNoteContent('');
      setIsAddingNote(false);
    } catch (error) {
      console.error('Failed to add note:', error);
    } finally {
      setSavingNote(false);
    }
  };

  const handleUpdateNote = async (noteId: string) => {
    if (!editingContent.trim() || !onUpdateNote) return;

    try {
      setSavingNote(true);
      await onUpdateNote(noteId, editingContent.trim());
      setEditingNoteId(null);
      setEditingContent('');
    } catch (error) {
      console.error('Failed to update note:', error);
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!onDeleteNote) return;

    try {
      await onDeleteNote(noteId);
    } catch (error) {
      console.error('Failed to delete note:', error);
    }
  };

  const startEditing = (note: Note) => {
    setEditingNoteId(note.id);
    setEditingContent(note.content);
  };

  const cancelEditing = () => {
    setEditingNoteId(null);
    setEditingContent('');
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    if (onSearchNotes) {
      onSearchNotes(query);
    }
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

  if (loading) {
    return (
      <Card className={`p-6 ${className}`}>
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-muted rounded w-32"></div>
          <div className="space-y-3">
            <div className="h-20 bg-muted rounded"></div>
            <div className="h-20 bg-muted rounded"></div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className={`p-6 ${className}`}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            <h2 className="text-xl font-semibold">
              Notes ({notes.length})
            </h2>
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsAddingNote(true)}
            disabled={isAddingNote || loading}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Note
          </Button>
        </div>

        {/* Search */}
        {notes.length > 0 && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search notes..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-10"
            />
          </div>
        )}

        {/* Add Note Form */}
        {isAddingNote && (
          <Card className="p-4 border-dashed">
            <div className="space-y-3">
              <Textarea
                placeholder="Add a note about this contact..."
                value={newNoteContent}
                onChange={(e) => setNewNoteContent(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault();
                    handleAddNote();
                  }
                  if (e.key === 'Escape') {
                    setIsAddingNote(false);
                    setNewNoteContent('');
                  }
                }}
                rows={3}
                autoFocus
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={handleAddNote}
                  disabled={!newNoteContent.trim() || savingNote}
                >
                  <Save className="h-4 w-4 mr-2" />
                  {savingNote ? 'Saving...' : 'Save Note'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsAddingNote(false);
                    setNewNoteContent('');
                  }}
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Press Ctrl+Enter to save, Escape to cancel
              </p>
            </div>
          </Card>
        )}

        {/* Notes List */}
        {notes.length > 0 ? (
          <div className="space-y-4">
            {notes
              .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
              .map((note, index) => (
                <div key={note.id}>
                  <Card className="p-4 hover:shadow-sm transition-shadow">
                    {editingNoteId === note.id ? (
                      // Edit Mode
                      <div className="space-y-3">
                        <Textarea
                          value={editingContent}
                          onChange={(e) => setEditingContent(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                              e.preventDefault();
                              handleUpdateNote(note.id);
                            }
                            if (e.key === 'Escape') {
                              cancelEditing();
                            }
                          }}
                          rows={3}
                          autoFocus
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleUpdateNote(note.id)}
                            disabled={!editingContent.trim() || savingNote}
                          >
                            <Save className="h-4 w-4 mr-2" />
                            {savingNote ? 'Saving...' : 'Save'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={cancelEditing}
                          >
                            <X className="h-4 w-4 mr-2" />
                            Cancel
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Press Ctrl+Enter to save, Escape to cancel
                        </p>
                      </div>
                    ) : (
                      // View Mode
                      <div className="space-y-3">
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">
                          {note.content}
                        </p>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              <span>{formatRelativeDate(note.createdAt)}</span>
                            </div>
                            <span title={formatDate(note.createdAt)}>
                              {formatDate(note.createdAt)}
                            </span>
                            {note.updatedAt.getTime() !== note.createdAt.getTime() && (
                              <span title={formatDate(note.updatedAt)}>
                                (edited {formatRelativeDate(note.updatedAt)})
                              </span>
                            )}
                          </div>
                          
                          <div className="flex gap-1">
                            {onUpdateNote && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => startEditing(note)}
                                className="h-8 w-8 p-0"
                              >
                                <Edit className="h-3 w-3" />
                              </Button>
                            )}
                            {onDeleteNote && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteNote(note.id)}
                                className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </Card>
                  {index < notes.length - 1 && <Separator className="my-2" />}
                </div>
              ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <MessageSquare className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <h3 className="font-medium mb-2">No notes yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Add notes to keep track of your conversations and interactions.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAddingNote(true)}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add First Note
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}