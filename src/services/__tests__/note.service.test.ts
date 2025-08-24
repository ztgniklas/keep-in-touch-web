import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { NoteServiceImpl } from '../note.service';
import { NoteRepository } from '@/database/repositories/note.repository';
import { Note } from '@/types/models';

// Mock the repository
vi.mock('@/database/repositories/note.repository');

describe('NoteService', () => {
  let noteService: NoteServiceImpl;
  let mockNoteRepository: jest.Mocked<NoteRepository>;

  const mockNote: Note = {
    id: 'note-1',
    contactId: 'contact-1',
    content: 'Test note content',
    createdAt: new Date('2024-01-01T10:00:00Z'),
    updatedAt: new Date('2024-01-01T10:00:00Z'),
  };

  beforeEach(() => {
    mockNoteRepository = {
      create: vi.fn(),
      findById: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
      findByContactId: vi.fn(),
      search: vi.fn(),
      findPaginated: vi.fn(),
      getRecentNotes: vi.fn(),
    } as any;

    noteService = new NoteServiceImpl(mockNoteRepository);
  });

  describe('createNote', () => {
    it('should create a note successfully', async () => {
      const createData = {
        contactId: 'contact-1',
        content: 'Test note content',
      };

      mockNoteRepository.create.mockResolvedValue(mockNote);

      const result = await noteService.createNote(createData);

      expect(mockNoteRepository.create).toHaveBeenCalledWith(createData);
      expect(result).toEqual(mockNote);
    });

    it('should trim whitespace from content', async () => {
      const createData = {
        contactId: 'contact-1',
        content: '  Test note content  ',
      };

      mockNoteRepository.create.mockResolvedValue(mockNote);

      await noteService.createNote(createData);

      expect(mockNoteRepository.create).toHaveBeenCalledWith({
        contactId: 'contact-1',
        content: 'Test note content',
      });
    });

    it('should throw error if content is empty', async () => {
      const createData = {
        contactId: 'contact-1',
        content: '',
      };

      await expect(noteService.createNote(createData)).rejects.toThrow('Note content is required');
      expect(mockNoteRepository.create).not.toHaveBeenCalled();
    });

    it('should throw error if content is only whitespace', async () => {
      const createData = {
        contactId: 'contact-1',
        content: '   ',
      };

      await expect(noteService.createNote(createData)).rejects.toThrow('Note content is required');
      expect(mockNoteRepository.create).not.toHaveBeenCalled();
    });

    it('should throw error if contactId is missing', async () => {
      const createData = {
        contactId: '',
        content: 'Test content',
      };

      await expect(noteService.createNote(createData)).rejects.toThrow('Contact ID is required');
      expect(mockNoteRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('updateNote', () => {
    it('should update a note successfully', async () => {
      const updateData = {
        content: 'Updated content',
      };

      mockNoteRepository.findById.mockResolvedValue(mockNote);
      mockNoteRepository.update.mockResolvedValue({ ...mockNote, ...updateData });

      const result = await noteService.updateNote('note-1', updateData);

      expect(mockNoteRepository.findById).toHaveBeenCalledWith('note-1');
      expect(mockNoteRepository.update).toHaveBeenCalledWith('note-1', updateData);
      expect(result.content).toBe('Updated content');
    });

    it('should trim whitespace from updated content', async () => {
      const updateData = {
        content: '  Updated content  ',
      };

      mockNoteRepository.findById.mockResolvedValue(mockNote);
      mockNoteRepository.update.mockResolvedValue({ ...mockNote, content: 'Updated content' });

      await noteService.updateNote('note-1', updateData);

      expect(mockNoteRepository.update).toHaveBeenCalledWith('note-1', {
        content: 'Updated content',
      });
    });

    it('should throw error if note does not exist', async () => {
      mockNoteRepository.findById.mockResolvedValue(null);

      await expect(noteService.updateNote('note-1', { content: 'Updated' }))
        .rejects.toThrow('Note not found');
      expect(mockNoteRepository.update).not.toHaveBeenCalled();
    });

    it('should throw error if content is empty', async () => {
      mockNoteRepository.findById.mockResolvedValue(mockNote);

      await expect(noteService.updateNote('note-1', { content: '' }))
        .rejects.toThrow('Note content cannot be empty');
      expect(mockNoteRepository.update).not.toHaveBeenCalled();
    });

    it('should throw error if id is missing', async () => {
      await expect(noteService.updateNote('', { content: 'Updated' }))
        .rejects.toThrow('Note ID is required');
      expect(mockNoteRepository.findById).not.toHaveBeenCalled();
    });
  });

  describe('deleteNote', () => {
    it('should delete a note successfully', async () => {
      mockNoteRepository.findById.mockResolvedValue(mockNote);
      mockNoteRepository.delete.mockResolvedValue();

      await noteService.deleteNote('note-1');

      expect(mockNoteRepository.findById).toHaveBeenCalledWith('note-1');
      expect(mockNoteRepository.delete).toHaveBeenCalledWith('note-1');
    });

    it('should throw error if note does not exist', async () => {
      mockNoteRepository.findById.mockResolvedValue(null);

      await expect(noteService.deleteNote('note-1')).rejects.toThrow('Note not found');
      expect(mockNoteRepository.delete).not.toHaveBeenCalled();
    });

    it('should throw error if id is missing', async () => {
      await expect(noteService.deleteNote('')).rejects.toThrow('Note ID is required');
      expect(mockNoteRepository.findById).not.toHaveBeenCalled();
    });
  });

  describe('getNote', () => {
    it('should get a note successfully', async () => {
      mockNoteRepository.findById.mockResolvedValue(mockNote);

      const result = await noteService.getNote('note-1');

      expect(mockNoteRepository.findById).toHaveBeenCalledWith('note-1');
      expect(result).toEqual(mockNote);
    });

    it('should return null if note does not exist', async () => {
      mockNoteRepository.findById.mockResolvedValue(null);

      const result = await noteService.getNote('note-1');

      expect(result).toBeNull();
    });

    it('should throw error if id is missing', async () => {
      await expect(noteService.getNote('')).rejects.toThrow('Note ID is required');
      expect(mockNoteRepository.findById).not.toHaveBeenCalled();
    });
  });

  describe('getNotesByContact', () => {
    it('should get notes by contact successfully', async () => {
      const notes = [mockNote];
      mockNoteRepository.findByContactId.mockResolvedValue(notes);

      const result = await noteService.getNotesByContact('contact-1');

      expect(mockNoteRepository.findByContactId).toHaveBeenCalledWith('contact-1', undefined);
      expect(result).toEqual(notes);
    });

    it('should get notes by contact with limit', async () => {
      const notes = [mockNote];
      mockNoteRepository.findByContactId.mockResolvedValue(notes);

      const result = await noteService.getNotesByContact('contact-1', 10);

      expect(mockNoteRepository.findByContactId).toHaveBeenCalledWith('contact-1', 10);
      expect(result).toEqual(notes);
    });

    it('should throw error if contactId is missing', async () => {
      await expect(noteService.getNotesByContact('')).rejects.toThrow('Contact ID is required');
      expect(mockNoteRepository.findByContactId).not.toHaveBeenCalled();
    });
  });

  describe('searchNotes', () => {
    it('should search notes successfully', async () => {
      const notes = [mockNote];
      const searchOptions = { contactId: 'contact-1', query: 'test' };
      mockNoteRepository.search.mockResolvedValue(notes);

      const result = await noteService.searchNotes(searchOptions);

      expect(mockNoteRepository.search).toHaveBeenCalledWith(searchOptions);
      expect(result).toEqual(notes);
    });
  });

  describe('searchNotesPaginated', () => {
    it('should search notes with pagination successfully', async () => {
      const paginatedResult = {
        data: [mockNote],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      };
      const searchOptions = { contactId: 'contact-1', query: 'test' };
      mockNoteRepository.findPaginated.mockResolvedValue(paginatedResult);

      const result = await noteService.searchNotesPaginated(searchOptions);

      expect(mockNoteRepository.findPaginated).toHaveBeenCalledWith({
        page: 1,
        limit: 20,
        ...searchOptions,
      });
      expect(result).toEqual(paginatedResult);
    });

    it('should use custom pagination options', async () => {
      const paginatedResult = {
        data: [mockNote],
        total: 1,
        page: 2,
        limit: 10,
        totalPages: 1,
      };
      const searchOptions = { contactId: 'contact-1', page: 2, limit: 10 };
      mockNoteRepository.findPaginated.mockResolvedValue(paginatedResult);

      const result = await noteService.searchNotesPaginated(searchOptions);

      expect(mockNoteRepository.findPaginated).toHaveBeenCalledWith(searchOptions);
      expect(result).toEqual(paginatedResult);
    });
  });

  describe('getRecentNotes', () => {
    it('should get recent notes successfully', async () => {
      const notes = [mockNote];
      mockNoteRepository.getRecentNotes.mockResolvedValue(notes);

      const result = await noteService.getRecentNotes('contact-1');

      expect(mockNoteRepository.getRecentNotes).toHaveBeenCalledWith('contact-1', 30);
      expect(result).toEqual(notes);
    });

    it('should get recent notes with custom days', async () => {
      const notes = [mockNote];
      mockNoteRepository.getRecentNotes.mockResolvedValue(notes);

      const result = await noteService.getRecentNotes('contact-1', 7);

      expect(mockNoteRepository.getRecentNotes).toHaveBeenCalledWith('contact-1', 7);
      expect(result).toEqual(notes);
    });

    it('should throw error if contactId is missing', async () => {
      await expect(noteService.getRecentNotes('')).rejects.toThrow('Contact ID is required');
      expect(mockNoteRepository.getRecentNotes).not.toHaveBeenCalled();
    });

    it('should throw error if days is not positive', async () => {
      await expect(noteService.getRecentNotes('contact-1', 0))
        .rejects.toThrow('Days must be a positive number');
      expect(mockNoteRepository.getRecentNotes).not.toHaveBeenCalled();
    });
  });
});