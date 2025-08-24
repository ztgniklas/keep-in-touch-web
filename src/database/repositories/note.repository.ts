import { Note, Prisma } from '../../../generated/prisma';
import { prisma } from '../index';
import { BaseRepository, FindManyOptions, PaginatedResult, PaginationOptions } from './base.repository';

export type CreateNoteInput = Omit<Note, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateNoteInput = Partial<Pick<Note, 'content'>>;

export interface NoteSearchOptions {
  contactId?: string;
  query?: string;
}

export class NoteRepository implements BaseRepository<Note, CreateNoteInput, UpdateNoteInput> {
  async create(data: CreateNoteInput): Promise<Note> {
    return prisma.note.create({
      data,
      include: {
        contact: true,
      },
    });
  }

  async findById(id: string): Promise<Note | null> {
    return prisma.note.findUnique({
      where: { id },
      include: {
        contact: true,
      },
    });
  }

  async findMany(options: FindManyOptions = {}): Promise<Note[]> {
    return prisma.note.findMany({
      where: options.where,
      orderBy: options.orderBy || { createdAt: 'desc' },
      skip: options.skip,
      take: options.take,
      include: options.include || {
        contact: true,
      },
    });
  }

  async update(id: string, data: UpdateNoteInput): Promise<Note> {
    return prisma.note.update({
      where: { id },
      data: {
        ...data,
        updatedAt: new Date(),
      },
      include: {
        contact: true,
      },
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.note.delete({
      where: { id },
    });
  }

  async count(where?: Prisma.NoteWhereInput): Promise<number> {
    return prisma.note.count({ where });
  }

  async findByContactId(contactId: string, limit?: number): Promise<Note[]> {
    return this.findMany({
      where: { contactId },
      take: limit,
      orderBy: { createdAt: 'desc' },
    });
  }

  async search(options: NoteSearchOptions): Promise<Note[]> {
    const where: Prisma.NoteWhereInput = {};

    if (options.contactId) {
      where.contactId = options.contactId;
    }

    if (options.query) {
      where.content = {
        contains: options.query,
        mode: 'insensitive',
      };
    }

    return this.findMany({ where });
  }

  async findPaginated(options: PaginationOptions & NoteSearchOptions): Promise<PaginatedResult<Note>> {
    const { page, limit, ...searchOptions } = options;
    const skip = (page - 1) * limit;

    const where: Prisma.NoteWhereInput = {};

    if (searchOptions.contactId) {
      where.contactId = searchOptions.contactId;
    }

    if (searchOptions.query) {
      where.content = {
        contains: searchOptions.query,
        mode: 'insensitive',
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

    return this.findMany({
      where: {
        contactId,
        createdAt: {
          gte: since,
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}