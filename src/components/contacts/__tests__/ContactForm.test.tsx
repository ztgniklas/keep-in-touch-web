import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContactForm } from '../ContactForm';
import { Contact, ReminderFrequency } from '@/types/models';
import { CreateContactFormData, UpdateContactFormData } from '@/types/forms';

import { vi } from 'vitest';

// Mock the lucide-react icons
vi.mock('lucide-react', () => ({
  Loader2: ({ className }: { className?: string }) => (
    <div data-testid="loader-icon" className={className} />
  ),
}));

describe('ContactForm', () => {
  const mockContact: Contact = {
    id: '1',
    name: 'John Doe',
    email: 'john@example.com',
    phone: '+1234567890',
    groups: [],
    notes: [],
    reminderFrequency: ReminderFrequency.MONTHLY,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockOnSubmit = vi.fn();
  const mockOnCancel = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Create Mode', () => {
    it('renders create form with only name field', () => {
      render(
        <ContactForm
          mode="create"
          onSubmit={mockOnSubmit}
        />
      );

      expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
      expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/phone/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/reminder frequency/i)).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /create contact/i })).toBeInTheDocument();
    });

    it('validates required name field', async () => {
      const user = userEvent.setup();
      render(
        <ContactForm
          mode="create"
          onSubmit={mockOnSubmit}
        />
      );

      const submitButton = screen.getByRole('button', { name: /create contact/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/name is required/i)).toBeInTheDocument();
      });

      expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    it('submits valid create form data', async () => {
      const user = userEvent.setup();
      mockOnSubmit.mockResolvedValue(undefined);

      render(
        <ContactForm
          mode="create"
          onSubmit={mockOnSubmit}
        />
      );

      const nameInput = screen.getByLabelText(/name/i);
      const submitButton = screen.getByRole('button', { name: /create contact/i });

      await user.type(nameInput, 'Jane Doe');
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith({
          name: 'Jane Doe',
        });
      });
    });

    it('trims whitespace from name input', async () => {
      const user = userEvent.setup();
      mockOnSubmit.mockResolvedValue(undefined);

      render(
        <ContactForm
          mode="create"
          onSubmit={mockOnSubmit}
        />
      );

      const nameInput = screen.getByLabelText(/name/i);
      const submitButton = screen.getByRole('button', { name: /create contact/i });

      await user.type(nameInput, '  Jane Doe  ');
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith({
          name: 'Jane Doe',
        });
      });
    });
  });

  describe('Edit Mode', () => {
    it('renders edit form with all fields', () => {
      render(
        <ContactForm
          mode="edit"
          contact={mockContact}
          onSubmit={mockOnSubmit}
        />
      );

      expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/phone/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/reminder frequency/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /update contact/i })).toBeInTheDocument();
    });

    it('populates form with existing contact data', () => {
      render(
        <ContactForm
          mode="edit"
          contact={mockContact}
          onSubmit={mockOnSubmit}
        />
      );

      expect(screen.getByDisplayValue('John Doe')).toBeInTheDocument();
      expect(screen.getByDisplayValue('john@example.com')).toBeInTheDocument();
      expect(screen.getByDisplayValue('+1234567890')).toBeInTheDocument();
      
      const select = screen.getByDisplayValue('Monthly');
      expect(select).toBeInTheDocument();
    });

    it('validates email format', async () => {
      const user = userEvent.setup();
      render(
        <ContactForm
          mode="edit"
          contact={mockContact}
          onSubmit={mockOnSubmit}
        />
      );

      const emailInput = screen.getByLabelText(/email/i);
      const submitButton = screen.getByRole('button', { name: /update contact/i });

      await user.clear(emailInput);
      await user.type(emailInput, 'invalid-email');
      await user.click(submitButton);

      // The form should not submit with invalid email
      expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    it('validates phone format', async () => {
      const user = userEvent.setup();
      render(
        <ContactForm
          mode="edit"
          contact={mockContact}
          onSubmit={mockOnSubmit}
        />
      );

      const phoneInput = screen.getByLabelText(/phone/i);
      const submitButton = screen.getByRole('button', { name: /update contact/i });

      await user.clear(phoneInput);
      await user.type(phoneInput, 'invalid-phone');
      await user.click(submitButton);

      // The form should not submit with invalid phone
      expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    it('allows empty email and phone fields', async () => {
      const user = userEvent.setup();
      mockOnSubmit.mockResolvedValue(undefined);

      render(
        <ContactForm
          mode="edit"
          contact={mockContact}
          onSubmit={mockOnSubmit}
        />
      );

      const emailInput = screen.getByLabelText(/email/i);
      const phoneInput = screen.getByLabelText(/phone/i);
      const submitButton = screen.getByRole('button', { name: /update contact/i });

      await user.clear(emailInput);
      await user.clear(phoneInput);
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith({
          name: 'John Doe',
          email: '',
          phone: '',
          reminderFrequency: ReminderFrequency.MONTHLY,
        });
      });
    });

    it('submits valid edit form data', async () => {
      const user = userEvent.setup();
      mockOnSubmit.mockResolvedValue(undefined);

      render(
        <ContactForm
          mode="edit"
          contact={mockContact}
          onSubmit={mockOnSubmit}
        />
      );

      const nameInput = screen.getByLabelText(/name/i);
      const emailInput = screen.getByLabelText(/email/i);
      const submitButton = screen.getByRole('button', { name: /update contact/i });

      await user.clear(nameInput);
      await user.type(nameInput, 'Jane Smith');
      await user.clear(emailInput);
      await user.type(emailInput, 'jane@example.com');
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith({
          name: 'Jane Smith',
          email: 'jane@example.com',
          phone: '+1234567890',
          reminderFrequency: ReminderFrequency.MONTHLY,
        });
      });
    });
  });

  describe('Loading State', () => {
    it('disables form fields when loading', () => {
      render(
        <ContactForm
          mode="create"
          onSubmit={mockOnSubmit}
          isLoading={true}
        />
      );

      expect(screen.getByLabelText(/name/i)).toBeDisabled();
      expect(screen.getByRole('button', { name: /create contact/i })).toBeDisabled();
      expect(screen.getByTestId('loader-icon')).toBeInTheDocument();
    });

    it('shows loading spinner in submit button', () => {
      render(
        <ContactForm
          mode="edit"
          contact={mockContact}
          onSubmit={mockOnSubmit}
          isLoading={true}
        />
      );

      expect(screen.getByTestId('loader-icon')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /update contact/i })).toBeDisabled();
    });
  });

  describe('Cancel Functionality', () => {
    it('renders cancel button when onCancel is provided', () => {
      render(
        <ContactForm
          mode="create"
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
        />
      );

      expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
    });

    it('calls onCancel when cancel button is clicked', async () => {
      const user = userEvent.setup();
      render(
        <ContactForm
          mode="create"
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
        />
      );

      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      expect(mockOnCancel).toHaveBeenCalled();
    });

    it('does not render cancel button when onCancel is not provided', () => {
      render(
        <ContactForm
          mode="create"
          onSubmit={mockOnSubmit}
        />
      );

      expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
    });
  });

  describe('Form Reset', () => {
    it('resets form after successful create submission', async () => {
      const user = userEvent.setup();
      mockOnSubmit.mockResolvedValue(undefined);

      render(
        <ContactForm
          mode="create"
          onSubmit={mockOnSubmit}
        />
      );

      const nameInput = screen.getByLabelText(/name/i);
      const submitButton = screen.getByRole('button', { name: /create contact/i });

      await user.type(nameInput, 'Test Name');
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalled();
      });

      // Form should be reset after successful submission
      expect(nameInput).toHaveValue('');
    });

    it('does not reset form after successful edit submission', async () => {
      const user = userEvent.setup();
      mockOnSubmit.mockResolvedValue(undefined);

      render(
        <ContactForm
          mode="edit"
          contact={mockContact}
          onSubmit={mockOnSubmit}
        />
      );

      const nameInput = screen.getByLabelText(/name/i);
      const submitButton = screen.getByRole('button', { name: /update contact/i });

      await user.clear(nameInput);
      await user.type(nameInput, 'Updated Name');
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalled();
      });

      // Form should not be reset after edit
      expect(nameInput).toHaveValue('Updated Name');
    });
  });
});