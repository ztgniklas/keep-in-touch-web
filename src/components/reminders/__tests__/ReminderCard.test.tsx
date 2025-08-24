import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ReminderCard } from '../ReminderCard';
import { ReminderStatus, ReminderFrequency } from '../../../types/models';

const mockReminder = {
  id: 'reminder-1',
  contactId: 'contact-1',
  scheduledDate: new Date('2025-01-15T09:00:00'), // Future date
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
};

const mockHandlers = {
  onSkip: vi.fn(),
  onComplete: vi.fn(),
  onReschedule: vi.fn(),
  onEdit: vi.fn(),
};

describe('ReminderCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders reminder information correctly', () => {
    render(<ReminderCard reminder={mockReminder} {...mockHandlers} />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('john@example.com')).toBeInTheDocument();
    expect(screen.getByText('+1234567890')).toBeInTheDocument();
    expect(screen.getByText('Weekly')).toBeInTheDocument();
  });

  it('shows pending status badge', () => {
    render(<ReminderCard reminder={mockReminder} {...mockHandlers} />);

    expect(screen.getByText('Pending')).toBeInTheDocument();
  });

  it('shows action buttons for pending reminders', () => {
    render(<ReminderCard reminder={mockReminder} {...mockHandlers} />);

    expect(screen.getByText('Mark Complete')).toBeInTheDocument();
    expect(screen.getByText('Skip')).toBeInTheDocument();
    expect(screen.getByText('Reschedule')).toBeInTheDocument();
    expect(screen.getByText('Edit')).toBeInTheDocument();
  });

  it('calls onComplete when complete button is clicked', () => {
    render(<ReminderCard reminder={mockReminder} {...mockHandlers} />);

    fireEvent.click(screen.getByText('Mark Complete'));
    expect(mockHandlers.onComplete).toHaveBeenCalledWith('reminder-1');
  });

  it('calls onSkip when skip button is clicked', () => {
    render(<ReminderCard reminder={mockReminder} {...mockHandlers} />);

    fireEvent.click(screen.getByText('Skip'));
    expect(mockHandlers.onSkip).toHaveBeenCalledWith('reminder-1');
  });

  it('calls onReschedule when reschedule button is clicked', () => {
    render(<ReminderCard reminder={mockReminder} {...mockHandlers} />);

    fireEvent.click(screen.getByText('Reschedule'));
    expect(mockHandlers.onReschedule).toHaveBeenCalledWith('reminder-1');
  });

  it('calls onEdit when edit button is clicked', () => {
    render(<ReminderCard reminder={mockReminder} {...mockHandlers} />);

    fireEvent.click(screen.getByText('Edit'));
    expect(mockHandlers.onEdit).toHaveBeenCalledWith('reminder-1');
  });

  it('shows overdue badge for past due reminders', () => {
    const overdueReminder = {
      ...mockReminder,
      scheduledDate: new Date('2023-01-01T09:00:00'), // Past date
    };

    render(<ReminderCard reminder={overdueReminder} {...mockHandlers} />);

    expect(screen.getByText('Overdue')).toBeInTheDocument();
  });

  it('shows completed status and hides action buttons for completed reminders', () => {
    const completedReminder = {
      ...mockReminder,
      status: ReminderStatus.COMPLETED,
      completedAt: new Date('2024-01-10T10:00:00'),
    };

    render(<ReminderCard reminder={completedReminder} {...mockHandlers} />);

    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.queryByText('Mark Complete')).not.toBeInTheDocument();
    expect(screen.queryByText('Skip')).not.toBeInTheDocument();
  });

  it('displays custom frequency correctly', () => {
    const customReminder = {
      ...mockReminder,
      frequency: JSON.stringify(ReminderFrequency.CUSTOM),
      customFrequencyDays: 21,
    };

    render(<ReminderCard reminder={customReminder} {...mockHandlers} />);

    expect(screen.getByText('Every 21 days')).toBeInTheDocument();
  });

  it('shows last contact date when available', () => {
    render(<ReminderCard reminder={mockReminder} {...mockHandlers} />);

    expect(screen.getByText(/Last contacted:/)).toBeInTheDocument();
    expect(screen.getByText(/Jan 1, 2024/)).toBeInTheDocument();
  });
});