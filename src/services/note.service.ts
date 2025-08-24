import { Note } from '@/types/models';
import { NoteRepository, CreateNoteInput, UpdateNoteInput, NoteSearchOptions } from '@/database/repositories/note.repository';
import { PaginationOptions, PaginatedResult } from '@/database/repositories/base.repository';

export interface NoteService {
  createNote(data: CreateNoteInput): Promise<Note>;
  updateNote(id: string, data: UpdateNoteInput): Promise<Note>;
  deleteNote(id: string): Promise<void>;
  getNote(id: string): Promise<Note | null>;
  getNotesByContact(contactId: string, limit?: number): Promise<Note[]>;
  searchNotes(options: NoteSearchOptions): Promise<Note[]>;
  searchNotesPaginated(options: PaginationOptions & NoteSearchOptions): Promise<PaginatedResult<Note>>;
  getRecentNotes(contactId: string, days?: number): Promise<Note[]>;
}

export class NoteServiceImpl implements NoteService {
  constructor(private noteRepository: NoteRepository) {}

  async createNote(data: CreateNoteInput): Promise<Note> {
    // Validate input
    if (!data.content?.trim()) {
      throw new Error('Note content is required');
    }

    if (!data.contactId) {
      throw new Error('Contact ID is required');
    }

    // Trim content and create note
    const noteData = {
      ...data,
      content: data.content.trim(),
    };

    return this.noteRepository.create(noteData);
  }

  async updateNote(id: string, data: UpdateNoteInput): Promise<Note> {
    if (!id) {
      throw new Error('Note ID is required');
    }

    // Check if note exists
    const existingNote = await this.noteRepository.findById(id);
    if (!existingNote) {
      throw new Error('Note not found');
    }

    // Validate content if provided
    if (data.content !== undefined) {
      if (!data.content?.trim()) {
        throw new Error('Note content cannot be empty');
      }
      data.content = data.content.trim();
    }

    return this.noteRepository.update(id, data);
  }

  async deleteNote(id: string): Promise<void> {
    if (!id) {
      throw new Error('Note ID is required');
    }

    // Check if note exists
    const existingNote = await this.noteRepository.findById(id);
    if (!existingNote) {
      throw new Error('Note not found');
    }

    await this.noteRepository.delete(id);
  }

  async getNote(id: string): Promise<Note | null> {
    if (!id) {
      throw new Error('Note ID is required');
    }

    return this.noteRepository.findById(id);
  }

  async getNotesByContact(contactId: string, limit?: number): Promise<Note[]> {
    if (!contactId) {
      throw new Error('Contact ID is required');
    }

    return this.noteRepository.findByContactId(contactId, limit);
  }

  async searchNotes(options: NoteSearchOptions): Promise<Note[]> {
    return this.noteRepository.search(options);
  }

  async searchNotesPaginated(options: PaginationOptions & NoteSearchOptions): Promise<PaginatedResult<Note>> {
    // Set default pagination values
    const paginationOptions = {
      page: options.page || 1,
      limit: options.limit || 20,
      ...options,
    };

    return this.noteRepository.findPaginated(paginationOptions);
  }

  async getRecentNotes(contactId: string, days: number = 30): Promise<Note[]> {
    if (!contactId) {
      throw new Error('Contact ID is required');
    }

    if (days <= 0) {
      throw new Error('Days must be a positive number');
    }

    return this.noteRepository.getRecentNotes(contactId, days);
  }
}

// Create singleton instance
const noteRepository = new NoteRepository();
export const noteService = new NoteServiceImpl(noteRepository);