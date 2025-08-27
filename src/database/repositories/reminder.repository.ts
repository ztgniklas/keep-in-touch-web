import { Reminder } from '../../../generated/prisma';
import { getDB } from '../indexeddb';
import { BaseRepository, FindManyOptions, PaginatedResult, PaginationOptions } from './base.repository';
import { v4 as uuidv4 } from 'uuid';

export type CreateReminderInput = Omit<Reminder, 'id' | 'createdAt' | 'completedAt'>;
export type UpdateReminderInput = Partial<Omit<Reminder, 'id' | 'createdAt' | 'contactId'>> & {
  skippedAt?: Date;
};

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
    const db = await getDB();
    const reminder: Reminder = {
      id: uuidv4(),
      ...data,
      createdAt: new Date(),
      completedAt: null,
    };
    
    await db.put('reminders', reminder);
    return reminder;
  }

  async findById(id: string): Promise<Reminder | null> {
    const db = await getDB();
    const reminder = await db.get('reminders', id);
    return reminder || null;
  }

  async findMany(options: FindManyOptions = {}): Promise<Reminder[]> {
    const db = await getDB();
    let reminders = await db.getAll('reminders');
    
    // Apply where filter if provided
    if (options.where) {
      reminders = reminders.filter(reminder => {
        return Object.entries(options.where!).every(([key, value]) => {
          if (typeof value === 'object' && value !== null) {
            if ('lt' in value) {
              return new Date(reminder[key as keyof Reminder] as string) < new Date(value.lt);
            }
            if ('gte' in value) {
              return new Date(reminder[key as keyof Reminder] as string) >= new Date(value.gte);
            }
            if ('lte' in value) {
              return new Date(reminder[key as keyof Reminder] as string) <= new Date(value.lte);
            }
          }
          return reminder[key as keyof Reminder] === value;
        });
      });
    }
    
    // Apply ordering
    if (options.orderBy) {
      const [field, direction] = Object.entries(options.orderBy)[0];
      reminders.sort((a, b) => {
        const aVal = a[field as keyof Reminder];
        const bVal = b[field as keyof Reminder];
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
      reminders = reminders.slice(start, end);
    }
    
    return reminders;
  }

  async update(id: string, data: UpdateReminderInput): Promise<Reminder> {
    const db = await getDB();
    const existingReminder = await db.get('reminders', id);
    
    if (!existingReminder) {
      throw new Error(`Reminder with id ${id} not found`);
    }
    
    const updatedReminder: Reminder = {
      ...existingReminder,
      ...data,
    };
    
    await db.put('reminders', updatedReminder);
    return updatedReminder;
  }

  async delete(id: string): Promise<void> {
    const db = await getDB();
    await db.delete('reminders', id);
  }

  async count(where?: Record<string, unknown>): Promise<number> {
    const reminders = await this.findMany({ where });
    return reminders.length;
  }

  async findByContactId(contactId: string, status?: ReminderStatus): Promise<Reminder[]> {
    const where: Record<string, unknown> = { contactId };
    
    if (status) {
      where.status = status;
    }

    return this.findMany({ where });
  }

  async findNextReminderForContact(contactId: string): Promise<Reminder | null> {
    const db = await getDB();
    const reminders = await db.getAll('reminders');
    
    const pendingReminders = reminders
      .filter(reminder => 
        reminder.contactId === contactId && 
        reminder.status === 'PENDING'
      )
      .sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime());
    
    return pendingReminders[0] || null;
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
    const where: Record<string, unknown> = {};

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

    const where: Record<string, unknown> = {};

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

    const db = await getDB();
    const reminders = await db.getAll('reminders');
    
    const toDelete = reminders.filter(reminder => 
      reminder.status === 'COMPLETED' && 
      reminder.completedAt && 
      new Date(reminder.completedAt) < cutoffDate
    );

    for (const reminder of toDelete) {
      await db.delete('reminders', reminder.id);
    }

    return toDelete.length;
  }
}