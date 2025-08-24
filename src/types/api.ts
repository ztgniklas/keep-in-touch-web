import { z } from 'zod';
import { ReminderFrequency, ReminderStatus } from './models';

// API Request Types
export interface CreateContactRequest {
  name: string;
  email?: string;
  phone?: string;
  groupIds?: string[];
  reminderFrequency?: ReminderFrequency;
}

export interface UpdateContactRequest {
  name?: string;
  email?: string;
  phone?: string;
  groupIds?: string[];
  reminderFrequency?: ReminderFrequency;
  lastContactDate?: Date;
}

export interface CreateContactGroupRequest {
  name: string;
  color: string;
  defaultReminderFrequency?: ReminderFrequency;
}

export interface UpdateContactGroupRequest {
  name?: string;
  color?: string;
  defaultReminderFrequency?: ReminderFrequency;
}

export interface CreateReminderRequest {
  contactId: string;
  scheduledDate: Date;
  frequency: ReminderFrequency;
  customFrequencyDays?: number;
}

export interface UpdateReminderRequest {
  scheduledDate?: Date;
  frequency?: ReminderFrequency;
  status?: ReminderStatus;
  customFrequencyDays?: number;
}

export interface CreateNoteRequest {
  contactId: string;
  content: string;
}

export interface UpdateNoteRequest {
  content: string;
}

// Search and Query Types
export interface SearchQuery {
  query?: string;
  groupIds?: string[];
  limit?: number;
  offset?: number;
  sortBy?: 'name' | 'lastContactDate' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

export interface ReminderQuery {
  status?: ReminderStatus[];
  contactIds?: string[];
  dateFrom?: Date;
  dateTo?: Date;
  limit?: number;
  offset?: number;
}

// API Response Types
export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
  success: boolean;
  message?: string;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  timestamp: Date;
}

// Zod Validation Schemas for API Requests
export const CreateContactRequestSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .max(100, 'Name must be less than 100 characters'),
  email: z.string().email('Invalid email format').optional(),
  phone: z
    .string()
    .regex(/^[+]?[1-9][\d]{0,15}$/, 'Invalid phone number format')
    .optional(),
  groupIds: z.array(z.string().uuid()).optional(),
  reminderFrequency: z.nativeEnum(ReminderFrequency).optional(),
});

export const UpdateContactRequestSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .max(100, 'Name must be less than 100 characters')
    .optional(),
  email: z.string().email('Invalid email format').optional(),
  phone: z
    .string()
    .regex(/^[+]?[1-9][\d]{0,15}$/, 'Invalid phone number format')
    .optional(),
  groupIds: z.array(z.string().uuid()).optional(),
  reminderFrequency: z.nativeEnum(ReminderFrequency).optional(),
  lastContactDate: z.date().optional(),
});

export const CreateContactGroupRequestSchema = z.object({
  name: z
    .string()
    .min(1, 'Group name is required')
    .max(50, 'Group name must be less than 50 characters'),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Color must be a valid hex color'),
  defaultReminderFrequency: z.nativeEnum(ReminderFrequency).optional(),
});

export const UpdateContactGroupRequestSchema = z.object({
  name: z
    .string()
    .min(1, 'Group name is required')
    .max(50, 'Group name must be less than 50 characters')
    .optional(),
  color: z
    .string()
    .regex(/^#[0-9A-F]{6}$/i, 'Color must be a valid hex color')
    .optional(),
  defaultReminderFrequency: z.nativeEnum(ReminderFrequency).optional(),
});

export const CreateReminderRequestSchema = z
  .object({
    contactId: z.string().uuid(),
    scheduledDate: z.date(),
    frequency: z.nativeEnum(ReminderFrequency),
    customFrequencyDays: z.number().min(1).max(365).optional(),
  })
  .refine(
    (data) => {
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

export const UpdateReminderRequestSchema = z.object({
  scheduledDate: z.date().optional(),
  frequency: z.nativeEnum(ReminderFrequency).optional(),
  status: z.nativeEnum(ReminderStatus).optional(),
  customFrequencyDays: z.number().min(1).max(365).optional(),
});

export const CreateNoteRequestSchema = z.object({
  contactId: z.string().uuid(),
  content: z
    .string()
    .min(1, 'Note content is required')
    .max(1000, 'Note must be less than 1000 characters'),
});

export const UpdateNoteRequestSchema = z.object({
  content: z
    .string()
    .min(1, 'Note content is required')
    .max(1000, 'Note must be less than 1000 characters'),
});

export const SearchQuerySchema = z.object({
  query: z.string().optional(),
  groupIds: z.array(z.string().uuid()).optional(),
  limit: z.number().min(1).max(100).default(20),
  offset: z.number().min(0).default(0),
  sortBy: z.enum(['name', 'lastContactDate', 'createdAt']).default('name'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
});

export const ReminderQuerySchema = z.object({
  status: z.array(z.nativeEnum(ReminderStatus)).optional(),
  contactIds: z.array(z.string().uuid()).optional(),
  dateFrom: z.date().optional(),
  dateTo: z.date().optional(),
  limit: z.number().min(1).max(100).default(20),
  offset: z.number().min(0).default(0),
});
