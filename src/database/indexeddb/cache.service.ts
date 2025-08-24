import { getDB } from './index';
import type { Contact, ContactGroup, Note, Reminder } from '../../../generated/prisma';

export type SyncStatus = 'synced' | 'pending' | 'conflict';

export interface CachedRecord {
  syncStatus: SyncStatus;
  lastSyncAt?: string;
}

export interface SyncQueueItem {
  id: string;
  operation: 'create' | 'update' | 'delete';
  table: 'contacts' | 'contactGroups' | 'notes' | 'reminders';
  recordId: string;
  data?: Record<string, unknown>;
  timestamp: string;
  retryCount: number;
}

export class CacheService {
  private async getDatabase() {
    return getDB();
  }

  // Contact cache operations
  async cacheContact(contact: Contact & Partial<CachedRecord>): Promise<void> {
    const db = await this.getDatabase();
    const cachedContact = {
      ...contact,
      email: contact.email || undefined,
      phone: contact.phone || undefined,
      reminderFrequency: contact.reminderFrequency || undefined,
      createdAt: contact.createdAt.toISOString(),
      updatedAt: contact.updatedAt.toISOString(),
      lastContactDate: contact.lastContactDate?.toISOString(),
      syncStatus: contact.syncStatus || 'synced' as SyncStatus,
      lastSyncAt: contact.lastSyncAt || new Date().toISOString(),
    };
    await db.put('contacts', cachedContact);
  }

  async getCachedContact(id: string): Promise<(Contact & CachedRecord) | undefined> {
    const db = await this.getDatabase();
    const cached = await db.get('contacts', id);
    if (!cached) return undefined;

    return {
      ...cached,
      createdAt: new Date(cached.createdAt),
      updatedAt: new Date(cached.updatedAt),
      lastContactDate: cached.lastContactDate ? new Date(cached.lastContactDate) : undefined,
    } as Contact & CachedRecord;
  }

  async getCachedContacts(): Promise<(Contact & CachedRecord)[]> {
    const db = await this.getDatabase();
    const cached = await db.getAll('contacts');
    
    return cached.map(contact => ({
      ...contact,
      createdAt: new Date(contact.createdAt),
      updatedAt: new Date(contact.updatedAt),
      lastContactDate: contact.lastContactDate ? new Date(contact.lastContactDate) : undefined,
    })) as (Contact & CachedRecord)[];
  }

  async removeCachedContact(id: string): Promise<void> {
    const db = await this.getDatabase();
    await db.delete('contacts', id);
  }

  // Contact Group cache operations
  async cacheContactGroup(group: ContactGroup & Partial<CachedRecord>): Promise<void> {
    const db = await this.getDatabase();
    const cachedGroup = {
      ...group,
      defaultReminderFrequency: group.defaultReminderFrequency || undefined,
      createdAt: group.createdAt.toISOString(),
      updatedAt: group.updatedAt.toISOString(),
      syncStatus: group.syncStatus || 'synced' as SyncStatus,
      lastSyncAt: group.lastSyncAt || new Date().toISOString(),
    };
    await db.put('contactGroups', cachedGroup);
  }

  async getCachedContactGroup(id: string): Promise<(ContactGroup & CachedRecord) | undefined> {
    const db = await this.getDatabase();
    const cached = await db.get('contactGroups', id);
    if (!cached) return undefined;

    return {
      ...cached,
      createdAt: new Date(cached.createdAt),
      updatedAt: new Date(cached.updatedAt),
    } as ContactGroup & CachedRecord;
  }

  async getCachedContactGroups(): Promise<(ContactGroup & CachedRecord)[]> {
    const db = await this.getDatabase();
    const cached = await db.getAll('contactGroups');
    
    return cached.map(group => ({
      ...group,
      createdAt: new Date(group.createdAt),
      updatedAt: new Date(group.updatedAt),
    })) as (ContactGroup & CachedRecord)[];
  }

  // Note cache operations
  async cacheNote(note: Note & Partial<CachedRecord>): Promise<void> {
    const db = await this.getDatabase();
    const cachedNote = {
      ...note,
      createdAt: note.createdAt.toISOString(),
      updatedAt: note.updatedAt.toISOString(),
      syncStatus: note.syncStatus || 'synced' as SyncStatus,
      lastSyncAt: note.lastSyncAt || new Date().toISOString(),
    };
    await db.put('notes', cachedNote);
  }

  async getCachedNote(id: string): Promise<(Note & CachedRecord) | undefined> {
    const db = await this.getDatabase();
    const cached = await db.get('notes', id);
    if (!cached) return undefined;

    return {
      ...cached,
      createdAt: new Date(cached.createdAt),
      updatedAt: new Date(cached.updatedAt),
    } as Note & CachedRecord;
  }

