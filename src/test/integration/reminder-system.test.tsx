import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@/test/utils';
import { createUserEvent } from '@/test/utils';
import { Reminders } from '@/pages/Reminders';
import { ReminderService } from '@/services/reminder.service';
import { ContactService } from '@/services/contact.service';
import { createMockReminder, createMockContact } from '@/test/utils';

// Mock the services
vi.mock('@/services/reminder.service');
vi.mock('@/services/contact.service');

describe('Reminder System Integration', () => {
  let mockReminderService: any;
  let mockContactService: any;
  let user: any;

  beforeEach(async () => {
    user = await createUserEvent();
    
    mockReminderService = {
      getActiveReminders: vi.fn(),
      createReminder: vi.fn(),
      updateReminder: vi.fn(),
      skipReminder: vi.fn(),
      completeReminder: vi.fn(),
      rescheduleReminder: vi.fn(),
    };
    
    mockContactService = {
      getAllContacts: vi.fn(),
    };
    
    vi.mocked(ReminderService).mockImplementation(() => mockReminderService);
    vi.mocked(ContactService).mockImplementation(() => mockContactService);
  });

  it('should display empty state when no reminders exist', async () => {
    mockReminderService.getActiveReminders.mockResolvedValue([]);
    mockContactService.getAllContacts.mockResolvedValue([]);

    render(<Reminders />);

    await waitFor(() => {
      expect(screen.getByText(/no active reminders/i)).toBeInTheDocument();
    });
  });

  it('should display active reminders', async () => {
    const mockContact = createMockContact({ name: 'John Doe' });
    const mockReminder = createMockReminder({
      contactId: mockContact.id,
      scheduledDate: new Date('2024-02-01'),
    });
    
    const reminderWithContact = { ...mockReminder, contact: mockContact };
    
    mockReminderService.getActiveReminders.mockResolvedValue([reminderWithContact]);
    mockContactService.getAllContacts.mockResolvedValue([mockContact]);

    render(<Reminders />);

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText(/february 1, 2024/i)).toBeInTheDocument();
    });
  });

  it('should create a new reminder', async () => {
    const mockContact = createMockContact({ name: 'John Doe' });
    const newReminder = createMockReminder({ contactId: mockContact.id });
    
    mockReminderService.getActiveReminders.mockResolvedValue([]);
    mockContactService.getAllContacts.mockResolvedValue([mockContact]);
    mockReminderService.createReminder.mockResolvedValue(newReminder);

    render(<Reminders />);

    // Click new reminder button
    const newReminderButton = screen.getByRole('button', { name: /new reminder/i });
    await user.click(newReminderButton);

    // Fill out the form
    const contactSelect = screen.getByRole('combobox', { name: /contact/i });
    await user.click(contactSelect);
    await user.click(screen.getByText('John Doe'));

    const frequencySelect = screen.getByRole('combobox', { name: /frequency/i });
    await user.click(frequencySelect);
    await user.click(screen.getByText('Weekly'));

    // Submit the form
    const submitButton = screen.getByRole('button', { name: /create reminder/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockReminderService.createReminder).toHaveBeenCalledWith(
        expect.objectContaining({
          contactId: mockContact.id,
          frequency: 'weekly',
        })
      );
    });
  });

  it('should skip a reminder', async () => {
    const mockContact = createMockContact({ name: 'John Doe' });
    const mockReminder = createMockReminder({ contactId: mockContact.id });
    const reminderWithContact = { ...mockReminder, contact: mockContact };
    
    mockReminderService.getActiveReminders.mockResolvedValue([reminderWithContact]);
    mockContactService.getAllContacts.mockResolvedValue([mockContact]);
    mockReminderService.skipReminder.mockResolvedValue(mockReminder);

    render(<Reminders />);

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    // Click skip button
    const skipButton = screen.getByRole('button', { name: /skip/i });
    await user.click(skipButton);

    await waitFor(() => {
      expect(mockReminderService.skipReminder).toHaveBeenCalledWith(mockReminder.id);
    });
  });

  it('should complete a reminder', async () => {
    const mockContact = createMockContact({ name: 'John Doe' });
    const mockReminder = createMockReminder({ contactId: mockContact.id });
    const reminderWithContact = { ...mockReminder, contact: mockContact };
    
    mockReminderService.getActiveReminders.mockResolvedValue([reminderWithContact]);
    mockContactService.getAllContacts.mockResolvedValue([mockContact]);
    mockReminderService.completeReminder.mockResolvedValue({
      completed: mockReminder,
      next: null,
    });

    render(<Reminders />);

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    // Click complete button
    const completeButton = screen.getByRole('button', { name: /complete/i });
    await user.click(completeButton);

    await waitFor(() => {
      expect(mockReminderService.completeReminder).toHaveBeenCalledWith(mockReminder.id);
    });
  });

  it('should reschedule a reminder', async () => {
    const mockContact = createMockContact({ name: 'John Doe' });
    const mockReminder = createMockReminder({ contactId: mockContact.id });
    const reminderWithContact = { ...mockReminder, contact: mockContact };
    
    mockReminderService.getActiveReminders.mockResolvedValue([reminderWithContact]);
    mockContactService.getAllContacts.mockResolvedValue([mockContact]);
    mockReminderService.rescheduleReminder.mockResolvedValue(mockReminder);

    render(<Reminders />);

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    // Click reschedule button
    const rescheduleButton = screen.getByRole('button', { name: /reschedule/i });
    await user.click(rescheduleButton);

    // Select new date
    const dateInput = screen.getByLabelText(/new date/i);
    await user.type(dateInput, '2024-03-01');

    // Confirm reschedule
    const confirmButton = screen.getByRole('button', { name: /confirm/i });
    await user.click(confirmButton);

    await waitFor(() => {
      expect(mockReminderService.rescheduleReminder).toHaveBeenCalledWith(
        mockReminder.id,
        new Date('2024-03-01')
      );
    });
  });

  it('should handle errors gracefully', async () => {
    mockReminderService.getActiveReminders.mockRejectedValue(new Error('Network error'));
    mockContactService.getAllContacts.mockResolvedValue([]);

    render(<Reminders />);

    await waitFor(() => {
      expect(screen.getByText(/error loading reminders/i)).toBeInTheDocument();
    });
  });

  it('should validate reminder form inputs', async () => {
    mockReminderService.getActiveReminders.mockResolvedValue([]);
    mockContactService.getAllContacts.mockResolvedValue([]);

    render(<Reminders />);

    // Click new reminder button
    const newReminderButton = screen.getByRole('button', { name: /new reminder/i });
    await user.click(newReminderButton);

    // Try to submit without selecting contact
    const submitButton = screen.getByRole('button', { name: /create reminder/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/contact is required/i)).toBeInTheDocument();
    });

    expect(mockReminderService.createReminder).not.toHaveBeenCalled();
  });
});