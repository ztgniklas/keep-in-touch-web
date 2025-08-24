import { Contact } from '../../../generated/prisma';
import { getDB } from '../indexeddb';
import { BaseRepository, FindManyOptions, PaginatedResult, PaginationOptions } from './base.repository';
import { v4 as uuidv4 } from 'uuid';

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
    const db = await getDB();
    const now = new Date();
    const contact = {
      id: uuidv4(),
      ...data,
      createdAt: now,
      updatedAt: now,
    };

    // Store in IndexedDB
    await db.put('contacts', {
      ...contact,
      email: contact.email || undefined,
      phone: contact.phone || undefined,
      reminderFrequency: contact.reminderFrequency || undefined,
      createdAt: contact.createdAt.toISOString(),
      updatedAt: contact.updatedAt.toISOString(),
      lastContactDate: contact.lastContactDate?.toISOString(),
      syncStatus: 'synced',
      lastSyncAt: now.toISOString(),
    });

    return {
      ...contact,
      groups: [], // Initialize empty groups array
      notes: [], // Initialize empty notes array
    } as Contact;
  }

  async findById(id: string): Promise<Contact | null> {
    const db = await getDB();
    const cached = await db.get('contacts', id);
    if (!cached) return null;

    return {
      ...cached,
      groups: [], // TODO: Load actual groups
      notes: [], // TODO: Load actual notes
      createdAt: new Date(cached.createdAt),
      updatedAt: new Date(cached.updatedAt),
      lastContactDate: cached.lastContactDate ? new Date(cached.lastContactDate) : null,
    } as Contact;
  }

  async findMany(options: FindManyOptions = {}): Promise<Contact[]> {
    const db = await getDB();
    const cached = await db.getAll('contacts');
    
    let contacts = cached.map(contact => ({
      ...contact,
      groups: [], // TODO: Load actual groups
      notes: [], // TODO: Load actual notes
      createdAt: new Date(contact.createdAt),
      updatedAt: new Date(contact.updatedAt),
      lastContactDate: contact.lastContactDate ? new Date(contact.lastContactDate) : null,
    })) as Contact[];

    // Apply basic filtering and sorting
    if (options.orderBy?.name) {
      contacts.sort((a, b) => {
        const order = options.orderBy?.name === 'asc' ? 1 : -1;
        return a.name.localeCompare(b.name) * order;
      });
    }

    if (options.skip) {
      contacts = contacts.slice(options.skip);
    }

    if (options.take) {
      contacts = contacts.slice(0, options.take);
    }

    return contacts;
  }

  async update(id: string, data: UpdateContactInput): Promise<Contact> {
    const db = await getDB();
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error('Contact not found');
    }

    const updatedContact: Contact = {
      ...existing,
      ...data,
      updatedAt: new Date(),
    };

    // Store in IndexedDB
    await db.put('contacts', {
      ...updatedContact,
      email: updatedContact.email || undefined,
      phone: updatedContact.phone || undefined,
      reminderFrequency: updatedContact.reminderFrequency || undefined,
      createdAt: updatedContact.createdAt.toISOString(),
      updatedAt: updatedContact.updatedAt.toISOString(),
      lastContactDate: updatedContact.lastContactDate?.toISOString(),
      syncStatus: 'synced',
      lastSyncAt: new Date().toISOString(),
    });

    return updatedContact;
  }

  async delete(id: string): Promise<void> {
    const db = await getDB();
    await db.delete('contacts', id);
  }

  async count(): Promise<number> {
    const db = await getDB();
    const contacts = await db.getAll('contacts');
    return contacts.length;
  }

  async search(options: ContactSearchOptions): Promise<Contact[]> {
    const db = await getDB();
    const cached = await db.getAll('contacts');
    
    let contacts = cached.map(contact => ({
      ...contact,
      groups: [], // TODO: Load actual groups
      notes: [], // TODO: Load actual notes
      createdAt: new Date(contact.createdAt),
      updatedAt: new Date(contact.updatedAt),
      lastContactDate: contact.lastContactDate ? new Date(contact.lastContactDate) : null,
    })) as Contact[];

    // Apply search filter
    if (options.query) {
      const query = options.query.toLowerCase();
      contacts = contacts.filter(contact =>
        contact.name.toLowerCase().includes(query) ||
        contact.email?.toLowerCase().includes(query) ||
        contact.phone?.toLowerCase().includes(query)
      );
    }

    return contacts;
  }

  async findPaginated(options: PaginationOptions & ContactSearchOptions): Promise<PaginatedResult<Contact>> {
    const { page, limit, ...searchOptions } = options;
    const skip = (page - 1) * limit;

    // Get all contacts and apply search
    let contacts = await this.search(searchOptions);
    const total = contacts.length;

    // Apply pagination
    const data = contacts.slice(skip, skip + limit);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findByGroupId(_groupId: string): Promise<Contact[]> {
    // For now, return all contacts since we don't have group relationships implemented yet
    return this.findMany();
  }

  async updateLastContactDate(id: string, date: Date = new Date()): Promise<Contact> {
    return this.update(id, { lastContactDate: date });
  }
}