  async getCachedNotesByContact(contactId: string): Promise<(Note & CachedRecord)[]> {
    const db = await this.getDatabase();
    const cached = await db.getAllFromIndex('notes', 'by-contact', contactId);
    
    return cached.map(note => ({
      ...note,
      createdAt: new Date(note.createdAt),
      updatedAt: new Date(note.updatedAt),
    })) as (Note & CachedRecord)[];
  }

  // Reminder cache operations
  async cacheReminder(reminder: Reminder & Partial<CachedRecord>): Promise<void> {
    const db = await this.getDatabase();
    const cachedReminder = {
      ...reminder,
      scheduledDate: reminder.scheduledDate.toISOString(),
      createdAt: reminder.createdAt.toISOString(),
      completedAt: reminder.completedAt?.toISOString(),
      syncStatus: reminder.syncStatus || 'synced' as SyncStatus,
      lastSyncAt: reminder.lastSyncAt || new Date().toISOString(),
    };
    await db.put('reminders', cachedReminder);
  }

  async getCachedReminder(id: string): Promise<(Reminder & CachedRecord) | undefined> {
    const db = await this.getDatabase();
    const cached = await db.get('reminders', id);
    if (!cached) return undefined;

    return {
      ...cached,
      scheduledDate: new Date(cached.scheduledDate),
      createdAt: new Date(cached.createdAt),
      completedAt: cached.completedAt ? new Date(cached.completedAt) : undefined,
    } as Reminder & CachedRecord;
  }

  async getCachedRemindersByStatus(status: string): Promise<(Reminder & CachedRecord)[]> {
    const db = await this.getDatabase();
    const cached = await db.getAllFromIndex('reminders', 'by-status', status);
    
    return cached.map(reminder => ({
      ...reminder,
      scheduledDate: new Date(reminder.scheduledDate),
      createdAt: new Date(reminder.createdAt),
      completedAt: reminder.completedAt ? new Date(reminder.completedAt) : undefined,
    })) as (Reminder & CachedRecord)[];
  }

  // Sync queue operations
  async addToSyncQueue(operation: 'create' | 'update' | 'delete', table: string, recordId: string, data?: Record<string, unknown>): Promise<void> {
    const db = await this.getDatabase();
    const queueItem = {
      id: `${table}-${recordId}-${Date.now()}`,
      operation,
      table: table as 'contacts' | 'contactGroups' | 'notes' | 'reminders',
      recordId,
      data,
      timestamp: new Date().toISOString(),
      retryCount: 0,
    };
    await db.put('syncQueue', queueItem);
  }

  async getSyncQueue(): Promise<SyncQueueItem[]> {
    const db = await this.getDatabase();
    return db.getAll('syncQueue');
  }

  async removeSyncQueueItem(id: string): Promise<void> {
    const db = await this.getDatabase();
    await db.delete('syncQueue', id);
  }

  async incrementRetryCount(id: string): Promise<void> {
    const db = await this.getDatabase();
    const item = await db.get('syncQueue', id);
    if (item) {
      item.retryCount += 1;
      await db.put('syncQueue', item);
    }
  }

  // Utility methods
  async getPendingRecords(table: 'contacts' | 'contactGroups' | 'notes' | 'reminders'): Promise<Record<string, unknown>[]> {
    const db = await this.getDatabase();
    return db.getAllFromIndex(table, 'by-sync-status', 'pending');
  }

  async markAsSynced(table: 'contacts' | 'contactGroups' | 'notes' | 'reminders', id: string): Promise<void> {
    const db = await this.getDatabase();
    const record = await db.get(table, id);
    if (record) {
      record.syncStatus = 'synced';
      record.lastSyncAt = new Date().toISOString();
      await db.put(table, record);
    }
  }

  async markAsPending(table: 'contacts' | 'contactGroups' | 'notes' | 'reminders', id: string): Promise<void> {
    const db = await this.getDatabase();
    const record = await db.get(table, id);
    if (record) {
      record.syncStatus = 'pending';
      await db.put(table, record);
    }
  }

  async clearCache(): Promise<void> {
    const db = await this.getDatabase();
    const stores = ['contacts', 'contactGroups', 'notes', 'reminders', 'syncQueue'] as const;
    
    for (const store of stores) {
      await db.clear(store);
    }
  }

  async isOnline(): Promise<boolean> {
    return navigator.onLine;
  }
}

export const cacheService = new CacheService();