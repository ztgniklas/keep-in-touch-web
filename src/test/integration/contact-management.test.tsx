import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@/test/utils';
import { createUserEvent } from '@/test/utils';
import { Contacts } from '@/pages/Contacts';
import { ContactService } from '@/services/contact.service';
import { createMockContact } from '@/test/utils';

// Mock the contact service
vi.mock('@/services/contact.service');

describe('Contact Management Integration', () => {
  let mockContactService: any;
  let user: any;

  beforeEach(async () => {
    user = await createUserEvent();
    mockContactService = {
      getAllContacts: vi.fn(),
      createContact: vi.fn(),
      updateContact: vi.fn(),
      deleteContact: vi.fn(),
      searchContacts: vi.fn(),
    };
    
    // Mock the service instance
    vi.mocked(ContactService).mockImplementation(() => mockContactService);
  });

  it('should display empty state when no contacts exist', async () => {
    mockContactService.getAllContacts.mockResolvedValue([]);

    render(<Contacts />);

    await waitFor(() => {
      expect(screen.getByText(/no contacts found/i)).toBeInTheDocument();
    });
  });

  it('should display contacts when they exist', async () => {
    const mockContacts = [
      createMockContact({ name: 'John Doe', email: 'john@example.com' }),
      createMockContact({ id: 'contact-2', name: 'Jane Smith', email: 'jane@example.com' }),
    ];
    
    mockContactService.getAllContacts.mockResolvedValue(mockContacts);

    render(<Contacts />);

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('Jane Smith')).toBeInTheDocument();
    });
  });

  it('should create a new contact successfully', async () => {
    const newContact = createMockContact({ name: 'New Contact' });
    mockContactService.getAllContacts.mockResolvedValue([]);
    mockContactService.createContact.mockResolvedValue(newContact);

    render(<Contacts />);

    // Fill out the quick add form
    const nameInput = screen.getByLabelText(/name/i);
    await user.type(nameInput, 'New Contact');

    const submitButton = screen.getByRole('button', { name: /add contact/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockContactService.createContact).toHaveBeenCalledWith({
        name: 'New Contact',
      });
    });
  });

  it('should handle search functionality', async () => {
    const mockContacts = [
      createMockContact({ name: 'John Doe' }),
      createMockContact({ id: 'contact-2', name: 'Jane Smith' }),
    ];
    
    mockContactService.getAllContacts.mockResolvedValue(mockContacts);
    mockContactService.searchContacts.mockResolvedValue([mockContacts[0]]);

    render(<Contacts />);

    // Wait for initial load
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    // Search for John
    const searchInput = screen.getByPlaceholderText(/search contacts/i);
    await user.type(searchInput, 'John');

    await waitFor(() => {
      expect(mockContactService.searchContacts).toHaveBeenCalledWith({
        query: 'John',
      });
    });
  });

  it('should handle contact editing', async () => {
    const mockContact = createMockContact({ name: 'John Doe' });
    mockContactService.getAllContacts.mockResolvedValue([mockContact]);
    mockContactService.updateContact.mockResolvedValue({
      ...mockContact,
      name: 'John Updated',
    });

    render(<Contacts />);

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    // Click edit button
    const editButton = screen.getByRole('button', { name: /edit/i });
    await user.click(editButton);

    // Update the name
    const nameInput = screen.getByDisplayValue('John Doe');
    await user.clear(nameInput);
    await user.type(nameInput, 'John Updated');

    // Save changes
    const saveButton = screen.getByRole('button', { name: /save/i });
    await user.click(saveButton);

    await waitFor(() => {
      expect(mockContactService.updateContact).toHaveBeenCalledWith(
        mockContact.id,
        expect.objectContaining({
          name: 'John Updated',
        })
      );
    });
  });

  it('should handle contact deletion', async () => {
    const mockContact = createMockContact({ name: 'John Doe' });
    mockContactService.getAllContacts.mockResolvedValue([mockContact]);
    mockContactService.deleteContact.mockResolvedValue(undefined);

    render(<Contacts />);

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    // Click delete button
    const deleteButton = screen.getByRole('button', { name: /delete/i });
    await user.click(deleteButton);

    // Confirm deletion
    const confirmButton = screen.getByRole('button', { name: /confirm/i });
    await user.click(confirmButton);

    await waitFor(() => {
      expect(mockContactService.deleteContact).toHaveBeenCalledWith(mockContact.id);
    });
  });

  it('should handle errors gracefully', async () => {
    mockContactService.getAllContacts.mockRejectedValue(new Error('Network error'));

    render(<Contacts />);

    await waitFor(() => {
      expect(screen.getByText(/error loading contacts/i)).toBeInTheDocument();
    });
  });

  it('should validate form inputs', async () => {
    mockContactService.getAllContacts.mockResolvedValue([]);

    render(<Contacts />);

    // Try to submit empty form
    const submitButton = screen.getByRole('button', { name: /add contact/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/name is required/i)).toBeInTheDocument();
    });

    expect(mockContactService.createContact).not.toHaveBeenCalled();
  });
});