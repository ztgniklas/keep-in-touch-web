import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ReminderList } from '../ReminderList';
import { ReminderStatus, ReminderFrequency } from '../../../types/models';

const mockReminders = [
  {
    id: 'reminder-1',
    contactId: 'contact-1',
    scheduledDate: new Date('2024-01-15T09:00:00'),
    frequency: JSON.stringify(ReminderFrequency.WEEKLY),
    status: ReminderStatus.PENDING,
    customFrequencyDays: null,
    createdAt: new Date('2024-01-01'),
    completedAt: null,
    skippedAt: null,
    contact: {
      id: 'contact-1',
      name: 'John Doe',
      email: 'john@example.com',
      phone: '+1234567890',
      groups: [],
      notes: [],
      reminderFrequency: JSON.stringify(ReminderFrequency.WEEKLY),
      lastContactDate: new Date('2024-01-01'),
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
  },
  {
    id: 'reminder-2',
    contactId: 'contact-2',
    scheduledDate: new Date('2023-12-01T09:00:00'), // Overdue
    frequency: JSON.stringify(ReminderFrequency.MONTHLY),
    status: ReminderStatus.PENDING,
    customFrequencyDays: null,
    createdAt: new Date('2023-11-01'),
    completedAt: null,
    skippedAt: null,
    contact: {
      id: 'contact-2',
      name: 'Jane Smith',
      email: 'jane@example.com',
      phone: null,
      groups: [],
      notes: [],
      reminderFrequency: JSON.stringify(ReminderFrequency.MONTHLY),
      lastContactDate: null,
      createdAt: new Date('2023-11-01'),
      updatedAt: new Date('2023-11-01'),
    },
  },
];

const mockHandlers = {
  onSkipReminder: vi.fn(),
  onCompleteReminder: vi.fn(),
  onRescheduleReminder: vi.fn(),
  onEditReminder: vi.fn(),
  onRefresh: vi.fn(),
};

describe('ReminderList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders reminders correctly', () => {
    render(<ReminderList reminders={mockReminders} {...mockHandlers} />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
  });

  it('shows loading state', () => {
    render(<ReminderList reminders={[]} loading={true} {...mockHandlers} />);

    expect(screen.getByText('Reminders')).toBeInTheDocument();
    // Should show loading skeletons
    expect(document.querySelectorAll('.animate-pulse')).toHaveLength(3);
  });

  it('shows error state', () => {
    render(
      <ReminderList 
        reminders={[]} 
        error="Failed to load reminders" 
        {...mockHandlers} 
      />
    );

    expect(screen.getByText('Failed to load reminders')).toBeInTheDocument();
    expect(screen.getByText('Try Again')).toBeInTheDocument();
  });

  it('shows empty state when no reminders', () => {
    render(<ReminderList reminders={[]} {...mockHandlers} />);

    expect(screen.getByText('No reminders found')).toBeInTheDocument();
    expect(screen.getByText('Create your first reminder to stay connected with your contacts.')).toBeInTheDocument();
  });

  it('filters reminders by status', () => {
    render(<ReminderList reminders={mockReminders} {...mockHandlers} />);

    // Click on overdue filter
    fireEvent.click(screen.getByText('Overdue'));

    // Should only show overdue reminders
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
    expect(screen.queryByText('John Doe')).not.toBeInTheDocument();
  });

  it('shows correct filter counts', () => {
    render(<ReminderList reminders={mockReminders} {...mockHandlers} />);

    // Check filter counts
    expect(screen.getByText('2')).toBeInTheDocument(); // All count
    expect(screen.getByText('1')).toBeInTheDocument(); // Overdue count (Jane's reminder)
  });

  it('calls refresh handler when refresh button is clicked', () => {
    render(<ReminderList reminders={mockReminders} {...mockHandlers} />);

    fireEvent.click(screen.getByText('Refresh'));
    expect(mockHandlers.onRefresh).toHaveBeenCalled();
  });

  it('sorts reminders by date', () => {
    render(<ReminderList reminders={mockReminders} {...mockHandlers} />);

    // Open sort dropdown and select date descending
    fireEvent.click(screen.getByRole('combobox'));
    fireEvent.click(screen.getByText('Date (Latest)'));

    // Jane's reminder (2023-12-01) should appear before John's (2024-01-15)
    const reminderCards = screen.getAllByText(/John Doe|Jane Smith/);
    expect(reminderCards[0]).toHaveTextContent('John Doe'); // More recent date first
  });

  it('shows summary of filtered results', () => {
    render(<ReminderList reminders={mockReminders} {...mockHandlers} />);

    expect(screen.getByText('Showing 2 of 2 reminders')).toBeInTheDocument();
  });

  it('handles empty filter results', () => {
    render(<ReminderList reminders={mockReminders} {...mockHandlers} />);

    // Click on completed filter (should have no results)
    fireEvent.click(screen.getByText('Completed'));

    expect(screen.getByText('No completed reminders')).toBeInTheDocument();
    expect(screen.getByText('There are no completed reminders at the moment.')).toBeInTheDocument();
  });
});