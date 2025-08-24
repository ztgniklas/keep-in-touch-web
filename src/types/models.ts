import { z } from 'zod';

// Enums
export enum ReminderFrequency {
  DAILY = 'daily',
  WEEKLY = 'weekly',
  BIWEEKLY = 'biweekly',
  MONTHLY = 'monthly',
  QUARTERLY = 'quarterly',
  YEARLY = 'yearly',
  CUSTOM = 'custom',
}

export enum ReminderStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  SKIPPED = 'skipped',
  OVERDUE = 'overdue',
}

// Core Data Models
export interface Contact {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  groups: ContactGroup[];
  notes: Note[];
  reminderFrequency?: ReminderFrequency;
  lastContactDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ContactGroup {
  id: string;
  name: string;
  color: string;
  defaultReminderFrequency?: ReminderFrequency;
  contactCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Reminder {
  id: string;
  contactId: string;
  scheduledDate: Date;
  frequency: ReminderFrequency;
  status: ReminderStatus;
  customFrequencyDays?: number; // For custom frequency
  createdAt: Date;
  completedAt?: Date;
  skippedAt?: Date;
}

export interface Note {
  id: string;
  contactId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

// Zod Validation Schemas
export const ContactSchema = z.object({
  id: z.string().uuid(),
  name: z
    .string()
    .min(1, 'Name is required')
    .max(100, 'Name must be less than 100 characters'),
  email: z.string().email('Invalid email format').optional(),
  phone: z
    .string()
    .regex(/^[+]?[1-9][\d]{0,15}$/, 'Invalid phone number format')
    .optional(),
  groups: z.array(
    z.object({
      id: z.string().uuid(),
      name: z.string(),
      color: z.string(),
      defaultReminderFrequency: z.nativeEnum(ReminderFrequency).optional(),
      contactCount: z.number(),
      createdAt: z.date(),
      updatedAt: z.date(),
    })
  ),
  notes: z.array(
    z.object({
      id: z.string().uuid(),
      contactId: z.string().uuid(),
      content: z.string(),
      createdAt: z.date(),
      updatedAt: z.date(),
    })
  ),
  reminderFrequency: z.nativeEnum(ReminderFrequency).optional(),
  lastContactDate: z.date().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const ContactGroupSchema = z.object({
  id: z.string().uuid(),
  name: z
    .string()
    .min(1, 'Group name is required')
    .max(50, 'Group name must be less than 50 characters'),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Color must be a valid hex color'),
  defaultReminderFrequency: z.nativeEnum(ReminderFrequency).optional(),
  contactCount: z.number().min(0),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const ReminderSchema = z
  .object({
    id: z.string().uuid(),
    contactId: z.string().uuid(),
    scheduledDate: z.date(),
    frequency: z.nativeEnum(ReminderFrequency),
    status: z.nativeEnum(ReminderStatus),
    customFrequencyDays: z.number().min(1).max(365).optional(),
    createdAt: z.date(),
    completedAt: z.date().optional(),
    skippedAt: z.date().optional(),
  })
  .refine(
    (data) => {
      // If frequency is custom, customFrequencyDays must be provided
      if (data.frequency === ReminderFrequency.CUSTOM) {
        return data.customFrequencyDays !== undefined;
      }
      return true;
    },
    {
      message:
        'Custom frequency days must be provided when frequency is custom',
      path: ['customFrequencyDays'],
    }
  );

export const NoteSchema = z.object({
  id: z.string().uuid(),
  contactId: z.string().uuid(),
  content: z
    .string()
    .min(1, 'Note content is required')
    .max(1000, 'Note must be less than 1000 characters'),
  createdAt: z.date(),
  updatedAt: z.date(),
});
