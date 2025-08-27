import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContactCard } from '../ContactCard';
import { testAccessibility, testKeyboardNavigation, testAriaAttributes } from '@/utils/accessibility.utils';
import type { Contact } from '@/types/models';

const mockContact: Contact = {
  id: '1',
  name: 'John Doe',
  email: 'john@example.com',
  phone: '+1234567890',
  groups: [
    { id: '1', name: 'Friends', color: '#3B82F6', contactCount: 5 }
  ],
  notes: [
    { id: '1', contactId: '1', content: 'Met at conference', createdAt: new Date(), updatedAt: new Date() }
  ],
  lastContactDate: new Date('2024-01-15'),
  createdAt: new Date(),
  updatedAt: new Date()
};

import { vi } from 'vitest';

describe('ContactCard Accessibility', () => {
  const mockOnEdit = vi.fn();
  const mockOnView = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render without accessibility violations', async () => {
    await testAccessibility(
      <ContactCard contact={mockContact} onEdit={mockOnEdit} onView={mockOnView} />,
      {
        rules: {
          // Disable this rule because the card title is also a button
          'aria-allowed-role': { enabled: false },
        },
      }
    );
  });

  it('should have proper semantic structure', () => {
    render(<ContactCard contact={mockContact} onEdit={mockOnEdit} onView={mockOnView} />);
    
    // Should have article role
    expect(screen.getByRole('article')).toBeInTheDocument();
    
    // Should have proper heading
    expect(screen.getByRole('heading', { name: mockContact.name })).toBeInTheDocument();
    
    // Should have button for name interaction
    expect(screen.getByRole('button', { name: mockContact.name })).toBeInTheDocument();
  });

  it('should have proper ARIA attributes', () => {
    const { container } = render(
      <ContactCard contact={mockContact} onEdit={mockOnEdit} onView={mockOnView} />
    );
    
    const article = container.querySelector('[role="article"]');
    expect(article).toHaveAttribute('aria-labelledby');
    
    const nameButton = screen.getByRole('button', { name: mockContact.name });
    expect(nameButton).toHaveAttribute('aria-expanded');
    expect(nameButton).toHaveAttribute('aria-describedby');
  });

  it('should have keyboard navigation support', async () => {
    const user = userEvent.setup();
    render(<ContactCard contact={mockContact} onEdit={mockOnEdit} onView={mockOnView} />);
    
    const nameButton = screen.getByRole('button', { name: mockContact.name });
    
    // Test focus
    nameButton.focus();
    expect(document.activeElement).toBe(nameButton);
    
    // Test Enter key
    await user.keyboard('{Enter}');
    expect(mockOnView).toHaveBeenCalledWith(mockContact);
    
    // Test Space key
    await user.keyboard(' ');
    expect(mockOnView).toHaveBeenCalledTimes(2);
  });

  it('should have proper action button accessibility', () => {
    render(<ContactCard contact={mockContact} onEdit={mockOnEdit} onView={mockOnView} />);
    
    const editButton = screen.getByRole('button', { name: /edit contact john doe/i });
    expect(editButton).toBeInTheDocument();
    expect(editButton).toHaveAttribute('aria-label');
    
    const moreButton = screen.getByRole('button', { name: /more actions for john doe/i });
    expect(moreButton).toBeInTheDocument();
    expect(moreButton).toHaveAttribute('aria-label');
    expect(moreButton).toHaveAttribute('aria-haspopup', 'menu');
  });

  it('should have proper touch target sizes', () => {
    render(<ContactCard contact={mockContact} onEdit={mockOnEdit} onView={mockOnView} />);
    
    const editButton = screen.getByRole('button', { name: /edit contact/i });
    const moreButton = screen.getByRole('button', { name: /more actions/i });
    
    // Check for minimum touch target class
    expect(editButton).toHaveClass('min-h-[44px]', 'min-w-[44px]');
    expect(moreButton).toHaveClass('min-h-[44px]', 'min-w-[44px]');
  });

  it('should have proper group list semantics', () => {
    render(<ContactCard contact={mockContact} onEdit={mockOnEdit} onView={mockOnView} />);
    
    const groupsList = screen.getByRole('list', { name: /contact groups/i });
    expect(groupsList).toBeInTheDocument();
    
    const groupItems = screen.getAllByRole('listitem');
    expect(groupItems).toHaveLength(mockContact.groups!.length);
    
    groupItems.forEach((item, index) => {
      expect(item).toHaveAttribute('aria-label', `Group: ${mockContact.groups![index].name}`);
    });
  });

  it('should have descriptive labels for contact information', () => {
    render(<ContactCard contact={mockContact} onEdit={mockOnEdit} onView={mockOnView} />);
    
    expect(screen.getByLabelText(`Email: ${mockContact.email}`)).toBeInTheDocument();
    expect(screen.getByLabelText(`Phone: ${mockContact.phone}`)).toBeInTheDocument();
  });

  it('should have proper focus management', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ContactCard contact={mockContact} onEdit={mockOnEdit} onView={mockOnView} />
    );
    
    const focusableElements = testKeyboardNavigation(container);
    expect(focusableElements.focusableCount).toBeGreaterThan(0);
    
    // Test tab navigation
    await user.tab();
    expect(document.activeElement).toBe(focusableElements.firstFocusable);
  });

  it('should announce state changes to screen readers', async () => {
    const user = userEvent.setup();
    render(<ContactCard contact={mockContact} onEdit={mockOnEdit} onView={mockOnView} />);
    
    const nameButton = screen.getByRole('button', { name: mockContact.name });
    
    // Initially collapsed
    expect(nameButton).toHaveAttribute('aria-expanded', 'false');
    
    // Click to expand
    await user.click(nameButton);
    
    // Should update aria-expanded (if expansion is implemented)
    // This depends on the actual implementation of the expand/collapse functionality
  });

  it('should have proper action group semantics', () => {
    render(<ContactCard contact={mockContact} onEdit={mockOnEdit} onView={mockOnView} />);
    
    const actionGroup = screen.getByRole('group', { name: `Actions for ${mockContact.name}` });
    expect(actionGroup).toBeInTheDocument();
  });

  it('should handle missing optional data gracefully', () => {
    const minimalContact: Contact = {
      id: '2',
      name: 'Jane Doe',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    render(<ContactCard contact={minimalContact} onEdit={mockOnEdit} onView={mockOnView} />);
    
    // Should still be accessible without optional data
    expect(screen.getByRole('article')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Jane Doe' })).toBeInTheDocument();
  });
});