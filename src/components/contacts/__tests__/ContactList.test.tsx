import { screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ContactList } from '../ContactList';
import { contactAPI } from '@/api';
import type { Contact } from '@/types/models';
import { renderWithProviders } from '@/test/utils';

vi.mock('@/api');

const mockContacts: Contact[] = [
  {
    id: '1',
    name: 'Alice Johnson',
    email: 'alice@example.com',
    groups: [],
    notes: [],
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    lastContactDate: null,
    reminderFrequency: null,
    phone: null,
  },
  {
    id: '2',
    name: 'Bob Smith',
    email: 'bob@example.com',
    groups: [],
    notes: [],
    createdAt: new Date('2024-01-02'),
    updatedAt: new Date('2024-01-02'),
    lastContactDate: null,
    reminderFrequency: null,
    phone: null,
  }
];

const mockSearchResponse = {
  success: true,
  message: 'Contacts retrieved successfully',
  data: {
    items: mockContacts,
    total: 2,
  },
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
  data: {
    items: [],
    total: 0,
  },
  pagination: {
    total: 0,
    limit: 12,
    offset: 0,
    hasMore: false
  }
};

describe('ContactList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(contactAPI.searchContacts).mockResolvedValue(mockSearchResponse as any);
  });

  it('renders loading state initially', () => {
    renderWithProviders(<ContactList />);
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it('renders contacts after loading', async () => {
    renderWithProviders(<ContactList />);
    
    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
      expect(screen.getByText('Bob Smith')).toBeInTheDocument();
    });
  });

  it('displays search input', async () => {
    renderWithProviders(<ContactList />);
    
    await waitFor(() => {
      expect(screen.getByPlaceholderText('Search contacts by name...')).toBeInTheDocument();
    });
  });

  it('filters contacts when searching', async () => {
    renderWithProviders(<ContactList />);
    
    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText('Search contacts by name...');
    fireEvent.change(searchInput, { target: { value: 'Alice' } });

    await waitFor(() => {
      expect(contactAPI.searchContacts).toHaveBeenCalledWith(
        expect.objectContaining({
          query: 'Alice'
        })
      );
    }, { timeout: 500 });
  });

  it('shows empty state when no contacts', async () => {
    vi.mocked(contactAPI.searchContacts).mockResolvedValue(mockEmptyResponse as any);
    
    renderWithProviders(<ContactList />);
    
    await waitFor(() => {
      expect(screen.getByText('No contacts yet')).toBeInTheDocument();
    });
  });

  it('shows error state when loading fails', async () => {
    vi.mocked(contactAPI.searchContacts).mockRejectedValue(new Error('Failed to load'));
    
    renderWithProviders(<ContactList />);
    
    await waitFor(() => {
      expect(screen.getByText('Failed to Load Contacts')).toBeInTheDocument();
    });
  });
});