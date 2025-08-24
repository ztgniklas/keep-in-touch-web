import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@/test/utils';
import { createUserEvent, mockDate, restoreDate } from '@/test/utils';
import App from '@/App';

// Mock all services
vi.mock('@/services/contact.service');
vi.mock('@/services/reminder.service');
vi.mock('@/services/note.service');
vi.mock('@/services/notification.service');

describe('Critical User Journeys E2E', () => {
  let user: any;

  beforeEach(async () => {
    user = await createUserEvent();
    mockDate('2024-01-15T10:00:00Z');
  });

  afterEach(() => {
    restoreDate();
  });

  it('should complete the full contact management journey', async () => {
    render(<App />);

    // 1. Navigate to contacts page
    await user.click(screen.getByRole('link', { name: /contacts/i }));
    
    await waitFor(() => {
      expect(screen.getByText(/contacts/i)).toBeInTheDocument();
    });

    // 2. Add a new contact
    const nameInput = screen.getByLabelText(/name/i);
    await user.type(nameInput, 'Alice Johnson');
    
    const emailInput = screen.getByLabelText(/email/i);
    await user.type(emailInput, 'alice@example.com');

    const addButton = screen.getByRole('button', { name: /add contact/i });
    await user.click(addButton);

    // 3. Verify contact was added
    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
    });

    // 4. Edit the contact
    const editButton = screen.getByRole('button', { name: /edit/i });
    await user.click(editButton);

    const phoneInput = screen.getByLabelText(/phone/i);
    await user.type(phoneInput, '+1234567890');

    const saveButton = screen.getByRole('button', { name: /save/i });
    await user.click(saveButton);

    // 5. Add a note to the contact
    const addNoteButton = screen.getByRole('button', { name: /add note/i });
    await user.click(addNoteButton);

    const noteInput = screen.getByLabelText(/note content/i);
    await user.type(noteInput, 'Met at the conference, works in tech');

    const saveNoteButton = screen.getByRole('button', { name: /save note/i });
    await user.click(saveNoteButton);

    // 6. Verify note was added
    await waitFor(() => {
      expect(screen.getByText('Met at the conference, works in tech')).toBeInTheDocument();
    });
  });

  it('should complete the reminder workflow journey', async () => {
    render(<App />);

    // 1. Navigate to reminders page
    await user.click(screen.getByRole('link', { name: /reminders/i }));
    
    await waitFor(() => {
      expect(screen.getByText(/reminders/i)).toBeInTheDocument();
    });

    // 2. Create a new reminder
    const newReminderButton = screen.getByRole('button', { name: /new reminder/i });
    await user.click(newReminderButton);

    // 3. Fill out reminder form
    const contactSelect = screen.getByRole('combobox', { name: /contact/i });
    await user.click(contactSelect);
    await user.click(screen.getByText('Alice Johnson'));

    const frequencySelect = screen.getByRole('combobox', { name: /frequency/i });
    await user.click(frequencySelect);
    await user.click(screen.getByText('Weekly'));

    const createButton = screen.getByRole('button', { name: /create reminder/i });
    await user.click(createButton);

    // 4. Verify reminder was created
    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
      expect(screen.getByText(/weekly/i)).toBeInTheDocument();
    });

    // 5. Skip the reminder
    const skipButton = screen.getByRole('button', { name: /skip/i });
    await user.click(skipButton);

    // 6. Verify reminder was rescheduled
    await waitFor(() => {
      expect(screen.getByText(/rescheduled/i)).toBeInTheDocument();
    });
  });

  it('should handle the complete onboarding flow', async () => {
    render(<App />);

    // 1. Start on dashboard (empty state)
    await waitFor(() => {
      expect(screen.getByText(/dashboard/i)).toBeInTheDocument();
      expect(screen.getByText(/no contacts added yet/i)).toBeInTheDocument();
    });

    // 2. Click quick add contact from dashboard
    const quickAddButton = screen.getByRole('button', { name: /quick add contact/i });
    await user.click(quickAddButton);

    // 3. Add first contact
    const nameInput = screen.getByLabelText(/name/i);
    await user.type(nameInput, 'First Contact');

    const addButton = screen.getByRole('button', { name: /add contact/i });
    await user.click(addButton);

    // 4. Navigate back to dashboard
    await user.click(screen.getByRole('link', { name: /dashboard/i }));

    // 5. Verify dashboard shows updated stats
    await waitFor(() => {
      expect(screen.getByText('1')).toBeInTheDocument(); // Contact count
    });

    // 6. Set up first reminder
    await user.click(screen.getByRole('link', { name: /reminders/i }));
    
    const newReminderButton = screen.getByRole('button', { name: /new reminder/i });
    await user.click(newReminderButton);

    const contactSelect = screen.getByRole('combobox', { name: /contact/i });
    await user.click(contactSelect);
    await user.click(screen.getByText('First Contact'));

    const createButton = screen.getByRole('button', { name: /create reminder/i });
    await user.click(createButton);

    // 7. Verify onboarding is complete
    await waitFor(() => {
      expect(screen.getByText('First Contact')).toBeInTheDocument();
    });
  });

  it('should handle error scenarios gracefully', async () => {
    // Mock network error
    const mockError = new Error('Network request failed');
    vi.mocked(fetch).mockRejectedValue(mockError);

    render(<App />);

    // Navigate to contacts
    await user.click(screen.getByRole('link', { name: /contacts/i }));

    // Try to add a contact (should fail)
    const nameInput = screen.getByLabelText(/name/i);
    await user.type(nameInput, 'Test Contact');

    const addButton = screen.getByRole('button', { name: /add contact/i });
    await user.click(addButton);

    // Verify error is displayed
    await waitFor(() => {
      expect(screen.getByText(/error/i)).toBeInTheDocument();
    });

    // Verify retry functionality
    const retryButton = screen.getByRole('button', { name: /retry/i });
    expect(retryButton).toBeInTheDocument();
  });

  it('should maintain data consistency across navigation', async () => {
    render(<App />);

    // 1. Add contact on contacts page
    await user.click(screen.getByRole('link', { name: /contacts/i }));
    
    const nameInput = screen.getByLabelText(/name/i);
    await user.type(nameInput, 'Consistent Contact');
    
    const addButton = screen.getByRole('button', { name: /add contact/i });
    await user.click(addButton);

    // 2. Navigate to reminders
    await user.click(screen.getByRole('link', { name: /reminders/i }));

    // 3. Create reminder for the contact
    const newReminderButton = screen.getByRole('button', { name: /new reminder/i });
    await user.click(newReminderButton);

    const contactSelect = screen.getByRole('combobox', { name: /contact/i });
    await user.click(contactSelect);
    
    // 4. Verify contact appears in dropdown
    await waitFor(() => {
      expect(screen.getByText('Consistent Contact')).toBeInTheDocument();
    });

    await user.click(screen.getByText('Consistent Contact'));

    const createButton = screen.getByRole('button', { name: /create reminder/i });
    await user.click(createButton);

    // 5. Navigate back to contacts
    await user.click(screen.getByRole('link', { name: /contacts/i }));

    // 6. Verify contact still exists
    await waitFor(() => {
      expect(screen.getByText('Consistent Contact')).toBeInTheDocument();
    });

    // 7. Navigate to dashboard
    await user.click(screen.getByRole('link', { name: /dashboard/i }));

    // 8. Verify stats are updated
    await waitFor(() => {
      expect(screen.getByText('1')).toBeInTheDocument(); // Contact count
      expect(screen.getByText('1')).toBeInTheDocument(); // Reminder count
    });
  });

  it('should handle accessibility navigation', async () => {
    render(<App />);

    // Test keyboard navigation
    await user.tab(); // Skip link
    await user.tab(); // First navigation item
    
    // Verify focus is on navigation
    expect(screen.getByRole('link', { name: /dashboard/i })).toHaveFocus();

    // Navigate using keyboard
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('link', { name: /contacts/i })).toHaveFocus();

    await user.keyboard('{Enter}');
    
    // Verify navigation worked
    await waitFor(() => {
      expect(screen.getByText(/contacts/i)).toBeInTheDocument();
    });

    // Test form accessibility
    await user.tab(); // Focus on first form element
    const nameInput = screen.getByLabelText(/name/i);
    expect(nameInput).toHaveFocus();

    // Test ARIA labels and descriptions
    expect(nameInput).toHaveAttribute('aria-required', 'true');
    expect(nameInput).toHaveAccessibleName();
  });
});