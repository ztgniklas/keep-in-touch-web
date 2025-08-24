import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CreateContactForm } from '../CreateContactForm';
import { contactService } from '@/services/contact.service';
import { Contact } from '@/types/models';

import { vi } from 'vitest';

// Mock the contact service
vi.mock('@/services/contact.service', () => ({
  contactService: {
    createContact: vi.fn(),
  },
}));

// Mock the lucide-react icons
vi.mock('lucide-react', () => ({
  Loader2: ({ className }: { className?: string }) => (
    <div data-testid="loader-icon" className={className} />
  ),
  Plus: ({ className }: { className?: string }) => (
    <div data-testid="plus-icon" className={className} />
  ),
}));

const mockContactService = contactService as any;

describe('CreateContactForm', () => {
  const mockContact: Contact = {
    id: '1',
    name: 'John Doe',
    email: undefined,
    phone: undefined,
    groups: [],
    notes: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockOnSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders create contact form', () => {
    render(<CreateContactForm />);

    expect(screen.getByText(/add new contact/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create contact/i })).toBeInTheDocument();
    expect(screen.getByTestId('plus-icon')).toBeInTheDocument();
  });

  it('validates required name field', async () => {
    const user = userEvent.setup();
    render(<CreateContactForm />);

    const submitButton = screen.getByRole('button', { name: /create contact/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/name is required/i)).toBeInTheDocument();
    });

    expect(mockContactService.createContact).not.toHaveBeenCalled();
  });

  it('creates contact successfully', async () => {
    const user = userEvent.setup();
    mockContactService.createContact.mockResolvedValue(mockContact);

    render(<CreateContactForm onSuccess={mockOnSuccess} />);

    const nameInput = screen.getByLabelText(/name/i);
    const submitButton = screen.getByRole('button', { name: /create contact/i });

    await user.type(nameInput, 'John Doe');
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockContactService.createContact).toHaveBeenCalledWith({
        name: 'John Doe',
      });
    });

    expect(mockOnSuccess).toHaveBeenCalledWith(mockContact);
    expect(nameInput).toHaveValue(''); // Form should be reset
  });

  it('shows loading state during submission', async () => {
    const user = userEvent.setup();
    // Create a promise that we can control
    let resolvePromise: (value: Contact) => void;
    const promise = new Promise<Contact>((resolve) => {
      resolvePromise = resolve;
    });
    mockContactService.createContact.mockReturnValue(promise);

    render(<CreateContactForm />);

    const nameInput = screen.getByLabelText(/name/i);
    const submitButton = screen.getByRole('button', { name: /create contact/i });

    await user.type(nameInput, 'John Doe');
    await user.click(submitButton);

    // Should show loading state
    expect(screen.getByTestId('loader-icon')).toBeInTheDocument();
    expect(submitButton).toBeDisabled();
    expect(nameInput).toBeDisabled();

    // Resolve the promise
    resolvePromise!(mockContact);

    await waitFor(() => {
      expect(screen.queryByTestId('loader-icon')).not.toBeInTheDocument();
    });

    expect(submitButton).not.toBeDisabled();
    expect(nameInput).not.toBeDisabled();
  });

  it('displays error message on submission failure', async () => {
    const user = userEvent.setup();
    const errorMessage = 'Failed to create contact';
    mockContactService.createContact.mockRejectedValue(new Error(errorMessage));

    render(<CreateContactForm />);

    const nameInput = screen.getByLabelText(/name/i);
    const submitButton = screen.getByRole('button', { name: /create contact/i });

    await user.type(nameInput, 'John Doe');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });

    expect(mockOnSuccess).not.toHaveBeenCalled();
    expect(nameInput).toHaveValue('John Doe'); // Form should not be reset on error
  });

  it('displays generic error message for unknown errors', async () => {
    const user = userEvent.setup();
    mockContactService.createContact.mockRejectedValue('Unknown error');

    render(<CreateContactForm />);

    const nameInput = screen.getByLabelText(/name/i);
    const submitButton = screen.getByRole('button', { name: /create contact/i });

    await user.type(nameInput, 'John Doe');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/failed to create contact/i)).toBeInTheDocument();
    });
  });

  it('applies custom className', () => {
    const { container } = render(<CreateContactForm className="custom-class" />);
    
    const card = container.querySelector('.custom-class');
    expect(card).toBeInTheDocument();
  });

  it('trims whitespace from name input', async () => {
    const user = userEvent.setup();
    mockContactService.createContact.mockResolvedValue(mockContact);

    render(<CreateContactForm />);

    const nameInput = screen.getByLabelText(/name/i);
    const submitButton = screen.getByRole('button', { name: /create contact/i });

    await user.type(nameInput, '  John Doe  ');
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockContactService.createContact).toHaveBeenCalledWith({
        name: 'John Doe',
      });
    });
  });

  it('validates name length constraints', async () => {
    const user = userEvent.setup();
    render(<CreateContactForm />);

    const nameInput = screen.getByLabelText(/name/i);
    const submitButton = screen.getByRole('button', { name: /create contact/i });

    // Test maximum length validation
    const longName = 'a'.repeat(101);
    await user.type(nameInput, longName);
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/name must be less than 100 characters/i)).toBeInTheDocument();
    });

    expect(mockContactService.createContact).not.toHaveBeenCalled();
  });
});