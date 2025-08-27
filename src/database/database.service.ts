import { 
  ContactRepository, 
  NoteRepository, 
  ReminderRepository 
} from './repositories';
import { cacheService } from './indexeddb/cache.service';
import type { Contact, Note, Reminder } from '../../generated/prisma';

interface SyncQueueItem {
  id: string;
  operation: 'create' | 'update' | 'delete';
  table: 'contacts' | 'contactGroups' | 'notes' | 'reminders';
  recordId: string;
  data?: Record<string, unknown>;
  timestamp: string;
  retryCount: number;
}

export class DatabaseService {
  private isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
  private contactRepository: ContactRepository;
  private noteRepository: NoteRepository;
  private reminderRepository: ReminderRepository;

  constructor() {
    // Initialize repositories
    this.contactRepository = new ContactRepository();
    this.noteRepository = new NoteRepository();
    this.reminderRepository = new ReminderRepository();

    // Listen for online/offline events (only in browser environment)
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.isOnline = true;
        this.syncPendingChanges();
      });

      window.addEventListener('offline', () => {
        this.isOnline = false;
      });
    }
  }

  // Contact operations
  async createContact(data: Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>): Promise<Contact> {
    if (this.isOnline) {
      try {
        const contact = await this.contactRepository.create(data);
        await cacheService.cacheContact({ ...contact, syncStatus: 'synced' });
        return contact;
      } catch {
        // If online operation fails, fall back to offline
        return this.createContactOffline(data);
      }
    } else {
      return this.createContactOffline(data);
    }
  }

  private async createContactOffline(data: Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>): Promise<Contact> {
    const tempId = `temp_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    const contact: Contact = {
      id: tempId,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await cacheService.cacheContact({ ...contact, syncStatus: 'pending' });
    await cacheService.addToSyncQueue('create', 'contacts', tempId, data);
    
    return contact;
  }

  async getContact(id: string): Promise<Contact | null> {
    // Try cache first for better performance
    const cached = await cacheService.getCachedContact(id);
    if (cached) {
      return cached;
    }

    if (this.isOnline) {
      try {
        const contact = await this.contactRepository.findById(id);
        if (contact) {
          await cacheService.cacheContact({ ...contact, syncStatus: 'synced' });
        }
        return contact;
      } catch (error) {
        console.error('Failed to fetch contact from server:', error);
        return null;
      }
    }

    return null;
  }

  async getContacts(): Promise<Contact[]> {
    if (this.isOnline) {
      try {
        const contacts = await this.contactRepository.findMany();
        // Cache all contacts
        for (const contact of contacts) {
          await cacheService.cacheContact({ ...contact, syncStatus: 'synced' });
        }
        return contacts;
      } catch (error) {
        console.error('Failed to fetch contacts from server:', error);
        // Fall back to cached data
        return cacheService.getCachedContacts();
      }
    } else {
      return cacheService.getCachedContacts();
    }
  }

  async updateContact(id: string, data: Partial<Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>>): Promise<Contact> {
    if (this.isOnline) {
      try {
        const contact = await this.contactRepository.update(id, data);
        await cacheService.cacheContact({ ...contact, syncStatus: 'synced' });
        return contact;
      } catch {
        return this.updateContactOffline(id, data);
      }
    } else {
      return this.updateContactOffline(id, data);
    }
  }

  private async updateContactOffline(id: string, data: Partial<Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>>): Promise<Contact> {
    const cached = await cacheService.getCachedContact(id);
    if (!cached) {
      throw new Error('Contact not found in cache');
    }

    const updatedContact: Contact = {
      ...cached,
      ...data,
      updatedAt: new Date(),
    };

    await cacheService.cacheContact({ ...updatedContact, syncStatus: 'pending' });
    await cacheService.addToSyncQueue('update', 'contacts', id, data);
    
    return updatedContact;
  }

  async deleteContact(id: string): Promise<void> {
    if (this.isOnline) {
      try {
        await this.contactRepository.delete(id);
        await cacheService.removeCachedContact(id);
        return;
      } catch {
        // Queue for deletion when online
        await cacheService.addToSyncQueue('delete', 'contacts', id);
        await cacheService.removeCachedContact(id);
      }
    } else {
      await cacheService.addToSyncQueue('delete', 'contacts', id);
      await cacheService.removeCachedContact(id);
    }
  }

  // Note operations
  async createNote(data: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>): Promise<Note> {
    if (this.isOnline) {
      try {
        const note = await this.noteRepository.create(data);
        await cacheService.cacheNote({ ...note, syncStatus: 'synced' });
        return note;
      } catch {
        return this.createNoteOffline(data);
      }
    } else {
      return this.createNoteOffline(data);
    }
  }

  private async createNoteOffline(data: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>): Promise<Note> {
    const tempId = `temp_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    const note: Note = {
      id: tempId,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await cacheService.cacheNote({ ...note, syncStatus: 'pending' });
    await cacheService.addToSyncQueue('create', 'notes', tempId, data);
    
    return note;
  }

  async getNotesByContact(contactId: string): Promise<Note[]> {
    // Try cache first
    const cached = await cacheService.getCachedNotesByContact(contactId);
    
    if (this.isOnline) {
      try {
        const notes = await this.noteRepository.findByContactId(contactId);
        // Cache all notes
        for (const note of notes) {
          await cacheService.cacheNote({ ...note, syncStatus: 'synced' });
        }
        return notes;
      } catch (error) {
        console.error('Failed to fetch notes from server:', error);
        return cached;
      }
    }

    return cached;
  }

  // Reminder operations
  async createReminder(data: Omit<Reminder, 'id' | 'createdAt' | 'completedAt'>): Promise<Reminder> {
    if (this.isOnline) {
      try {
        const reminder = await this.reminderRepository.create(data);
        await cacheService.cacheReminder({ ...reminder, syncStatus: 'synced' });
        return reminder;
      } catch (error) {
        return this.createReminderOffline(data);
      }
    } else {
      return this.createReminderOffline(data);
    }
  }

  private async createReminderOffline(data: Omit<Reminder, 'id' | 'createdAt' | 'completedAt'>): Promise<Reminder> {
    const tempId = `temp_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    const reminder: Reminder = {
      id: tempId,
      ...data,
      createdAt: new Date(),
      completedAt: null,
    };

    await cacheService.cacheReminder({ ...reminder, syncStatus: 'pending' });
    await cacheService.addToSyncQueue('create', 'reminders', tempId, data);
    
    return reminder;
  }

  async getActiveReminders(): Promise<Reminder[]> {
    if (this.isOnline) {
      try {
        const reminders = await this.reminderRepository.findActiveReminders();
        // Cache all reminders
        for (const reminder of reminders) {
          await cacheService.cacheReminder({ ...reminder, syncStatus: 'synced' });
        }
        return reminders;
      } catch (error) {
        console.error('Failed to fetch reminders from server:', error);
        return cacheService.getCachedRemindersByStatus('PENDING');
      }
    } else {
      return cacheService.getCachedRemindersByStatus('PENDING');
    }
  }

  async completeReminder(id: string): Promise<Reminder> {
    if (this.isOnline) {
      try {
        const reminder = await this.reminderRepository.completeReminder(id);
        await cacheService.cacheReminder({ ...reminder, syncStatus: 'synced' });
        return reminder;
      } catch (error) {
        return this.completeReminderOffline(id);
      }
    } else {
      return this.completeReminderOffline(id);
    }
  }

  private async completeReminderOffline(id: string): Promise<Reminder> {
    const cached = await cacheService.getCachedReminder(id);
    if (!cached) {
      throw new Error('Reminder not found in cache');
    }

    const completedReminder: Reminder = {
      ...cached,
      status: 'COMPLETED',
      completedAt: new Date(),
    };

    await cacheService.cacheReminder({ ...completedReminder, syncStatus: 'pending' });
    await cacheService.addToSyncQueue('update', 'reminders', id, { 
      status: 'COMPLETED', 
      completedAt: new Date() 
    });
    
    return completedReminder;
  }

  // Sync operations
  async syncPendingChanges(): Promise<void> {
    if (!this.isOnline) {
      return;
    }

    const syncQueue = await cacheService.getSyncQueue();
    
    for (const item of syncQueue) {
      try {
        await this.processSyncItem(item);
        await cacheService.removeSyncQueueItem(item.id);
      } catch (error) {
        console.error(`Failed to sync item ${item.id}:`, error);
        await cacheService.incrementRetryCount(item.id);
        
        // Remove items that have failed too many times
        if (item.retryCount >= 3) {
          await cacheService.removeSyncQueueItem(item.id);
        }
      }
    }
  }

  private async processSyncItem(item: SyncQueueItem): Promise<void> {
    switch (item.table) {
      case 'contacts':
        await this.syncContactItem(item);
        break;
      case 'notes':
        await this.syncNoteItem(item);
        break;
      case 'reminders':
        await this.syncReminderItem(item);
        break;
      default:
        throw new Error(`Unknown table: ${item.table}`);
    }
  }

  private async syncContactItem(item: SyncQueueItem): Promise<void> {
    switch (item.operation) {
      case 'create': {
        const newContact = await this.contactRepository.create(item.data);
        // Update cache with real ID
        await cacheService.removeCachedContact(item.recordId);
        await cacheService.cacheContact({ ...newContact, syncStatus: 'synced' });
        break;
      }
      case 'update': {
        const updatedContact = await this.contactRepository.update(item.recordId, item.data);
        await cacheService.cacheContact({ ...updatedContact, syncStatus: 'synced' });
        break;
      }
      case 'delete':
        await this.contactRepository.delete(item.recordId);
        break;
    }
  }

  private async syncNoteItem(item: SyncQueueItem): Promise<void> {
    switch (item.operation) {
      case 'create': {
        const newNote = await this.noteRepository.create(item.data);
        await cacheService.cacheNote({ ...newNote, syncStatus: 'synced' });
        break;
      }
      case 'update': {
        const updatedNote = await this.noteRepository.update(item.recordId, item.data);
        await cacheService.cacheNote({ ...updatedNote, syncStatus: 'synced' });
        break;
      }
      case 'delete':
        await this.noteRepository.delete(item.recordId);
        break;
    }
  }

  private async syncReminderItem(item: SyncQueueItem): Promise<void> {
    switch (item.operation) {
      case 'create': {
        const newReminder = await this.reminderRepository.create(item.data);
        await cacheService.cacheReminder({ ...newReminder, syncStatus: 'synced' });
        break;
      }
      case 'update': {
        const updatedReminder = await this.reminderRepository.update(item.recordId, item.data);
        await cacheService.cacheReminder({ ...updatedReminder, syncStatus: 'synced' });
        break;
      }
      case 'delete':
        await this.reminderRepository.delete(item.recordId);
        break;
    }
  }

  // Utility methods
  async clearAllData(): Promise<void> {
    await cacheService.clearCache();
    // Note: In a real app, you might want to clear server data too
  }

  async getConnectionStatus(): Promise<boolean> {
    return this.isOnline;
  }

  async getPendingSyncCount(): Promise<number> {
    const queue = await cacheService.getSyncQueue();
    return queue.length;
  }
}

export const databaseService = new DatabaseService();