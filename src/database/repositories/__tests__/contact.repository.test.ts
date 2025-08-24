import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ContactRepository } from '../contact.repository';
import { prisma } from '../../index';

// Mock Prisma
vi.mock('../../index', () => ({
  prisma: {
    contact: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
  },
}));

describe('ContactRepository', () => {
  let repository: ContactRepository;

  beforeEach(() => {
    repository = new ContactRepository();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('create', () => {
    it('should create a contact with required fields', async () => {
      const contactData = {
        name: 'John Doe',
        email: 'john@example.com',
        phone: '+1234567890',
        reminderFrequency: null,
        lastContactDate: null,
      };

      const expectedContact = {
        id: '1',
        ...contactData,
        createdAt: new Date(),
        updatedAt: new Date(),
        notes: [],
        contactGroups: [],
      };

      (prisma.contact.create as any).mockResolvedValue(expectedContact);

      const result = await repository.create(contactData);

      expect(prisma.contact.create).toHaveBeenCalledWith({
        data: contactData,
        include: {
          notes: true,
          contactGroups: {
            include: {
              group: true,
            },
          },
        },
      });
      expect(result).toEqual(expectedContact);
    });

    it('should create a contact with only name', async () => {
      const contactData = {
        name: 'Jane Doe',
        email: undefined,
        phone: undefined,
        reminderFrequency: null,
        lastContactDate: null,
      };

      const expectedContact = {
        id: '2',
        ...contactData,
        createdAt: new Date(),
        updatedAt: new Date(),
        notes: [],
        contactGroups: [],
      };

      (prisma.contact.create as any).mockResolvedValue(expectedContact);

      const result = await repository.create(contactData);

      expect(result).toEqual(expectedContact);
    });
  });

  describe('findById', () => {
    it('should find a contact by id with related data', async () => {
      const contactId = '1';
      const expectedContact = {
        id: contactId,
        name: 'John Doe',
        email: 'john@example.com',
        phone: '+1234567890',
        reminderFrequency: null,
        lastContactDate: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        notes: [
          {
            id: 'note1',
            content: 'Test note',
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        contactGroups: [],
        reminders: [],
      };

      (prisma.contact.findUnique as any).mockResolvedValue(expectedContact);

      const result = await repository.findById(contactId);

      expect(prisma.contact.findUnique).toHaveBeenCalledWith({
        where: { id: contactId },
        include: {
          notes: {
            orderBy: { createdAt: 'desc' },
          },
          contactGroups: {
            include: {
              group: true,
            },
          },
          reminders: {
            where: { status: 'PENDING' },
            orderBy: { scheduledDate: 'asc' },
          },
        },
      });
      expect(result).toEqual(expectedContact);
    });

    it('should return null if contact not found', async () => {
      const contactId = 'nonexistent';

      (prisma.contact.findUnique as any).mockResolvedValue(null);

      const result = await repository.findById(contactId);

      expect(result).toBeNull();
    });
  });

  describe('search', () => {
    it('should search contacts by name', async () => {
      const searchOptions = {
        query: 'John',
        includeNotes: true,
        includeGroups: true,
      };

      const expectedContacts = [
        {
          id: '1',
          name: 'John Doe',
          email: 'john@example.com',
          notes: [],
          contactGroups: [],
        },
      ];

      (prisma.contact.findMany as any).mockResolvedValue(expectedContacts);

      const result = await repository.search(searchOptions);

      expect(prisma.contact.findMany).toHaveBeenCalledWith({
        where: {
          OR: [
            { name: { contains: 'John', mode: 'insensitive' } },
            { email: { contains: 'John', mode: 'insensitive' } },
            { phone: { contains: 'John', mode: 'insensitive' } },
          ],
        },
        orderBy: { name: 'asc' },
        include: {
          notes: true,
          contactGroups: {
            include: { group: true },
          },
        },
      });
      expect(result).toEqual(expectedContacts);
    });

    it('should search contacts by group', async () => {
      const searchOptions = {
        groupIds: ['group1', 'group2'],
      };

      const expectedContacts = [
        {
          id: '1',
          name: 'John Doe',
          contactGroups: [{ groupId: 'group1' }],
        },
      ];

      (prisma.contact.findMany as any).mockResolvedValue(expectedContacts);

      const result = await repository.search(searchOptions);

      expect(prisma.contact.findMany).toHaveBeenCalledWith({
        where: {
          contactGroups: {
            some: {
              groupId: { in: ['group1', 'group2'] },
            },
          },
        },
        orderBy: { name: 'asc' },
        include: {
          notes: undefined,
          contactGroups: undefined,
        },
      });
      expect(result).toEqual(expectedContacts);
    });
  });

  describe('update', () => {
    it('should update a contact', async () => {
      const contactId = '1';
      const updateData = {
        name: 'John Smith',
        email: 'johnsmith@example.com',
      };

      const expectedContact = {
        id: contactId,
        ...updateData,
        phone: '+1234567890',
        reminderFrequency: null,
        lastContactDate: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        notes: [],
        contactGroups: [],
      };

      (prisma.contact.update as any).mockResolvedValue(expectedContact);

      const result = await repository.update(contactId, updateData);

      expect(prisma.contact.update).toHaveBeenCalledWith({
        where: { id: contactId },
        data: updateData,
        include: {
          notes: true,
          contactGroups: {
            include: {
              group: true,
            },
          },
        },
      });
      expect(result).toEqual(expectedContact);
    });
  });

  describe('delete', () => {
    it('should delete a contact', async () => {
      const contactId = '1';

      (prisma.contact.delete as any).mockResolvedValue({});

      await repository.delete(contactId);

      expect(prisma.contact.delete).toHaveBeenCalledWith({
        where: { id: contactId },
      });
    });
  });

  describe('count', () => {
    it('should count contacts', async () => {
      const expectedCount = 5;

      (prisma.contact.count as any).mockResolvedValue(expectedCount);

      const result = await repository.count();

      expect(prisma.contact.count).toHaveBeenCalledWith({ where: undefined });
      expect(result).toBe(expectedCount);
    });

    it('should count contacts with where clause', async () => {
      const whereClause = { name: { contains: 'John' } };
      const expectedCount = 2;

      (prisma.contact.count as any).mockResolvedValue(expectedCount);

      const result = await repository.count(whereClause);

      expect(prisma.contact.count).toHaveBeenCalledWith({ where: whereClause });
      expect(result).toBe(expectedCount);
    });
  });

  describe('updateLastContactDate', () => {
    it('should update last contact date to current date', async () => {
      const contactId = '1';
      const expectedContact = {
        id: contactId,
        name: 'John Doe',
        lastContactDate: new Date(),
      };

      (prisma.contact.update as any).mockResolvedValue(expectedContact);

      const result = await repository.updateLastContactDate(contactId);

      expect(prisma.contact.update).toHaveBeenCalledWith({
        where: { id: contactId },
        data: { lastContactDate: expect.any(Date) },
        include: {
          notes: true,
          contactGroups: {
            include: {
              group: true,
            },
          },
        },
      });
      expect(result).toEqual(expectedContact);
    });

    it('should update last contact date to specific date', async () => {
      const contactId = '1';
      const specificDate = new Date('2023-01-01');
      const expectedContact = {
        id: contactId,
        name: 'John Doe',
        lastContactDate: specificDate,
      };

      (prisma.contact.update as any).mockResolvedValue(expectedContact);

      const result = await repository.updateLastContactDate(contactId, specificDate);

      expect(prisma.contact.update).toHaveBeenCalledWith({
        where: { id: contactId },
        data: { lastContactDate: specificDate },
        include: {
          notes: true,
          contactGroups: {
            include: {
              group: true,
            },
          },
        },
      });
      expect(result).toEqual(expectedContact);
    });
  });
});