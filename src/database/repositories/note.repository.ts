import { Note } from '../../../generated/prisma';
import { getDB } from '../indexeddb';
import { BaseRepository, FindManyOptions, PaginatedResult, PaginationOptions } from './base.repository';
import { v4 as uuidv4 } from 'uuid';

export type CreateNoteInput = Omit<Note, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateNoteInput = Partial<Pick<Note, 'content'>>;

export interface NoteSearchOptions {
  contactId?: string;
  query?: string;
}

export class NoteRepository implements BaseRepository<Note, CreateNoteInput, UpdateNoteInput> {
  async create(data: CreateNoteInput): Promise<Note> {
    const db = await getDB();
    const note: Note = {
      id: uuidv4(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    await db.put('notes', note);
    return note;
  }

  async findById(id: string): Promise<Note | null> {
    const db = await getDB();
    const note = await db.get('notes', id);
    return note || null;
  }

  async findMany(options: FindManyOptions = {}): Promise<Note[]> {
    const db = await getDB();
    let notes = await db.getAll('notes');
    
    // Apply where filter if provided
    if (options.where) {
      notes = notes.filter(note => {
        return Object.entries(options.where!).every(([key, value]) => {
          if (typeof value === 'object' && value !== null && 'contains' in value) {
            return note[key as keyof Note]?.toString().toLowerCase().includes(value.contains.toLowerCase());
          }
          return note[key as keyof Note] === value;
        });
      });
    }
    
    // Apply ordering
    if (options.orderBy) {
      const [field, direction] = Object.entries(options.orderBy)[0];
      notes.sort((a, b) => {
        const aVal = a[field as keyof Note];
        const bVal = b[field as keyof Note];
        if (direction === 'desc') {
          return aVal > bVal ? -1 : aVal < bVal ? 1 : 0;
        }
        return aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
      });
    }
    
    // Apply pagination
    if (options.skip !== undefined || options.take !== undefined) {
      const start = options.skip || 0;
      const end = options.take ? start + options.take : undefined;
      notes = notes.slice(start, end);
    }
    
    return notes;
  }

  async update(id: string, data: UpdateNoteInput): Promise<Note> {
    const db = await getDB();
    const existingNote = await db.get('notes', id);
    
    if (!existingNote) {
      throw new Error(`Note with id ${id} not found`);
    }
    
    const updatedNote: Note = {
      ...existingNote,
      ...data,
      updatedAt: new Date(),
    };
    
    await db.put('notes', updatedNote);
    return updatedNote;
  }

  async delete(id: string): Promise<void> {
    const db = await getDB();
    await db.delete('notes', id);
  }

  async count(where?: Record<string, unknown>): Promise<number> {
    const notes = await this.findMany({ where });
    return notes.length;
  }

  async findByContactId(contactId: string, limit?: number): Promise<Note[]> {
    return this.findMany({
      where: { contactId },
      take: limit,
      orderBy: { createdAt: 'desc' },
    });
  }

  async search(options: NoteSearchOptions): Promise<Note[]> {
    const where: Record<string, unknown> = {};

    if (options.contactId) {
      where.contactId = options.contactId;
    }

    if (options.query) {
      where.content = {
        contains: options.query,
      };
    }

    return this.findMany({ where });
  }

  async findPaginated(options: PaginationOptions & NoteSearchOptions): Promise<PaginatedResult<Note>> {
    const { page, limit, ...searchOptions } = options;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (searchOptions.contactId) {
      where.contactId = searchOptions.contactId;
    }

    if (searchOptions.query) {
      where.content = {
        contains: searchOptions.query,
      };
    }

    const [data, total] = await Promise.all([
      this.findMany({
        where,
        skip,
        take: limit,
      }),
      this.count(where),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getRecentNotes(contactId: string, days: number = 30): Promise<Note[]> {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const db = await getDB();
    const notes = await db.getAll('notes');
    
    return notes
      .filter(note => 
        note.contactId === contactId && 
        new Date(note.createdAt) >= since
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
}