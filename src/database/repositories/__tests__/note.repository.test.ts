import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { NoteRepository, CreateNoteInput, UpdateNoteInput } from '../note.repository';
import { prisma } from '../../index';
import type { Note } from '../../../../generated/prisma';

// Mock Prisma
vi.mock('../../index', () => ({
  prisma: {
    note: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
  },
}));

describe('NoteRepository', () => {
  let noteRepository: NoteRepository;
  const mockPrisma = prisma as any;

  const mockNote: Note = {
    id: 'note-1',
    contactId: 'contact-1',
    content: 'Test note content',
    createdAt: new Date('2024-01-01T10:00:00Z'),
    updatedAt: new Date('2024-01-01T10:00:00Z'),
  };

  beforeEach(() => {
    noteRepository = new NoteRepository();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('create', () => {
    it('should create a note successfully', async () => {
      const createData: CreateNoteInput = {
        contactId: 'contact-1',
        content: 'Test note content',
      };

      mockPrisma.note.create.mockResolvedValue(mockNote);

      const result = await noteRepository.create(createData);

      expect(mockPrisma.note.create).toHaveBeenCalledWith({
        data: createData,
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(mockNote);
    });
  });

  describe('findById', () => {
    it('should find a note by id', async () => {
      mockPrisma.note.findUnique.mockResolvedValue(mockNote);

      const result = await noteRepository.findById('note-1');

      expect(mockPrisma.note.findUnique).toHaveBeenCalledWith({
        where: { id: 'note-1' },
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(mockNote);
    });

    it('should return null if note not found', async () => {
      mockPrisma.note.findUnique.mockResolvedValue(null);

      const result = await noteRepository.findById('nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('findMany', () => {
    it('should find many notes with default options', async () => {
      const notes = [mockNote];
      mockPrisma.note.findMany.mockResolvedValue(notes);

      const result = await noteRepository.findMany();

      expect(mockPrisma.note.findMany).toHaveBeenCalledWith({
        where: undefined,
        orderBy: { createdAt: 'desc' },
        skip: undefined,
        take: undefined,
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(notes);
    });

    it('should find many notes with custom options', async () => {
      const notes = [mockNote];
      const options = {
        where: { contactId: 'contact-1' },
        orderBy: { updatedAt: 'asc' as const },
        skip: 10,
        take: 5,
      };

      mockPrisma.note.findMany.mockResolvedValue(notes);

      const result = await noteRepository.findMany(options);

      expect(mockPrisma.note.findMany).toHaveBeenCalledWith({
        where: options.where,
        orderBy: options.orderBy,
        skip: options.skip,
        take: options.take,
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(notes);
    });
  });

  describe('update', () => {
    it('should update a note successfully', async () => {
      const updateData: UpdateNoteInput = {
        content: 'Updated content',
      };
      const updatedNote = { ...mockNote, ...updateData };

      mockPrisma.note.update.mockResolvedValue(updatedNote);

      const result = await noteRepository.update('note-1', updateData);

      expect(mockPrisma.note.update).toHaveBeenCalledWith({
        where: { id: 'note-1' },
        data: {
          ...updateData,
          updatedAt: expect.any(Date),
        },
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(updatedNote);
    });
  });

  describe('delete', () => {
    it('should delete a note successfully', async () => {
      mockPrisma.note.delete.mockResolvedValue(mockNote);

      await noteRepository.delete('note-1');

      expect(mockPrisma.note.delete).toHaveBeenCalledWith({
        where: { id: 'note-1' },
      });
    });
  });

  describe('count', () => {
    it('should count notes', async () => {
      mockPrisma.note.count.mockResolvedValue(5);

      const result = await noteRepository.count();

      expect(mockPrisma.note.count).toHaveBeenCalledWith({ where: undefined });
      expect(result).toBe(5);
    });

    it('should count notes with where clause', async () => {
      const where = { contactId: 'contact-1' };
      mockPrisma.note.count.mockResolvedValue(3);

      const result = await noteRepository.count(where);

      expect(mockPrisma.note.count).toHaveBeenCalledWith({ where });
      expect(result).toBe(3);
    });
  });

  describe('findByContactId', () => {
    it('should find notes by contact id', async () => {
      const notes = [mockNote];
      mockPrisma.note.findMany.mockResolvedValue(notes);

      const result = await noteRepository.findByContactId('contact-1');

      expect(mockPrisma.note.findMany).toHaveBeenCalledWith({
        where: { contactId: 'contact-1' },
        orderBy: { createdAt: 'desc' },
        skip: undefined,
        take: undefined,
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(notes);
    });

    it('should find notes by contact id with limit', async () => {
      const notes = [mockNote];
      mockPrisma.note.findMany.mockResolvedValue(notes);

      const result = await noteRepository.findByContactId('contact-1', 10);

      expect(mockPrisma.note.findMany).toHaveBeenCalledWith({
        where: { contactId: 'contact-1' },
        orderBy: { createdAt: 'desc' },
        skip: undefined,
        take: 10,
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(notes);
    });
  });

  describe('search', () => {
    it('should search notes by contact id', async () => {
      const notes = [mockNote];
      mockPrisma.note.findMany.mockResolvedValue(notes);

      const result = await noteRepository.search({ contactId: 'contact-1' });

      expect(mockPrisma.note.findMany).toHaveBeenCalledWith({
        where: { contactId: 'contact-1' },
        orderBy: { createdAt: 'desc' },
        skip: undefined,
        take: undefined,
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(notes);
    });

    it('should search notes by query', async () => {
      const notes = [mockNote];
      mockPrisma.note.findMany.mockResolvedValue(notes);

      const result = await noteRepository.search({ query: 'test' });

      expect(mockPrisma.note.findMany).toHaveBeenCalledWith({
        where: {
          content: {
            contains: 'test',
            mode: 'insensitive',
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: undefined,
        take: undefined,
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(notes);
    });

    it('should search notes by both contact id and query', async () => {
      const notes = [mockNote];
      mockPrisma.note.findMany.mockResolvedValue(notes);

      const result = await noteRepository.search({
        contactId: 'contact-1',
        query: 'test',
      });

      expect(mockPrisma.note.findMany).toHaveBeenCalledWith({
        where: {
          contactId: 'contact-1',
          content: {
            contains: 'test',
            mode: 'insensitive',
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: undefined,
        take: undefined,
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(notes);
    });
  });

  describe('findPaginated', () => {
    it('should find paginated notes', async () => {
      const notes = [mockNote];
      mockPrisma.note.findMany.mockResolvedValue(notes);
      mockPrisma.note.count.mockResolvedValue(1);

      const result = await noteRepository.findPaginated({
        page: 1,
        limit: 10,
        contactId: 'contact-1',
      });

      expect(mockPrisma.note.findMany).toHaveBeenCalledWith({
        where: { contactId: 'contact-1' },
        skip: 0,
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          contact: true,
        },
      });
      expect(mockPrisma.note.count).toHaveBeenCalledWith({
        where: { contactId: 'contact-1' },
      });
      expect(result).toEqual({
        data: notes,
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });

    it('should calculate pagination correctly', async () => {
      const notes = [mockNote];
      mockPrisma.note.findMany.mockResolvedValue(notes);
      mockPrisma.note.count.mockResolvedValue(25);

      const result = await noteRepository.findPaginated({
        page: 3,
        limit: 10,
      });

      expect(mockPrisma.note.findMany).toHaveBeenCalledWith({
        where: {},
        skip: 20, // (page - 1) * limit = (3 - 1) * 10
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          contact: true,
        },
      });
      expect(result.totalPages).toBe(3); // Math.ceil(25 / 10)
    });
  });

  describe('getRecentNotes', () => {
    it('should get recent notes with default days', async () => {
      const notes = [mockNote];
      mockPrisma.note.findMany.mockResolvedValue(notes);

      const result = await noteRepository.getRecentNotes('contact-1');

      expect(mockPrisma.note.findMany).toHaveBeenCalledWith({
        where: {
          contactId: 'contact-1',
          createdAt: {
            gte: expect.any(Date),
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: undefined,
        take: undefined,
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(notes);
    });

    it('should get recent notes with custom days', async () => {
      const notes = [mockNote];
      mockPrisma.note.findMany.mockResolvedValue(notes);

      const result = await noteRepository.getRecentNotes('contact-1', 7);

      expect(mockPrisma.note.findMany).toHaveBeenCalledWith({
        where: {
          contactId: 'contact-1',
          createdAt: {
            gte: expect.any(Date),
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: undefined,
        take: undefined,
        include: {
          contact: true,
        },
      });
      expect(result).toEqual(notes);
    });
  });
});