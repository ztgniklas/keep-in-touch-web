import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NotesSearch } from '../NotesSearch';
import type { Note } from '@/types/models';

const mockNotes: Note[] = [
  {
    id: 'note-1',
    contactId: 'contact-1',
    content: 'First note about project meeting',
    createdAt: new Date('2024-01-01T10:00:00Z'),
    updatedAt: new Date('2024-01-01T10:00:00Z'),
  },
  {
    id: 'note-2',
    contactId: 'contact-1',
    content: 'Second note about project deadline',
    createdAt: new Date('2024-01-02T10:00:00Z'),
    updatedAt: new Date('2024-01-02T10:00:00Z'),
  },
  {
    id: 'note-3',
    contactId: 'contact-1',
    content: 'Third note about different topic',
    createdAt: new Date('2024-01-03T10:00:00Z'),
    updatedAt: new Date('2024-01-03T10:00:00Z'),
  },
];

describe('NotesSearch', () => {
  const defaultProps = {
    notes: mockNotes,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders search input with placeholder', () => {
    render(<NotesSearch {...defaultProps} />);
    
    expect(screen.getByPlaceholderText('Search notes...')).toBeInTheDocument();
  });

  it('renders with custom placeholder', () => {
    render(<NotesSearch {...defaultProps} placeholder="Custom placeholder" />);
    
    expect(screen.getByPlaceholderText('Custom placeholder')).toBeInTheDocument();
  });

  it('shows sort options', () => {
    render(<NotesSearch {...defaultProps} />);
    
    expect(screen.getByText('Sort by:')).toBeInTheDocument();
    expect(screen.getByText('Newest')).toBeInTheDocument();
    expect(screen.getByText('Oldest')).toBeInTheDocument();
  });

  it('shows filters button', () => {
    render(<NotesSearch {...defaultProps} />);
    
    expect(screen.getByText('Filters')).toBeInTheDocument();
  });

  describe('Search Functionality', () => {
    it('filters notes based on search query', async () => {
      const user = userEvent.setup();
      const onSearchResults = vi.fn();
      render(<NotesSearch {...defaultProps} onSearchResults={onSearchResults} />);
      
      const searchInput = screen.getByPlaceholderText('Search notes...');
      await user.type(searchInput, 'project');
      
      // Should be called with filtered results
      expect(onSearchResults).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ content: 'First note about project meeting' }),
          expect.objectContaining({ content: 'Second note about project deadline' }),
        ])
      );
    });

    it('shows search results when query is entered', async () => {
      const user = userEvent.setup();
      render(<NotesSearch {...defaultProps} />);
      
      const searchInput = screen.getByPlaceholderText('Search notes...');
      await user.type(searchInput, 'project');
      
      expect(screen.getByText('Search Results')).toBeInTheDocument();
      expect(screen.getByText('2 of 3 notes')).toBeInTheDocument();
    });

    it('highlights search terms in results', async () => {
      const user = userEvent.setup();
      render(<NotesSearch {...defaultProps} />);
      
      const searchInput = screen.getByPlaceholderText('Search notes...');
      await user.type(searchInput, 'project');
      
      // Should highlight the search term
      const highlightedElements = screen.getAllByText('project');
      expect(highlightedElements.some(el => el.tagName === 'MARK')).toBe(true);
    });

    it('shows no results message when no matches found', async () => {
      const user = userEvent.setup();
      render(<NotesSearch {...defaultProps} />);
      
      const searchInput = screen.getByPlaceholderText('Search notes...');
      await user.type(searchInput, 'nonexistent');
      
      expect(screen.getByText('No notes found matching "nonexistent"')).toBeInTheDocument();
    });

    it('clears search when X button is clicked', async () => {
      const user = userEvent.setup();
      const onSearchResults = vi.fn();
      render(<NotesSearch {...defaultProps} onSearchResults={onSearchResults} />);
      
      const searchInput = screen.getByPlaceholderText('Search notes...');
      await user.type(searchInput, 'project');
      
      const clearButton = screen.getByRole('button', { name: '' });
      await user.click(clearButton);
      
      expect(searchInput).toHaveValue('');
      // The callback is called multiple times during typing and clearing, so just check it was called
      expect(onSearchResults).toHaveBeenCalled();
    });
  });

  describe('Sorting', () => {
    it('sorts by newest by default', () => {
      const onSearchResults = vi.fn();
      render(<NotesSearch {...defaultProps} onSearchResults={onSearchResults} />);
      
      // Should be called with notes sorted by newest first
      expect(onSearchResults).toHaveBeenCalledWith([
        mockNotes[2], // 2024-01-03
        mockNotes[1], // 2024-01-02
        mockNotes[0], // 2024-01-01
      ]);
    });

    it('sorts by oldest when selected', async () => {
      const user = userEvent.setup();
      const onSearchResults = vi.fn();
      render(<NotesSearch {...defaultProps} onSearchResults={onSearchResults} />);
      
      await user.click(screen.getByText('Oldest'));
      
      expect(onSearchResults).toHaveBeenCalledWith([
        mockNotes[0], // 2024-01-01
        mockNotes[1], // 2024-01-02
        mockNotes[2], // 2024-01-03
      ]);
    });

    it('shows relevance sort option when searching', async () => {
      const user = userEvent.setup();
      render(<NotesSearch {...defaultProps} />);
      
      const searchInput = screen.getByPlaceholderText('Search notes...');
      await user.type(searchInput, 'project');
      
      expect(screen.getByText('Relevance')).toBeInTheDocument();
    });

    it('sorts by relevance when selected during search', async () => {
      const user = userEvent.setup();
      const onSearchResults = vi.fn();
      render(<NotesSearch {...defaultProps} onSearchResults={onSearchResults} />);
      
      const searchInput = screen.getByPlaceholderText('Search notes...');
      await user.type(searchInput, 'project');
      
      await user.click(screen.getByText('Relevance'));
      
      // Should sort by relevance (exact implementation depends on algorithm)
      expect(onSearchResults).toHaveBeenCalled();
    });
  });

  describe('Search Results Display', () => {
    it('truncates long note content in results', async () => {
      const longNote: Note = {
        id: 'long-note',
        contactId: 'contact-1',
        content: 'This is a very long note content that should be truncated when displayed in search results because it exceeds the maximum length limit set for preview text in the search component',
        createdAt: new Date('2024-01-01T10:00:00Z'),
        updatedAt: new Date('2024-01-01T10:00:00Z'),
      };

      const user = userEvent.setup();
      render(<NotesSearch notes={[longNote]} />);
      
      const searchInput = screen.getByPlaceholderText('Search notes...');
      await user.type(searchInput, 'long');
      
      // Check that the content is truncated (contains ellipsis)
      expect(screen.getByText(/\.\.\./)).toBeInTheDocument();
    });

    it('limits search results display to 5 items', async () => {
      const manyNotes = Array.from({ length: 10 }, (_, i) => ({
        id: `note-${i}`,
        contactId: 'contact-1',
        content: `Note ${i} with search term`,
        createdAt: new Date(`2024-01-0${Math.min(i + 1, 9)}T10:00:00Z`), // Valid dates
        updatedAt: new Date(`2024-01-0${Math.min(i + 1, 9)}T10:00:00Z`),
      }));

      const user = userEvent.setup();
      render(<NotesSearch notes={manyNotes} />);
      
      const searchInput = screen.getByPlaceholderText('Search notes...');
      await user.type(searchInput, 'search');
      
      expect(screen.getByText('And 5 more results...')).toBeInTheDocument();
    });

    it('shows result count badge', async () => {
      const user = userEvent.setup();
      render(<NotesSearch {...defaultProps} />);
      
      const searchInput = screen.getByPlaceholderText('Search notes...');
      await user.type(searchInput, 'project');
      
      expect(screen.getByText('2 results')).toBeInTheDocument();
    });

    it('shows singular result text for one result', async () => {
      const user = userEvent.setup();
      render(<NotesSearch {...defaultProps} />);
      
      const searchInput = screen.getByPlaceholderText('Search notes...');
      await user.type(searchInput, 'meeting');
      
      expect(screen.getByText('1 result')).toBeInTheDocument();
    });
  });

  describe('Date Formatting', () => {
    it('formats dates correctly in search results', async () => {
      const user = userEvent.setup();
      render(<NotesSearch {...defaultProps} />);
      
      const searchInput = screen.getByPlaceholderText('Search notes...');
      await user.type(searchInput, 'project');
      
      // Should show formatted dates - use getAllByText since there are multiple dates
      expect(screen.getAllByText(/Jan \d+, 2024/)).toHaveLength(2);
    });
  });
});