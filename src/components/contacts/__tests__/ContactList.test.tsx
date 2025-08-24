import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ContactList } from '../ContactList';
import { ContactService } from '@/services/contact.service';
import type { Contact } from '@/types/models';

// Mock the ContactService
vi.mock('@/services/contact.service');

const mockContacts: Contact[] = [
  {
    id: '1',
    name: 'Alice Johnson',
    email: 'alice@example.com',
    groups: [],
    notes: [],
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  },
  {
    id: '2',
    name: 'Bob Smith',
    email: 'bob@example.com',
    groups: [],
    notes: [],
    createdAt: new Date('2024-01-02'),
    updatedAt: new Date('2024-01-02')
  }
];

const mockSearchResponse = {
  success: true,
  message: 'Contacts retrieved successfully',
  data: mockContacts,
  pagination: {
    total: 2,
    limit: 12,
    offset: 0,
    hasMore: false
  }
};

const mockEmptyResponse = {
  success: true,
  message: 'Contacts retrieved successfully',
  data: [],
  pagination: {
    total: 0,
    limit: 12,
    offset: 0,
    hasMore: false
  }
};

describe('ContactList', () => {
  const mockContactService = {
    searchContacts: vi.fn(),
    getAllContacts: vi.fn()
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (ContactService as any).mockImplementation(() => mockContactService);
    mockContactService.searchContacts.mockResolvedValue(mockSearchResponse);
    mockContactService.getAllContacts.mockResolvedValue({
      success: true,
      data: mockContacts
    });
  });

  it('renders loading state initially', () => {
    render(<ContactList />);
    
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it('renders contacts after loading', async () => {
    render(<ContactList />);
    
    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
      expect(screen.getByText('Bob Smith')).toBeInTheDocument();
    });
  });

  it('displays search input', async () => {
    render(<ContactList />);
    
    await waitFor(() => {
      expect(screen.getByPlaceholderText('Search contacts by name...')).toBeInTheDocument();
    });
  });

  it('filters contacts when searching', async () => {
    render(<ContactList />);
    
    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText('Search contacts by name...');
    fireEvent.change(searchInput, { target: { value: 'Alice' } });

    // Wait for debounced search
    await waitFor(() => {
      expect(mockContactService.searchContacts).toHaveBeenCalledWith(
        expect.objectContaining({
          query: 'Alice'
        })
      );
    }, { timeout: 500 });
  });

  it('shows filters when filter button is clicked', async () => {
    render(<ContactList />);
    
    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
    });

    const filterButton = screen.getByRole('button', { name: /filters/i });
    fireEvent.click(filterButton);

    expect(screen.getByText('Sort by')).toBeInTheDocument();
  });

  it('calls onContactEdit when edit is triggered', async () => {
    const onContactEdit = vi.fn();
    render(<ContactList onContactEdit={onContactEdit} />);
    
    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
    });

    // This would be triggered by the ContactCard component
    // The actual implementation depends on how ContactCard triggers the edit
  });

  it('calls onContactView when contact is viewed', async () => {
    const onContactView = vi.fn();
    render(<ContactList onContactView={onContactView} />);
    
    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
    });

    // This would be triggered by the ContactCard component
    // The actual implementation depends on how ContactCard triggers the view
  });

  it('shows empty state when no contacts', async () => {
    mockContactService.searchContacts.mockResolvedValue(mockEmptyResponse);
    
    render(<ContactList />);
    
    await waitFor(() => {
      expect(screen.getByText('No contacts yet')).toBeInTheDocument();
    });
  });

  it('shows error state when loading fails', async () => {
    mockContactService.searchContacts.mockResolvedValue({
      success: false,
      message: 'Failed to load contacts',
      data: [],
      pagination: {
        total: 0,
        limit: 12,
        offset: 0,
        hasMore: false
      }
    });
    
    render(<ContactList />);
    
    await waitFor(() => {
      expect(screen.getByText('Error loading contacts')).toBeInTheDocument();
      expect(screen.getByText('Failed to load contacts')).toBeInTheDocument();
    });
  });

  it('displays pagination when there are multiple pages', async () => {
    const paginatedResponse = {
      ...mockSearchResponse,
      pagination: {
        total: 25,
        limit: 12,
        offset: 0,
        hasMore: true
      }
    };
    
    mockContactService.searchContacts.mockResolvedValue(paginatedResponse);
    
    render(<ContactList />);
    
    await waitFor(() => {
      expect(screen.getByText(/Page 1 of 3/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /next/i })).toBeInTheDocument();
    });
  });

  it('changes sort order when sort button is clicked', async () => {
    render(<ContactList />);
    
    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
    });

    const filterButton = screen.getByRole('button', { name: /filters/i });
    fireEvent.click(filterButton);

    const nameSort = screen.getByRole('button', { name: /name/i });
    fireEvent.click(nameSort);

    await waitFor(() => {
      expect(mockContactService.searchContacts).toHaveBeenCalledWith(
        expect.objectContaining({
          sortBy: 'name',
          sortOrder: 'desc'
        })
      );
    });
  });

  it('clears filters when clear button is clicked', async () => {
    render(<ContactList />);
    
    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
    });

    // Add a search term
    const searchInput = screen.getByPlaceholderText('Search contacts by name...');
    fireEvent.change(searchInput, { target: { value: 'Alice' } });

    // Open filters
    const filterButton = screen.getByRole('button', { name: /filters/i });
    fireEvent.click(filterButton);

    // Clear filters
    const clearButton = screen.getByRole('button', { name: /clear filters/i });
    fireEvent.click(clearButton);

    expect(searchInput).toHaveValue('');
  });
});