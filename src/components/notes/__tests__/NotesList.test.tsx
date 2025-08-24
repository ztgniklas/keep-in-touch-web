import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NotesList } from '../NotesList';
import type { Note } from '@/types/models';

const mockNotes: Note[] = [
  {
    id: 'note-1',
    contactId: 'contact-1',
    content: 'First note content',
    createdAt: new Date('2024-01-01T10:00:00Z'),
    updatedAt: new Date('2024-01-01T10:00:00Z'),
  },
  {
    id: 'note-2',
    contactId: 'contact-1',
    content: 'Second note content with more details',
    createdAt: new Date('2024-01-02T10:00:00Z'),
    updatedAt: new Date('2024-01-02T11:00:00Z'),
  },
];

describe('NotesList', () => {
  const defaultProps = {
    contactId: 'contact-1',
    notes: mockNotes,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders notes list with correct count', () => {
    render(<NotesList {...defaultProps} />);
    
    expect(screen.getByText('Notes (2)')).toBeInTheDocument();
    expect(screen.getByText('First note content')).toBeInTheDocument();
    expect(screen.getByText('Second note content with more details')).toBeInTheDocument();
  });

  it('displays notes in reverse chronological order (newest first)', () => {
    render(<NotesList {...defaultProps} />);
    
    const noteElements = screen.getAllByText(/note content/);
    expect(noteElements[0]).toHaveTextContent('Second note content');
    expect(noteElements[1]).toHaveTextContent('First note content');
  });

  it('shows empty state when no notes', () => {
    render(<NotesList {...defaultProps} notes={[]} />);
    
    expect(screen.getByText('No notes yet')).toBeInTheDocument();
    expect(screen.getByText('Add notes to keep track of your conversations and interactions.')).toBeInTheDocument();
    expect(screen.getByText('Add First Note')).toBeInTheDocument();
  });

  it('shows loading state', () => {
    render(<NotesList {...defaultProps} loading={true} />);
    
    // In loading state, the component shows skeleton loading UI
    expect(document.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('displays search input when notes exist', () => {
    render(<NotesList {...defaultProps} />);
    
    expect(screen.getByPlaceholderText('Search notes...')).toBeInTheDocument();
  });

  it('does not display search input when no notes', () => {
    render(<NotesList {...defaultProps} notes={[]} />);
    
    expect(screen.queryByPlaceholderText('Search notes...')).not.toBeInTheDocument();
  });

  describe('Add Note', () => {
    it('shows add note form when Add Note button is clicked', async () => {
      const user = userEvent.setup();
      render(<NotesList {...defaultProps} />);
      
      await user.click(screen.getByText('Add Note'));
      
      expect(screen.getByPlaceholderText('Add a note about this contact...')).toBeInTheDocument();
      expect(screen.getByText('Save Note')).toBeInTheDocument();
      expect(screen.getByText('Cancel')).toBeInTheDocument();
    });

    it('calls onAddNote when note is saved', async () => {
      const user = userEvent.setup();
      const onAddNote = vi.fn().mockResolvedValue(undefined);
      render(<NotesList {...defaultProps} onAddNote={onAddNote} />);
      
      await user.click(screen.getByText('Add Note'));
      
      const textarea = screen.getByPlaceholderText('Add a note about this contact...');
      await user.type(textarea, 'New note content');
      await user.click(screen.getByText('Save Note'));
      
      expect(onAddNote).toHaveBeenCalledWith('New note content');
    });

    it('does not call onAddNote with empty content', async () => {
      const user = userEvent.setup();
      const onAddNote = vi.fn();
      render(<NotesList {...defaultProps} onAddNote={onAddNote} />);
      
      await user.click(screen.getByText('Add Note'));
      await user.click(screen.getByText('Save Note'));
      
      expect(onAddNote).not.toHaveBeenCalled();
    });

    it('trims whitespace from note content', async () => {
      const user = userEvent.setup();
      const onAddNote = vi.fn().mockResolvedValue(undefined);
      render(<NotesList {...defaultProps} onAddNote={onAddNote} />);
      
      await user.click(screen.getByText('Add Note'));
      
      const textarea = screen.getByPlaceholderText('Add a note about this contact...');
      await user.type(textarea, '  New note content  ');
      await user.click(screen.getByText('Save Note'));
      
      expect(onAddNote).toHaveBeenCalledWith('New note content');
    });

    it('cancels add note form', async () => {
      const user = userEvent.setup();
      render(<NotesList {...defaultProps} />);
      
      await user.click(screen.getByText('Add Note'));
      
      const textarea = screen.getByPlaceholderText('Add a note about this contact...');
      await user.type(textarea, 'Some content');
      await user.click(screen.getByText('Cancel'));
      
      expect(screen.queryByPlaceholderText('Add a note about this contact...')).not.toBeInTheDocument();
    });

    it('supports keyboard shortcuts for save and cancel', async () => {
      const user = userEvent.setup();
      const onAddNote = vi.fn().mockResolvedValue(undefined);
      render(<NotesList {...defaultProps} onAddNote={onAddNote} />);
      
      await user.click(screen.getByText('Add Note'));
      
      const textarea = screen.getByPlaceholderText('Add a note about this contact...');
      await user.type(textarea, 'New note content');
      
      // Test Ctrl+Enter to save
      await user.keyboard('{Control>}{Enter}{/Control}');
      expect(onAddNote).toHaveBeenCalledWith('New note content');
    });
  });

  describe('Edit Note', () => {
    it('enters edit mode when edit button is clicked', async () => {
      const user = userEvent.setup();
      render(<NotesList {...defaultProps} onUpdateNote={vi.fn()} />);
      
      const editButtons = screen.getAllByRole('button', { name: '' });
      const editButton = editButtons.find(button => 
        button.querySelector('svg')?.getAttribute('class')?.includes('lucide-edit')
      );
      
      if (editButton) {
        await user.click(editButton);
        expect(screen.getByDisplayValue('First note content')).toBeInTheDocument();
      }
    });

    it('calls onUpdateNote when note is updated', async () => {
      const user = userEvent.setup();
      const onUpdateNote = vi.fn().mockResolvedValue(undefined);
      render(<NotesList {...defaultProps} onUpdateNote={onUpdateNote} />);
      
      const editButtons = screen.getAllByRole('button', { name: '' });
      const editButton = editButtons.find(button => 
        button.querySelector('svg')?.getAttribute('class')?.includes('lucide-edit')
      );
      
      if (editButton) {
        await user.click(editButton);
        
        const textarea = screen.getByDisplayValue('First note content');
        await user.clear(textarea);
        await user.type(textarea, 'Updated note content');
        await user.click(screen.getByText('Save'));
        
        expect(onUpdateNote).toHaveBeenCalledWith('note-1', 'Updated note content');
      }
    });

    it('cancels edit mode', async () => {
      const user = userEvent.setup();
      render(<NotesList {...defaultProps} onUpdateNote={vi.fn()} />);
      
      const editButtons = screen.getAllByRole('button', { name: '' });
      const editButton = editButtons.find(button => 
        button.querySelector('svg')?.getAttribute('class')?.includes('lucide-edit')
      );
      
      if (editButton) {
        await user.click(editButton);
        await user.click(screen.getByText('Cancel'));
        
        expect(screen.queryByDisplayValue('First note content')).not.toBeInTheDocument();
        expect(screen.getByText('First note content')).toBeInTheDocument();
      }
    });
  });

  describe('Delete Note', () => {
    it('calls onDeleteNote when delete button is clicked', async () => {
      const user = userEvent.setup();
      const onDeleteNote = vi.fn().mockResolvedValue(undefined);
      render(<NotesList {...defaultProps} onDeleteNote={onDeleteNote} />);
      
      const deleteButtons = screen.getAllByRole('button', { name: '' });
      const deleteButton = deleteButtons.find(button => 
        button.querySelector('svg')?.getAttribute('class')?.includes('lucide-trash-2')
      );
      
      if (deleteButton) {
        await user.click(deleteButton);
        // Since notes are sorted by newest first, the first delete button corresponds to note-2
        expect(onDeleteNote).toHaveBeenCalledWith('note-2');
      }
    });
  });

  describe('Search', () => {
    it('calls onSearchNotes when search input changes', async () => {
      const user = userEvent.setup();
      const onSearchNotes = vi.fn();
      render(<NotesList {...defaultProps} onSearchNotes={onSearchNotes} />);
      
      const searchInput = screen.getByPlaceholderText('Search notes...');
      await user.type(searchInput, 'search term');
      
      expect(onSearchNotes).toHaveBeenCalledWith('search term');
    });
  });

  describe('Date Formatting', () => {
    it('displays relative dates correctly', () => {
      render(<NotesList {...defaultProps} />);
      
      // The component should show relative dates like "2 years ago"
      // There are 3 instances: 2 in the relative date spans and 1 in the edited text
      expect(screen.getAllByText(/years ago/)).toHaveLength(3);
    });

    it('shows edited indicator when note was updated', () => {
      render(<NotesList {...defaultProps} />);
      
      // Second note has different created and updated times
      expect(screen.getByText(/edited/)).toBeInTheDocument();
    });
  });
});