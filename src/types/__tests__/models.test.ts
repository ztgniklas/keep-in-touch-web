import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import {
  ContactSchema,
  ContactGroupSchema,
  ReminderSchema,
  NoteSchema,
  ReminderFrequency,
  ReminderStatus,
} from '../models';
import {
  CreateContactRequestSchema,
  CreateContactGroupRequestSchema,
  CreateReminderRequestSchema,
  CreateNoteRequestSchema,
} from '../api';
import {
  isContact,
  isContactGroup,
  isReminder,
  isNote,
  validateEmail,
  validatePhone,
  validateHexColor,
} from '../guards';

describe('Data Models', () => {
  describe('ContactSchema', () => {
    it('should validate a valid contact', () => {
      const validContact = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'John Doe',
        email: 'john@example.com',
        phone: '+1234567890',
        groups: [],
        notes: [],
        reminderFrequency: ReminderFrequency.MONTHLY,
        lastContactDate: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      expect(() => ContactSchema.parse(validContact)).not.toThrow();
    });

    it('should reject contact with invalid email', () => {
      const invalidContact = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'John Doe',
        email: 'invalid-email',
        groups: [],
        notes: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      expect(() => ContactSchema.parse(invalidContact)).toThrow();
    });
  });

  describe('ReminderSchema', () => {
    it('should validate reminder with custom frequency', () => {
      const validReminder = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        contactId: '123e4567-e89b-12d3-a456-426614174001',
        scheduledDate: new Date(),
        frequency: ReminderFrequency.CUSTOM,
        status: ReminderStatus.PENDING,
        customFrequencyDays: 30,
        createdAt: new Date(),
      };

      expect(() => ReminderSchema.parse(validReminder)).not.toThrow();
    });

    it('should reject custom frequency without days', () => {
      const invalidReminder = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        contactId: '123e4567-e89b-12d3-a456-426614174001',
        scheduledDate: new Date(),
        frequency: ReminderFrequency.CUSTOM,
        status: ReminderStatus.PENDING,
        createdAt: new Date(),
      };

      expect(() => ReminderSchema.parse(invalidReminder)).toThrow();
    });
  });
});

describe('API Request Schemas', () => {
  describe('CreateContactRequestSchema', () => {
    it('should validate valid contact creation request', () => {
      const validRequest = {
        name: 'John Doe',
        email: 'john@example.com',
        phone: '+1234567890',
        groupIds: ['123e4567-e89b-12d3-a456-426614174000'],
        reminderFrequency: ReminderFrequency.MONTHLY,
      };

      expect(() => CreateContactRequestSchema.parse(validRequest)).not.toThrow();
    });

    it('should reject request with empty name', () => {
      const invalidRequest = {
        name: '',
        email: 'john@example.com',
      };

      expect(() => CreateContactRequestSchema.parse(invalidRequest)).toThrow();
    });
  });
});

describe('Type Guards', () => {
  describe('isContact', () => {
    it('should return true for valid contact object', () => {
      const contact = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'John Doe',
        groups: [],
        notes: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      expect(isContact(contact)).toBe(true);
    });

    it('should return false for invalid object', () => {
      const notContact = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'John Doe',
        // missing required fields
      };

      expect(isContact(notContact)).toBe(false);
    });

    it('should return false for null', () => {
      expect(isContact(null)).toBe(false);
    });
  });
});

describe('Validation Helpers', () => {
  describe('validateEmail', () => {
    it('should validate correct email addresses', () => {
      expect(validateEmail('test@example.com')).toBe(true);
      expect(validateEmail('user.name+tag@domain.co.uk')).toBe(true);
    });

    it('should reject invalid email addresses', () => {
      expect(validateEmail('invalid-email')).toBe(false);
      expect(validateEmail('test@')).toBe(false);
      expect(validateEmail('@example.com')).toBe(false);
    });
  });

  describe('validatePhone', () => {
    it('should validate correct phone numbers', () => {
      expect(validatePhone('1234567890')).toBe(true);
      expect(validatePhone('+1234567890')).toBe(true);
    });

    it('should reject invalid phone numbers', () => {
      expect(validatePhone('0123456789')).toBe(false); // starts with 0
      expect(validatePhone('+0123456789')).toBe(false); // starts with 0 after +
      expect(validatePhone('abc123')).toBe(false);
    });
  });

  describe('validateHexColor', () => {
    it('should validate correct hex colors', () => {
      expect(validateHexColor('#FF0000')).toBe(true);
      expect(validateHexColor('#123ABC')).toBe(true);
    });

    it('should reject invalid hex colors', () => {
      expect(validateHexColor('FF0000')).toBe(false); // missing #
      expect(validateHexColor('#FF00')).toBe(false); // too short
      expect(validateHexColor('#GGGGGG')).toBe(false); // invalid characters
    });
  });
});