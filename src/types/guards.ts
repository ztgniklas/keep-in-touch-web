import { z } from 'zod';
import { ReminderFrequency, ReminderStatus } from './models';
import type { Contact, ContactGroup, Reminder, Note } from './models';
import type { ApiResponse, PaginatedResponse, ApiError } from './api';

// Type Guards
export function isContact(obj: unknown): obj is Contact {
  return (
    obj !== null &&
    typeof obj === 'object' &&
    'id' in obj &&
    'name' in obj &&
    'groups' in obj &&
    'notes' in obj &&
    'createdAt' in obj &&
    'updatedAt' in obj &&
    typeof (obj as Record<string, unknown>).id === 'string' &&
    typeof (obj as Record<string, unknown>).name === 'string' &&
    Array.isArray((obj as Record<string, unknown>).groups) &&
    Array.isArray((obj as Record<string, unknown>).notes) &&
    (obj as Record<string, unknown>).createdAt instanceof Date &&
    (obj as Record<string, unknown>).updatedAt instanceof Date
  );
}

export function isContactGroup(obj: unknown): obj is ContactGroup {
  return (
    obj !== null &&
    typeof obj === 'object' &&
    'id' in obj &&
    'name' in obj &&
    'color' in obj &&
    'contactCount' in obj &&
    'createdAt' in obj &&
    'updatedAt' in obj &&
    typeof (obj as Record<string, unknown>).id === 'string' &&
    typeof (obj as Record<string, unknown>).name === 'string' &&
    typeof (obj as Record<string, unknown>).color === 'string' &&
    typeof (obj as Record<string, unknown>).contactCount === 'number' &&
    (obj as Record<string, unknown>).createdAt instanceof Date &&
    (obj as Record<string, unknown>).updatedAt instanceof Date
  );
}

export function isReminder(obj: unknown): obj is Reminder {
  const record = obj as Record<string, unknown>;
  return (
    obj !== null &&
    typeof obj === 'object' &&
    'id' in obj &&
    'contactId' in obj &&
    'scheduledDate' in obj &&
    'frequency' in obj &&
    'status' in obj &&
    'createdAt' in obj &&
    typeof record.id === 'string' &&
    typeof record.contactId === 'string' &&
    record.scheduledDate instanceof Date &&
    Object.values(ReminderFrequency).includes(record.frequency as ReminderFrequency) &&
    Object.values(ReminderStatus).includes(record.status as ReminderStatus) &&
    record.createdAt instanceof Date
  );
}

export function isNote(obj: unknown): obj is Note {
  return (
    obj !== null &&
    typeof obj === 'object' &&
    'id' in obj &&
    'contactId' in obj &&
    'content' in obj &&
    'createdAt' in obj &&
    'updatedAt' in obj &&
    typeof (obj as Record<string, unknown>).id === 'string' &&
    typeof (obj as Record<string, unknown>).contactId === 'string' &&
    typeof (obj as Record<string, unknown>).content === 'string' &&
    (obj as Record<string, unknown>).createdAt instanceof Date &&
    (obj as Record<string, unknown>).updatedAt instanceof Date
  );
}

export function isApiResponse<T>(obj: unknown): obj is ApiResponse<T> {
  return (
    obj !== null &&
    typeof obj === 'object' &&
    'data' in obj &&
    'success' in obj &&
    typeof (obj as Record<string, unknown>).success === 'boolean'
  );
}

export function isPaginatedResponse<T>(
  obj: unknown
): obj is PaginatedResponse<T> {
  const record = obj as Record<string, unknown>;
  const pagination = record.pagination as Record<string, unknown>;
  return (
    obj !== null &&
    typeof obj === 'object' &&
    'data' in obj &&
    'success' in obj &&
    'pagination' in obj &&
    Array.isArray(record.data) &&
    typeof record.success === 'boolean' &&
    pagination &&
    typeof pagination === 'object' &&
    typeof pagination.total === 'number' &&
    typeof pagination.limit === 'number' &&
    typeof pagination.offset === 'number' &&
    typeof pagination.hasMore === 'boolean'
  );
}

export function isApiError(obj: unknown): obj is ApiError {
  return (
    obj !== null &&
    typeof obj === 'object' &&
    'code' in obj &&
    'message' in obj &&
    'timestamp' in obj &&
    typeof (obj as Record<string, unknown>).code === 'string' &&
    typeof (obj as Record<string, unknown>).message === 'string' &&
    (obj as Record<string, unknown>).timestamp instanceof Date
  );
}

// Validation Helpers
export function validateUUID(uuid: string): boolean {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function validatePhone(phone: string): boolean {
  const phoneRegex = /^[+]?[1-9][\d]{0,15}$/;
  return phoneRegex.test(phone);
}

export function validateHexColor(color: string): boolean {
  const hexColorRegex = /^#[0-9A-F]{6}$/i;
  return hexColorRegex.test(color);
}

// Safe parsing helpers
export function safeParseDate(dateString: string | Date): Date | null {
  try {
    const date =
      typeof dateString === 'string' ? new Date(dateString) : dateString;
    return isNaN(date.getTime()) ? null : date;
  } catch {
    return null;
  }
}

export function safeParseJSON<T>(jsonString: string): T | null {
  try {
    return JSON.parse(jsonString) as T;
  } catch {
    return null;
  }
}

// Zod parsing helpers with error handling
export function parseWithSchema<T>(
  schema: z.ZodSchema<T>,
  data: unknown
):
  | {
      success: true;
      data: T;
    }
  | {
      success: false;
      errors: z.ZodError;
    } {
  try {
    const result = schema.parse(data);
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, errors: error };
    }
    throw error;
  }
}

export function safeParseWithSchema<T>(
  schema: z.ZodSchema<T>,
  data: unknown
):
  | {
      success: true;
      data: T;
    }
  | {
      success: false;
      errors: z.ZodError;
    } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  } else {
    return { success: false, errors: result.error };
  }
}

// Utility type predicates
export function isNonEmpty<T>(array: T[]): array is [T, ...T[]] {
  return array.length > 0;
}

export function isDefined<T>(value: T | undefined | null): value is T {
  return value !== undefined && value !== null;
}

export function isString(value: unknown): value is string {
  return typeof value === 'string';
}

export function isNumber(value: unknown): value is number {
  return typeof value === 'number' && !isNaN(value);
}

export function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

// Enum validation helpers
export function isReminderFrequency(value: string): value is ReminderFrequency {
  return Object.values(ReminderFrequency).includes(value as ReminderFrequency);
}

export function isReminderStatus(value: string): value is ReminderStatus {
  return Object.values(ReminderStatus).includes(value as ReminderStatus);
}
