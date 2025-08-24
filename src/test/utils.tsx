import React, { ReactElement } from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { Contact, ContactGroup, Reminder, Note } from '@/types/models';

// Custom render function with providers
const AllTheProviders = ({ children }: { children: React.ReactNode }) => {
  return (
    <BrowserRouter>
      {children}
    </BrowserRouter>
  );
};

const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) => render(ui, { wrapper: AllTheProviders, ...options });

export * from '@testing-library/react';
export { customRender as render };

// Test data factories
export const createMockContact = (overrides: Partial<Contact> = {}): Contact => ({
  id: 'contact-1',
  name: 'John Doe',
  email: 'john@example.com',
  phone: '+1234567890',
  groups: [],
  notes: [],
  reminderFrequency: 'weekly',
  lastContactDate: new Date('2024-01-01'),
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  ...overrides,
});

export const createMockContactGroup = (overrides: Partial<ContactGroup> = {}): ContactGroup => ({
  id: 'group-1',
  name: 'Friends',
  color: '#3b82f6',
  defaultReminderFrequency: 'weekly',
  contactCount: 5,
  ...overrides,
});

export const createMockReminder = (overrides: Partial<Reminder> = {}): Reminder => ({
  id: 'reminder-1',
  contactId: 'contact-1',
  scheduledDate: new Date('2024-02-01'),
  frequency: 'weekly',
  status: 'active',
  createdAt: new Date('2024-01-01'),
  completedAt: undefined,
  ...overrides,
});

export const createMockNote = (overrides: Partial<Note> = {}): Note => ({
  id: 'note-1',
  contactId: 'contact-1',
  content: 'Had a great conversation about their new job',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  ...overrides,
});

// Mock service implementations
export const createMockContactService = () => ({
  createContact: vi.fn(),
  updateContact: vi.fn(),
  deleteContact: vi.fn(),
  getContact: vi.fn(),
  getAllContacts: vi.fn(),
  searchContacts: vi.fn(),
  getContactsByGroup: vi.fn(),
});

export const createMockReminderService = () => ({
  createReminder: vi.fn(),
  updateReminder: vi.fn(),
  deleteReminder: vi.fn(),
  getReminder: vi.fn(),
  getActiveReminders: vi.fn(),
  scheduleReminder: vi.fn(),
  skipReminder: vi.fn(),
  completeReminder: vi.fn(),
  rescheduleReminder: vi.fn(),
});

export const createMockNoteService = () => ({
  createNote: vi.fn(),
  updateNote: vi.fn(),
  deleteNote: vi.fn(),
  getNote: vi.fn(),
  getNotesByContact: vi.fn(),
  searchNotes: vi.fn(),
});

// Accessibility testing helpers
export const axeMatchers = {
  toHaveNoViolations: expect.extend({
    async toHaveNoViolations(received: any) {
      const { toHaveNoViolations } = await import('jest-axe');
      return toHaveNoViolations.call(this, received);
    },
  }).toHaveNoViolations,
};

// Performance testing helpers
export const measureRenderTime = async (renderFn: () => void): Promise<number> => {
  const start = performance.now();
  renderFn();
  const end = performance.now();
  return end - start;
};

// User interaction helpers
export const createUserEvent = async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  return userEvent.setup();
};

// Mock IndexedDB operations
export const mockIndexedDB = {
  open: vi.fn(),
  transaction: vi.fn(),
  objectStore: vi.fn(),
  add: vi.fn(),
  put: vi.fn(),
  get: vi.fn(),
  getAll: vi.fn(),
  delete: vi.fn(),
  clear: vi.fn(),
};

// Wait for async operations
export const waitForAsyncOperations = () => new Promise(resolve => setTimeout(resolve, 0));

// Mock error scenarios
export const createNetworkError = () => new Error('Network request failed');
export const createValidationError = (field: string) => new Error(`Validation failed for ${field}`);

// Test environment helpers
export const isTestEnvironment = () => process.env.NODE_ENV === 'test';

// Mock date helpers
export const mockDate = (date: string | Date) => {
  const mockDate = new Date(date);
  vi.setSystemTime(mockDate);
  return mockDate;
};

export const restoreDate = () => {
  vi.useRealTimers();
};