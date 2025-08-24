import { Reminder, Prisma } from '../../../generated/prisma';
import { prisma } from '../index';
import { BaseRepository, FindManyOptions, PaginatedResult, PaginationOptions } from './base.repository';

export type CreateReminderInput = Omit<Reminder, 'id' | 'createdAt' | 'completedAt'>;
export type UpdateReminderInput = Partial<Omit<Reminder, 'id' | 'createdAt' | 'contactId'>>;

export type ReminderStatus = 'PENDING' | 'COMPLETED' | 'SKIPPED';

export interface ReminderSearchOptions {
  contactId?: string;
  status?: ReminderStatus;
  overdue?: boolean;
  upcoming?: boolean;
  daysAhead?: number;
}

export class ReminderRepository implements BaseRepository<Reminder, CreateReminderInput, UpdateReminderInput> {
  async create(data: CreateReminderInput): Promise<Reminder> {
    return prisma.reminder.create({
      data,
      include: {
        contact: true,
      },
    });
  }

  async findById(id: string): Promise<Reminder | null> {
    return prisma.reminder.findUnique({
      where: { id },
      include: {
        contact: true,
      },
    });
  }

  async findMany(options: FindManyOptions = {}): Promise<Reminder[]> {
    return prisma.reminder.findMany({
      where: options.where,
      orderBy: options.orderBy || { scheduledDate: 'asc' },
      skip: options.skip,
      take: options.take,
      include: options.include || {
        contact: true,
      },
    });
  }

  async update(id: string, data: UpdateReminderInput): Promise<Reminder> {
    return prisma.reminder.update({
      where: { id },
      data,
      include: {
        contact: true,
      },
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.reminder.delete({
      where: { id },
    });
  }

  async count(where?: Prisma.ReminderWhereInput): Promise<number> {
    return prisma.reminder.count({ where });
  }

  async findByContactId(contactId: string, status?: ReminderStatus): Promise<Reminder[]> {
    const where: Prisma.ReminderWhereInput = { contactId };
    
    if (status) {
      where.status = status;
    }

    return this.findMany({ where });
  }

  async findActiveReminders(): Promise<Reminder[]> {
    return this.findMany({
      where: {
        status: 'PENDING',
      },
      orderBy: { scheduledDate: 'asc' },
    });
  }

  async findOverdueReminders(): Promise<Reminder[]> {
    const now = new Date();
    
    return this.findMany({
      where: {
        status: 'PENDING',
        scheduledDate: {
          lt: now,
        },
      },
      orderBy: { scheduledDate: 'asc' },
    });
  }

  async findUpcomingReminders(daysAhead: number = 7): Promise<Reminder[]> {
    const now = new Date();
    const futureDate = new Date();
    futureDate.setDate(now.getDate() + daysAhead);

    return this.findMany({
      where: {
        status: 'PENDING',
        scheduledDate: {
          gte: now,
          lte: futureDate,
        },
      },
      orderBy: { scheduledDate: 'asc' },
    });
  }

  async search(options: ReminderSearchOptions): Promise<Reminder[]> {
    const where: Prisma.ReminderWhereInput = {};

    if (options.contactId) {
      where.contactId = options.contactId;
    }

    if (options.status) {
      where.status = options.status;
    }

    if (options.overdue) {
      where.scheduledDate = {
        lt: new Date(),
      };
      where.status = 'PENDING';
    }

    if (options.upcoming) {
      const now = new Date();
      const futureDate = new Date();
      futureDate.setDate(now.getDate() + (options.daysAhead || 7));

      where.scheduledDate = {
        gte: now,
        lte: futureDate,
      };
      where.status = 'PENDING';
    }

    return this.findMany({ where });
  }

  async findPaginated(options: PaginationOptions & ReminderSearchOptions): Promise<PaginatedResult<Reminder>> {
    const { page, limit, ...searchOptions } = options;
    const skip = (page - 1) * limit;

    const where: Prisma.ReminderWhereInput = {};

    if (searchOptions.contactId) {
      where.contactId = searchOptions.contactId;
    }

    if (searchOptions.status) {
      where.status = searchOptions.status;
    }

    if (searchOptions.overdue) {
      where.scheduledDate = {
        lt: new Date(),
      };
      where.status = 'PENDING';
    }

    if (searchOptions.upcoming) {
      const now = new Date();
      const futureDate = new Date();
      futureDate.setDate(now.getDate() + (searchOptions.daysAhead || 7));

      where.scheduledDate = {
        gte: now,
        lte: futureDate,
      };
      where.status = 'PENDING';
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

  async completeReminder(id: string): Promise<Reminder> {
    return this.update(id, {
      status: 'COMPLETED',
      completedAt: new Date(),
    });
  }

  async skipReminder(id: string): Promise<Reminder> {
    return this.update(id, {
      status: 'SKIPPED',
      skippedAt: new Date(),
    });
  }

  async rescheduleReminder(id: string, newDate: Date): Promise<Reminder> {
    return this.update(id, {
      scheduledDate: newDate,
      status: 'PENDING',
    });
  }

  async deleteCompletedReminders(olderThanDays: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    const result = await prisma.reminder.deleteMany({
      where: {
        status: 'COMPLETED',
        completedAt: {
          lt: cutoffDate,
        },
      },
    });

    return result.count;
  }
}