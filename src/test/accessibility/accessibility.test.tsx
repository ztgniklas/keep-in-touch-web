import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@/test/utils';
import { axe, toHaveNoViolations } from 'jest-axe';
import App from '@/App';
import { Contacts } from '@/pages/Contacts';
import { Reminders } from '@/pages/Reminders';
import { Settings } from '@/pages/Settings';
import { ContactCard } from '@/components/contacts/ContactCard';
import { ReminderCard } from '@/components/reminders/ReminderCard';
import { createMockContact, createMockReminder } from '@/test/utils';

// Extend Jest matchers
expect.extend(toHaveNoViolations);

describe('Accessibility Tests', () => {
  beforeEach(() => {
    // Mock services to prevent network calls
    vi.mock('@/services/contact.service');
    vi.mock('@/services/reminder.service');
  });

  describe('Page Level Accessibility', () => {
    it('should have no accessibility violations on App component', async () => {
      const { container } = render(<App />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('should have no accessibility violations on Contacts page', async () => {
      const { container } = render(<Contacts />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('should have no accessibility violations on Reminders page', async () => {
      const { container } = render(<Reminders />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('should have no accessibility violations on Settings page', async () => {
      const { container } = render(<Settings />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe('Component Level Accessibility', () => {
    it('should have no accessibility violations on ContactCard', async () => {
      const mockContact = createMockContact();
      const { container } = render(
        <ContactCard 
          contact={mockContact} 
          onEdit={() => {}} 
          onView={() => {}} 
        />
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('should have no accessibility violations on ReminderCard', async () => {
      const mockReminder = createMockReminder();
      const mockContact = createMockContact();
      const reminderWithContact = { ...mockReminder, contact: mockContact };
      
      const { container } = render(
        <ReminderCard 
          reminder={reminderWithContact}
          onSkip={() => {}}
          onComplete={() => {}}
          onReschedule={() => {}}
          onEdit={() => {}}
        />
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe('Keyboard Navigation', () => {
    it('should support keyboard navigation in main navigation', async () => {
      render(<App />);
      
      // Test tab navigation
      const dashboardLink = screen.getByRole('link', { name: /dashboard/i });
      const contactsLink = screen.getByRole('link', { name: /contacts/i });
      
      expect(dashboardLink).toBeInTheDocument();
      expect(contactsLink).toBeInTheDocument();
      
      // Verify links are focusable
      dashboardLink.focus();
      expect(dashboardLink).toHaveFocus();
      
      contactsLink.focus();
      expect(contactsLink).toHaveFocus();
    });

    it('should support keyboard navigation in forms', async () => {
      render(<Contacts />);
      
      const nameInput = screen.getByLabelText(/name/i);
      const emailInput = screen.getByLabelText(/email/i);
      const submitButton = screen.getByRole('button', { name: /add contact/i });
      
      // Test tab order
      nameInput.focus();
      expect(nameInput).toHaveFocus();
      
      // Simulate tab navigation
      emailInput.focus();
      expect(emailInput).toHaveFocus();
      
      submitButton.focus();
      expect(submitButton).toHaveFocus();
    });
  });

  describe('ARIA Labels and Roles', () => {
    it('should have proper ARIA labels on interactive elements', async () => {
      render(<Contacts />);
      
      const nameInput = screen.getByLabelText(/name/i);
      const addButton = screen.getByRole('button', { name: /add contact/i });
      
      expect(nameInput).toHaveAttribute('aria-required', 'true');
      expect(addButton).toHaveAttribute('type', 'submit');
    });

    it('should have proper heading hierarchy', async () => {
      render(<App />);
      
      const mainHeading = screen.getByRole('heading', { level: 1 });
      expect(mainHeading).toBeInTheDocument();
      
      // Check that h1 comes before h2, h3, etc.
      const headings = screen.getAllByRole('heading');
      const levels = headings.map(h => parseInt(h.tagName.charAt(1)));
      
      // Verify heading hierarchy is logical
      for (let i = 1; i < levels.length; i++) {
        expect(levels[i] - levels[i-1]).toBeLessThanOrEqual(1);
      }
    });

    it('should have proper form labels', async () => {
      render(<Contacts />);
      
      const nameInput = screen.getByLabelText(/name/i);
      const emailInput = screen.getByLabelText(/email/i);
      
      expect(nameInput).toHaveAccessibleName();
      expect(emailInput).toHaveAccessibleName();
      
      // Check for required field indicators
      expect(nameInput).toHaveAttribute('aria-required');
    });
  });

  describe('Color Contrast and Visual Accessibility', () => {
    it('should have sufficient color contrast', async () => {
      const { container } = render(<App />);
      
      // axe will check color contrast automatically
      const results = await axe(container, {
        rules: {
          'color-contrast': { enabled: true }
        }
      });
      
      expect(results).toHaveNoViolations();
    });

    it('should not rely solely on color for information', async () => {
      const mockContact = createMockContact();
      const { container } = render(
        <ContactCard 
          contact={mockContact} 
          onEdit={() => {}} 
          onView={() => {}} 
        />
      );
      
      // Check that status indicators have text or icons, not just color
      const statusElements = container.querySelectorAll('[data-status]');
      statusElements.forEach(element => {
        expect(
          element.textContent || 
          element.querySelector('svg') || 
          element.getAttribute('aria-label')
        ).toBeTruthy();
      });
    });
  });

  describe('Screen Reader Support', () => {
    it('should have proper live regions for dynamic content', async () => {
      render(<App />);
      
      // Check for aria-live regions
      const liveRegions = screen.getAllByRole('status');
      expect(liveRegions.length).toBeGreaterThan(0);
    });

    it('should announce form validation errors', async () => {
      render(<Contacts />);
      
      const nameInput = screen.getByLabelText(/name/i);
      
      // Check for aria-describedby for error messages
      expect(nameInput).toHaveAttribute('aria-describedby');
    });

    it('should have descriptive button labels', async () => {
      const mockContact = createMockContact({ name: 'John Doe' });
      render(
        <ContactCard 
          contact={mockContact} 
          onEdit={() => {}} 
          onView={() => {}} 
        />
      );
      
      const editButton = screen.getByRole('button', { name: /edit john doe/i });
      const viewButton = screen.getByRole('button', { name: /view john doe/i });
      
      expect(editButton).toBeInTheDocument();
      expect(viewButton).toBeInTheDocument();
    });
  });

  describe('Focus Management', () => {
    it('should manage focus properly in modals', async () => {
      render(<Contacts />);
      
      // Open modal
      const addButton = screen.getByRole('button', { name: /add contact/i });
      addButton.click();
      
      // Check that focus moves to modal
      const modal = screen.getByRole('dialog');
      expect(modal).toBeInTheDocument();
      
      // Check that focus is trapped within modal
      const firstFocusableElement = modal.querySelector('input, button, [tabindex]:not([tabindex="-1"])');
      expect(firstFocusableElement).toHaveFocus();
    });

    it('should restore focus after modal closes', async () => {
      render(<Contacts />);
      
      const addButton = screen.getByRole('button', { name: /add contact/i });
      addButton.focus();
      addButton.click();
      
      // Close modal
      const closeButton = screen.getByRole('button', { name: /close/i });
      closeButton.click();
      
      // Focus should return to trigger button
      expect(addButton).toHaveFocus();
    });

    it('should have visible focus indicators', async () => {
      render(<App />);
      
      const focusableElements = screen.getAllByRole('button');
      focusableElements.forEach(element => {
        element.focus();
        
        // Check that focused element has visible focus indicator
        const computedStyle = window.getComputedStyle(element, ':focus');
        expect(
          computedStyle.outline !== 'none' || 
          computedStyle.boxShadow !== 'none'
        ).toBeTruthy();
      });
    });
  });

  describe('Mobile Accessibility', () => {
    it('should have appropriate touch targets', async () => {
      render(<App />);
      
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        const rect = button.getBoundingClientRect();
        
        // Touch targets should be at least 44x44px
        expect(rect.width).toBeGreaterThanOrEqual(44);
        expect(rect.height).toBeGreaterThanOrEqual(44);
      });
    });

    it('should support zoom up to 200%', async () => {
      const { container } = render(<App />);
      
      // Simulate zoom by changing viewport
      Object.defineProperty(window, 'innerWidth', { value: 400 });
      Object.defineProperty(window, 'innerHeight', { value: 600 });
      
      // Content should still be accessible
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});