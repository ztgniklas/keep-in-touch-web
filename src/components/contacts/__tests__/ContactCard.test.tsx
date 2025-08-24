import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { ContactCard } from '../ContactCard';
import type { Contact } from '@/types/models';

const mockContact: Contact = {
  id: '1',
  name: 'John Doe',
  email: 'john@example.com',
  phone: '+1234567890',
  groups: [
    {
      id: 'group1',
      name: 'Friends',
      color: '#3b82f6',
      contactCount: 5,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01')
    }
  ],
  notes: [
    {
      id: 'note1',
      contactId: '1',
      content: 'Met at the conference last week',
      createdAt: new Date('2024-01-15'),
      updatedAt: new Date('2024-01-15')
    }
  ],
  lastContactDate: new Date('2024-01-10'),
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01')
};

describe('ContactCard', () => {
  it('renders contact information correctly', () => {
    render(<ContactCard contact={mockContact} />);
    
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('john@example.com')).toBeInTheDocument();
    expect(screen.getByText('+1234567890')).toBeInTheDocument();
    expect(screen.getByText('Friends')).toBeInTheDocument();
  });

  it('displays last contact date correctly', () => {
    render(<ContactCard contact={mockContact} />);
    
    expect(screen.getByText(/Last contact:/)).toBeInTheDocument();
  });

  it('shows notes count when notes exist', () => {
    render(<ContactCard contact={mockContact} />);
    
    expect(screen.getByText('1 note')).toBeInTheDocument();
  });

  it('calls onEdit when edit button is clicked', () => {
    const onEdit = vi.fn();
    render(<ContactCard contact={mockContact} onEdit={onEdit} />);
    
    const editButton = screen.getByRole('button', { name: /edit john doe/i });
    fireEvent.click(editButton);
    
    expect(onEdit).toHaveBeenCalledWith(mockContact);
  });

  it('calls onView when contact name is clicked', () => {
    const onView = vi.fn();
    render(<ContactCard contact={mockContact} onView={onView} />);
    
    const nameElement = screen.getByText('John Doe');
    fireEvent.click(nameElement);
    
    expect(onView).toHaveBeenCalledWith(mockContact);
  });

  it('expands to show notes when clicked and no onView handler', () => {
    render(<ContactCard contact={mockContact} />);
    
    const nameElement = screen.getByText('John Doe');
    fireEvent.click(nameElement);
    
    expect(screen.getByText('Recent Notes')).toBeInTheDocument();
    expect(screen.getByText('Met at the conference last week')).toBeInTheDocument();
  });

  it('renders contact without optional fields', () => {
    const minimalContact: Contact = {
      id: '2',
      name: 'Jane Smith',
      groups: [],
      notes: [],
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01')
    };

    render(<ContactCard contact={minimalContact} />);
    
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
    expect(screen.getByText('Last contact: Never')).toBeInTheDocument();
    expect(screen.queryByText(/note/)).not.toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(
      <ContactCard contact={mockContact} className="custom-class" />
    );
    
    expect(container.firstChild).toHaveClass('custom-class');
  });

  it('shows group badges with correct colors', () => {
    render(<ContactCard contact={mockContact} />);
    
    const groupBadge = screen.getByText('Friends');
    expect(groupBadge).toHaveStyle({ color: '#3b82f6' });
  });
});