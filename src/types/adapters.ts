import type { Contact as PrismaContact, ContactGroup as PrismaContactGroup, Note as PrismaNote } from '../../generated/prisma';
import type { Contact, ContactGroup, Note } from './models';

// Type adapters to convert between Prisma types and our UI types

export function adaptPrismaContactToUI(prismaContact: PrismaContact & {
  notes?: PrismaNote[];
  contactGroups?: Array<{
    group: PrismaContactGroup;
  }>;
}): Contact {
  return {
    id: prismaContact.id,
    name: prismaContact.name,
    email: prismaContact.email || undefined,
    phone: prismaContact.phone || undefined,
    reminderFrequency: prismaContact.reminderFrequency as any,
    lastContactDate: prismaContact.lastContactDate || undefined,
    createdAt: prismaContact.createdAt,
    updatedAt: prismaContact.updatedAt,
    groups: prismaContact.contactGroups?.map(cg => adaptPrismaContactGroupToUI(cg.group)) || [],
    notes: prismaContact.notes?.map(adaptPrismaNotesToUI) || []
  };
}

export function adaptPrismaContactGroupToUI(prismaGroup: PrismaContactGroup): ContactGroup {
  return {
    id: prismaGroup.id,
    name: prismaGroup.name,
    color: prismaGroup.color,
    defaultReminderFrequency: prismaGroup.defaultReminderFrequency as any,
    contactCount: 0, // This would need to be calculated separately
    createdAt: prismaGroup.createdAt,
    updatedAt: prismaGroup.updatedAt
  };
}

export function adaptPrismaNotesToUI(prismaNote: PrismaNote): Note {
  return {
    id: prismaNote.id,
    contactId: prismaNote.contactId,
    content: prismaNote.content,
    createdAt: prismaNote.createdAt,
    updatedAt: prismaNote.updatedAt
  };
}

// For now, create mock data for testing
export function createMockContact(overrides: Partial<Contact> = {}): Contact {
  return {
    id: 'mock-id',
    name: 'Mock Contact',
    email: 'mock@example.com',
    phone: '+1234567890',
    groups: [],
    notes: [],
    reminderFrequency: undefined,
    lastContactDate: undefined,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  };
}