import { screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ContactDetailView } from '../ContactDetailView';
import { contactAPI } from '@/api';
import type { Contact } from '@/types/models';
import { renderWithProviders } from '@/test/utils';

vi.mock('@/api');

const mockContact: Contact = {
  id: '1',
  name: 'John Doe',
  email: 'john@example.com',
  phone: '+1234567890',
  groups: [
    {
      id: 'group1',
      name: 'Friends',
      color: '#3b82f6',
      contactCount: 5,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01')
    }
  ],
  notes: [],
  lastContactDate: new Date('2024-01-10'),
  reminderFrequency: 'monthly' as any,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01')
};

describe('ContactDetailView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(contactAPI.getContact).mockResolvedValue({ success: true, data: mockContact, message: 'Success' });
  });

  it('renders loading state initially', () => {
    renderWithProviders(<ContactDetailView contactId="1" />);
    expect(screen.getByText((content, element) => element.classList.contains('animate-pulse'))).toBeInTheDocument();
  });

  it('renders contact details after loading', async () => {
    renderWithProviders(<ContactDetailView contactId="1" />);
    
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: /john doe/i })).toBeInTheDocument();
      expect(screen.getByText('john@example.com')).toBeInTheDocument();
    });
  });
});