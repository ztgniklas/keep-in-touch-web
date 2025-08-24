import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import App from '@/App';
import { contactService } from '@/services/contact.service';
import { reminderService } from '@/services/reminder.service';
import { notificationService } from '@/services/notification.service';

// Mock services
vi.mock('@/services/contact.service');
vi.mock('@/services/reminder.service');
vi.mock('@/services/notification.service');
vi.mock('@/services/service-worker.service');
vi.mock('@/services/background-sync.service');
vi.mock('@/services/performance.service');

// Mock Notification API
Object.defineProperty(window, 'Notification', {
  value: {
    permission: 'default',
    requestPermission: vi.fn().mockResolvedValue('granted'),
  },
  writable: true,
});

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

describe('Complete User Workflow E2E Tests', () => {
  const user = userEvent.setup();

  beforeEach(() => {
    vi.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
    
    // Mock service methods
    vi.mocked(contactService.createContact).mockResolvedValue({
      id: '1',
      name: 'John Doe',
      email: 'john@example.com',
      groups: [],
      notes: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    
    vi.mocked(contactService.getContacts).mockResolvedValue([]);
    vi.mocked(reminderService.getActiveReminders).mockResolvedValue([]);
  });

  it('should complete the full onboarding and contact creation workflow', async () => {
    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>
    );

    // Wait for app to initialize
    await waitFor(() => {
      expect(screen.queryByText('Initializing Keep in Touch...')).not.toBeInTheDocument();
    });

    // Should show onboarding flow for new users
    expect(screen.getByText('Welcome to Keep in Touch')).toBeInTheDocument();
    expect(screen.getByText('Never lose touch with the people who matter most')).toBeInTheDocument();

    // Navigate through onboarding steps
    const nextButton = screen.getByRole('button', { name: /next/i });
    
    // Step 1: Welcome
    expect(screen.getByText('Simple contact management')).toBeInTheDocument();
    await user.click(nextButton);

    // Step 2: Contact Management
    expect(screen.getByText('Manage Your Contacts')).toBeInTheDocument();
    expect(screen.getByText('You only need a name to get started')).toBeInTheDocument();
    await user.click(nextButton);

    // Step 3: Reminders
    expect(screen.getByText('Set Up Reminders')).toBeInTheDocument();
    expect(screen.getByText('Weekly')).toBeInTheDocument();
    await user.click(nextButton);

    // Step 4: Notifications
    expect(screen.getByText('Enable Notifications')).toBeInTheDocument();
    expect(screen.getByText('Notification Permission Required')).toBeInTheDocument();
    await user.click(nextButton);

    // Step 5: Privacy
    expect(screen.getByText('Your Privacy Matters')).toBeInTheDocument();
    expect(screen.getByText('Local data storage')).toBeInTheDocument();
    
    // Complete onboarding
    const getStartedButton = screen.getByRole('button', { name: /get started/i });
    await user.click(getStartedButton);

    // Should navigate to contacts page and mark onboarding as complete
    await waitFor(() => {
      expect(localStorageMock.setItem).toHaveBeenCalledWith('onboarding-completed', 'true');
    });

    // Should request notification permission
    expect(window.Notification.requestPermission).toHaveBeenCalled();
  });

  it('should handle the complete contact management workflow', async () => {
    // Skip onboarding
    localStorageMock.getItem.mockImplementation((key) => {
      if (key === 'onboarding-completed') return 'true';
      return null;
    });

    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.queryByText('Initializing Keep in Touch...')).not.toBeInTheDocument();
    });

    // Navigate to contacts page
    const contactsLink = screen.getByRole('link', { name: /contacts/i });
    await user.click(contactsLink);

    // Should show empty state
    expect(screen.getByText('No contacts found')).toBeInTheDocument();

    // Add a new contact
    const addContactButton = screen.getByRole('button', { name: /add contact/i });
    await user.click(addContactButton);

    // Fill out contact form
    const nameInput = screen.getByLabelText(/name/i);
    const emailInput = screen.getByLabelText(/email/i);
    
    await user.type(nameInput, 'John Doe');
    await user.type(emailInput, 'john@example.com');

    // Save contact
    const saveButton = screen.getByRole('button', { name: /save/i });
    await user.click(saveButton);

    // Verify contact was created
    await waitFor(() => {
      expect(contactService.createContact).toHaveBeenCalledWith({
        name: 'John Doe',
        email: 'john@example.com',
        groups: [],
      });
    });
  });

  it('should handle error states gracefully', async () => {
    // Mock service error
    vi.mocked(contactService.createContact).mockRejectedValue(new Error('Network error'));

    localStorageMock.getItem.mockImplementation((key) => {
      if (key === 'onboarding-completed') return 'true';
      return null;
    });

    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.queryByText('Initializing Keep in Touch...')).not.toBeInTheDocument();
    });

    // Navigate to contacts and try to add contact
    const contactsLink = screen.getByRole('link', { name: /contacts/i });
    await user.click(contactsLink);

    const addContactButton = screen.getByRole('button', { name: /add contact/i });
    await user.click(addContactButton);

    const nameInput = screen.getByLabelText(/name/i);
    await user.type(nameInput, 'John Doe');

    const saveButton = screen.getByRole('button', { name: /save/i });
    await user.click(saveButton);

    // Should show error message
    await waitFor(() => {
      expect(screen.getByText(/error/i)).toBeInTheDocument();
    });
  });

  it('should handle accessibility features correctly', async () => {
    // Mock accessibility settings
    localStorageMock.getItem.mockImplementation((key) => {
      if (key === 'onboarding-completed') return 'true';
      if (key === 'accessibility-settings') {
        return JSON.stringify({
          reducedMotion: true,
          largeText: true,
          highContrast: true,
          screenReaderOptimized: true,
          keyboardNavigation: true,
        });
      }
      return null;
    });

    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.queryByText('Initializing Keep in Touch...')).not.toBeInTheDocument();
    });

    // Check that accessibility classes are applied
    const root = document.documentElement;
    expect(root.classList.contains('reduce-motion')).toBe(true);
    expect(root.classList.contains('large-text')).toBe(true);
    expect(root.classList.contains('high-contrast')).toBe(true);
    expect(root.classList.contains('screen-reader-optimized')).toBe(true);
    expect(root.classList.contains('keyboard-nav-enhanced')).toBe(true);

    // Check skip link
    const skipLink = screen.getByText('Skip to main content');
    expect(skipLink).toBeInTheDocument();
    expect(skipLink).toHaveAttribute('href', '#main-content');
  });

  it('should handle offline functionality', async () => {
    localStorageMock.getItem.mockImplementation((key) => {
      if (key === 'onboarding-completed') return 'true';
      return null;
    });

    // Mock offline state
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: false,
    });

    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.queryByText('Initializing Keep in Touch...')).not.toBeInTheDocument();
    });

    // App should still function offline
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    
    // Should show offline indicator
    // Note: This would depend on the SyncStatus component implementation
  });

  it('should handle help center navigation', async () => {
    localStorageMock.getItem.mockImplementation((key) => {
      if (key === 'onboarding-completed') return 'true';
      return null;
    });

    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.queryByText('Initializing Keep in Touch...')).not.toBeInTheDocument();
    });

    // Navigate to help center (this would typically be through a menu or link)
    // For now, we'll test direct navigation
    window.history.pushState({}, '', '/help');
    
    // Re-render to trigger route change
    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>
    );

    // Should show help center
    await waitFor(() => {
      expect(screen.getByText('Help Center')).toBeInTheDocument();
      expect(screen.getByText('Find answers to common questions')).toBeInTheDocument();
    });

    // Should have search functionality
    const searchInput = screen.getByPlaceholderText('Search help articles...');
    expect(searchInput).toBeInTheDocument();

    // Should have category filters
    expect(screen.getByText('Basics')).toBeInTheDocument();
    expect(screen.getByText('Contacts')).toBeInTheDocument();
    expect(screen.getByText('Reminders')).toBeInTheDocument();
  });

  it('should handle responsive design correctly', async () => {
    localStorageMock.getItem.mockImplementation((key) => {
      if (key === 'onboarding-completed') return 'true';
      return null;
    });

    // Mock mobile viewport
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 375,
    });

    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.queryByText('Initializing Keep in Touch...')).not.toBeInTheDocument();
    });

    // Should render mobile-friendly interface
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    
    // Mobile navigation should be present
    // This would depend on the AppShell implementation
  });
});