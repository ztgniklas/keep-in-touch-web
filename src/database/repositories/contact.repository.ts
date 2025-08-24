import { Contact, Prisma } from '../../../generated/prisma';
import { prisma } from '../index';
import { BaseRepository, FindManyOptions, PaginatedResult, PaginationOptions } from './base.repository';

export type CreateContactInput = Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateContactInput = Partial<CreateContactInput>;

export interface ContactSearchOptions {
  query?: string;
  groupIds?: string[];
  includeNotes?: boolean;
  includeGroups?: boolean;
}

export class ContactRepository implements BaseRepository<Contact, CreateContactInput, UpdateContactInput> {
  async create(data: CreateContactInput): Promise<Contact> {
    return prisma.contact.create({
      data,
      include: {
        notes: true,
        contactGroups: {
          include: {
            group: true,
          },
        },
      },
    });
  }

  async findById(id: string): Promise<Contact | null> {
    return prisma.contact.findUnique({
      where: { id },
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
  }

  async findMany(options: FindManyOptions = {}): Promise<Contact[]> {
    return prisma.contact.findMany({
      where: options.where,
      orderBy: options.orderBy || { name: 'asc' },
      skip: options.skip,
      take: options.take,
      include: options.include || {
        contactGroups: {
          include: {
            group: true,
          },
        },
      },
    });
  }

  async update(id: string, data: UpdateContactInput): Promise<Contact> {
    return prisma.contact.update({
      where: { id },
      data,
      include: {
        notes: true,
        contactGroups: {
          include: {
            group: true,
          },
        },
      },
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.contact.delete({
      where: { id },
    });
  }

  async count(where?: Prisma.ContactWhereInput): Promise<number> {
    return prisma.contact.count({ where });
  }

  async search(options: ContactSearchOptions): Promise<Contact[]> {
    const where: Prisma.ContactWhereInput = {};

    if (options.query) {
      where.OR = [
        { name: { contains: options.query, mode: 'insensitive' } },
        { email: { contains: options.query, mode: 'insensitive' } },
        { phone: { contains: options.query, mode: 'insensitive' } },
      ];
    }

    if (options.groupIds && options.groupIds.length > 0) {
      where.contactGroups = {
        some: {
          groupId: { in: options.groupIds },
        },
      };
    }

    return this.findMany({
      where,
      include: {
        notes: options.includeNotes,
        contactGroups: options.includeGroups ? {
          include: { group: true },
        } : undefined,
      },
    });
  }

  async findPaginated(options: PaginationOptions & ContactSearchOptions): Promise<PaginatedResult<Contact>> {
    const { page, limit, ...searchOptions } = options;
    const skip = (page - 1) * limit;

    const where: Prisma.ContactWhereInput = {};

    if (searchOptions.query) {
      where.OR = [
        { name: { contains: searchOptions.query, mode: 'insensitive' } },
        { email: { contains: searchOptions.query, mode: 'insensitive' } },
        { phone: { contains: searchOptions.query, mode: 'insensitive' } },
      ];
    }

    if (searchOptions.groupIds && searchOptions.groupIds.length > 0) {
      where.contactGroups = {
        some: {
          groupId: { in: searchOptions.groupIds },
        },
      };
    }

    const [data, total] = await Promise.all([
      this.findMany({
        where,
        skip,
        take: limit,
        include: {
          contactGroups: {
            include: { group: true },
          },
        },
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

  async findByGroupId(groupId: string): Promise<Contact[]> {
    return this.findMany({
      where: {
        contactGroups: {
          some: { groupId },
        },
      },
    });
  }

  async updateLastContactDate(id: string, date: Date = new Date()): Promise<Contact> {
    return this.update(id, { lastContactDate: date });
  }
}