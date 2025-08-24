import { z } from 'zod';
import { ReminderFrequency } from './models';

// Contact Form Schemas
export const CreateContactFormSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .max(100, 'Name must be less than 100 characters')
    .trim(),
  groupIds: z.array(z.string().uuid()).optional(),
});

export const UpdateContactFormSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .max(100, 'Name must be less than 100 characters')
    .trim(),
  email: z
    .string()
    .refine((val) => val === '' || z.string().email().safeParse(val).success, {
      message: 'Invalid email format',
    }),
  phone: z
    .string()
    .refine((val) => val === '' || /^[+]?[1-9][\d\s\-\(\)]{0,15}$/.test(val), {
      message: 'Invalid phone number format',
    }),
  reminderFrequency: z.nativeEnum(ReminderFrequency).optional(),
  groupIds: z.array(z.string().uuid()).optional(),
});

// Form Types
export type CreateContactFormData = z.infer<typeof CreateContactFormSchema>;
export type UpdateContactFormData = z.infer<typeof UpdateContactFormSchema>;

// API Request Types
export interface CreateContactRequest {
  name: string;
  groupIds?: string[];
}

export interface UpdateContactRequest {
  name?: string;
  email?: string;
  phone?: string;
  reminderFrequency?: ReminderFrequency;
  groupIds?: string[];
}