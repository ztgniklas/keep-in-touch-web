import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '../index';

describe('Database Integration', () => {
  beforeAll(async () => {
    // Ensure database is connected
    await prisma.$connect();
  });

  afterAll(async () => {
    // Clean up test data and disconnect
    await prisma.contact.deleteMany();
    await prisma.contactGroup.deleteMany();
    await prisma.note.deleteMany();
    await prisma.reminder.deleteMany();
    await prisma.$disconnect();
  });

  it('should connect to the database', async () => {
    // Simple connection test
    const result = await prisma.$queryRaw`SELECT 1 as test`;
    expect(result).toBeDefined();
  });

  it('should create and retrieve a contact', async () => {
    const contactData = {
      name: 'Test User',
      email: 'test@example.com',
    };

    const createdContact = await prisma.contact.create({
      data: contactData,
    });

    expect(createdContact.id).toBeDefined();
    expect(createdContact.name).toBe(contactData.name);
    expect(createdContact.email).toBe(contactData.email);

    const retrievedContact = await prisma.contact.findUnique({
      where: { id: createdContact.id },
    });

    expect(retrievedContact).toBeDefined();
    expect(retrievedContact?.name).toBe(contactData.name);
  });

  it('should create a contact group and associate contacts', async () => {
    const groupData = {
      name: 'Test Group',
      color: '#FF0000',
    };

    const group = await prisma.contactGroup.create({
      data: groupData,
    });

    const contact = await prisma.contact.create({
      data: {
        name: 'Group Member',
        email: 'member@example.com',
      },
    });

    await prisma.contactGroupMember.create({
      data: {
        contactId: contact.id,
        groupId: group.id,
      },
    });

    const groupWithMembers = await prisma.contactGroup.findUnique({
      where: { id: group.id },
      include: {
        members: {
          include: {
            contact: true,
          },
        },
      },
    });

    expect(groupWithMembers?.members).toHaveLength(1);
    expect(groupWithMembers?.members[0].contact.name).toBe('Group Member');
  });

  it('should create notes for a contact', async () => {
    const contact = await prisma.contact.create({
      data: {
        name: 'Note Taker',
        email: 'notes@example.com',
      },
    });

    const noteData = {
      contactId: contact.id,
      content: 'This is a test note',
    };

    const note = await prisma.note.create({
      data: noteData,
    });

    expect(note.content).toBe(noteData.content);
    expect(note.contactId).toBe(contact.id);

    const contactWithNotes = await prisma.contact.findUnique({
      where: { id: contact.id },
      include: {
        notes: true,
      },
    });

    expect(contactWithNotes?.notes).toHaveLength(1);
    expect(contactWithNotes?.notes[0].content).toBe(noteData.content);
  });

  it('should create reminders for a contact', async () => {
    const contact = await prisma.contact.create({
      data: {
        name: 'Reminder Contact',
        email: 'reminder@example.com',
      },
    });

    const reminderData = {
      contactId: contact.id,
      scheduledDate: new Date('2024-01-01'),
      frequency: 'monthly',
      status: 'PENDING',
    };

    const reminder = await prisma.reminder.create({
      data: reminderData,
    });

    expect(reminder.contactId).toBe(contact.id);
    expect(reminder.status).toBe('PENDING');

    const contactWithReminders = await prisma.contact.findUnique({
      where: { id: contact.id },
      include: {
        reminders: true,
      },
    });

    expect(contactWithReminders?.reminders).toHaveLength(1);
    expect(contactWithReminders?.reminders[0].status).toBe('PENDING');
  });
});