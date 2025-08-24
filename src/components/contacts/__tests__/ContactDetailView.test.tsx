import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ContactDetailView } from '../ContactDetailView';
import { ContactService } from '@/services/contact.service';
import type { Contact } from '@/types/models';

// Mock the ContactService
vi.mock('@/services/contact.service');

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
  notes: [
    {
      id: 'note1',
      contactId: '1',
      content: 'Met at the conference last week',
      createdAt: new Date('2024-01-15'),
      updatedAt: new Date('2024-01-15')
    },
    {
      id: 'note2',
      contactId: '1',
      content: 'Discussed potential collaboration',
      createdAt: new Date('2024-01-10'),
      updatedAt: new Date('2024-01-10')
    }
  ],
  lastContactDate: new Date('2024-01-10'),
  reminderFrequency: 'monthly' as any,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01')
};

describe('ContactDetailView', () => {
  const mockContactService = {
    getContact: vi.fn()
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (ContactService as any).mockImplementation(() => mockContactService);
    mockContactService.getContact.mockResolvedValue({
      success: true,
      message: 'Contact retrieved successfully',
      data: mockContact
    });
  });

  it('renders loading state initially', () => {
    render(<ContactDetailView contactId="1" />);
    
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it('renders contact details after loading', async () => {
    render(<ContactDetailView contactId="1" />);
    
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('john@example.com')).toBeInTheDocument();
      expect(screen.getByText('+1234567890')).toBeInTheDocument();
      expect(screen.getByText('Friends')).toBeInTheDocument();
    });
  });

  it('displays contact information sections', async () => {
    render(<ContactDetailView contactId="1" />);
    
    await waitFor(() => {
      expect(screen.getByText('Contact Information')).toBeInTheDocument();
      expect(screen.getByText('Full Name')).toBeInTheDocument();
      expect(screen.getByText('Email Address')).toBeInTheDocument();
      expect(screen.getByText('Phone Number')).toBeInTheDocument();
      expect(screen.getByText('Last Contact')).toBeInTheDocument();
      expect(screen.getByText('Reminder Frequency')).toBeInTheDocument();
    });
  });

  it('displays notes section with correct count', async () => {
    render(<ContactDetailView contactId="1" />);
    
    await waitFor(() => {
      expect(screen.getByText('Notes (2)')).toBeInTheDocument();
      expect(screen.getByText('Met at the conference last week')).toBeInTheDocument();
      expect(screen.getByText('Discussed potential collaboration')).toBeInTheDocument();
    });
  });

  it('shows notes in chronological order (newest first)', async () => {
    render(<ContactDetailView contactId="1" />);
    
    await waitFor(() => {
      const notes = screen.getAllByText(/Met at the conference|Discussed potential/);
      expect(notes[0]).toHaveTextContent('Met at the conference last week');
      expect(notes[1]).toHaveTextContent('Discussed potential collaboration');
    });
  });

  it('calls onBack when back button is clicked', async () => {
    const onBack = vi.fn();
    render(<ContactDetailView contactId="1" onBack={onBack} />);
    
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    const backButton = screen.getByRole('button', { name: /back/i });
    fireEvent.click(backButton);
    
    expect(onBack).toHaveBeenCalled();
  });

  it('calls onEdit when edit button is clicked', async () => {
    const onEdit = vi.fn();
    render(<ContactDetailView contactId="1" onEdit={onEdit} />);
    
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    const editButton = screen.getByRole('button', { name: /edit contact/i });
    fireEvent.click(editButton);
    
    expect(onEdit).toHaveBeenCalledWith(mockContact);
  });

  it('shows add note form when add note button is clicked', async () => {
    render(<ContactDetailView contactId="1" />);
    
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    const addNoteButton = screen.getByRole('button', { name: /add note/i });
    fireEvent.click(addNoteButton);
    
    expect(screen.getByPlaceholderText('Add a note about this contact...')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save note/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
  });

  it('adds new note when save is clicked', async () => {
    render(<ContactDetailView contactId="1" />);
    
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    // Click add note
    const addNoteButton = screen.getByRole('button', { name: /add note/i });
    fireEvent.click(addNoteButton);
    
    // Type note content
    const noteInput = screen.getByPlaceholderText('Add a note about this contact...');
    fireEvent.change(noteInput, { target: { value: 'New note content' } });
    
    // Save note
    const saveButton = screen.getByRole('button', { name: /save note/i });
    fireEvent.click(saveButton);
    
    await waitFor(() => {
      expect(screen.getByText('New note content')).toBeInTheDocument();
    });
  });

  it('cancels note addition when cancel is clicked', async () => {
    render(<ContactDetailView contactId="1" />);
    
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    // Click add note
    const addNoteButton = screen.getByRole('button', { name: /add note/i });
    fireEvent.click(addNoteButton);
    
    // Type note content
    const noteInput = screen.getByPlaceholderText('Add a note about this contact...');
    fireEvent.change(noteInput, { target: { value: 'New note content' } });
    
    // Cancel
    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    fireEvent.click(cancelButton);
    
    expect(screen.queryByPlaceholderText('Add a note about this contact...')).not.toBeInTheDocument();
  });

  it('shows error state when contact loading fails', async () => {
    mockContactService.getContact.mockResolvedValue({
      success: false,
      message: 'Contact not found',
      data: null
    });
    
    render(<ContactDetailView contactId="1" />);
    
    await waitFor(() => {
      expect(screen.getByText('Contact not found')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
    });
  });

  it('shows empty notes state when contact has no notes', async () => {
    const contactWithoutNotes = {
      ...mockContact,
      notes: []
    };
    
    mockContactService.getContact.mockResolvedValue({
      success: true,
      data: contactWithoutNotes
    });
    
    render(<ContactDetailView contactId="1" />);
    
    await waitFor(() => {
      expect(screen.getByText('No notes yet')).toBeInTheDocument();
      expect(screen.getByText(/Add notes to keep track of your conversations/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /add first note/i })).toBeInTheDocument();
    });
  });

  it('handles keyboard shortcuts in note input', async () => {
    render(<ContactDetailView contactId="1" />);
    
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    // Click add note
    const addNoteButton = screen.getByRole('button', { name: /add note/i });
    fireEvent.click(addNoteButton);
    
    const noteInput = screen.getByPlaceholderText('Add a note about this contact...');
    fireEvent.change(noteInput, { target: { value: 'Test note' } });
    
    // Test Enter key to save
    fireEvent.keyDown(noteInput, { key: 'Enter', shiftKey: false });
    
    await waitFor(() => {
      expect(screen.getByText('Test note')).toBeInTheDocument();
    });
  });

  it('handles escape key to cancel note addition', async () => {
    render(<ContactDetailView contactId="1" />);
    
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    // Click add note
    const addNoteButton = screen.getByRole('button', { name: /add note/i });
    fireEvent.click(addNoteButton);
    
    const noteInput = screen.getByPlaceholderText('Add a note about this contact...');
    
    // Test Escape key to cancel
    fireEvent.keyDown(noteInput, { key: 'Escape' });
    
    expect(screen.queryByPlaceholderText('Add a note about this contact...')).not.toBeInTheDocument();
  });
});