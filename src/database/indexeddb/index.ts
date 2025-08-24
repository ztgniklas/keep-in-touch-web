import { openDB, DBSchema, IDBPDatabase } from 'idb';

// Define the database schema
interface KeepInTouchDB extends DBSchema {
  contacts: {
    key: string;
    value: {
      id: string;
      name: string;
      email?: string;
      phone?: string;
      reminderFrequency?: string;
      lastContactDate?: string;
      createdAt: string;
      updatedAt: string;
      syncStatus: 'synced' | 'pending' | 'conflict';
      lastSyncAt?: string;
    };
    indexes: { 'by-name': string; 'by-sync-status': string };
  };
  contactGroups: {
    key: string;
    value: {
      id: string;
      name: string;
      color: string;
      defaultReminderFrequency?: string;
      createdAt: string;
      updatedAt: string;
      syncStatus: 'synced' | 'pending' | 'conflict';
      lastSyncAt?: string;
    };
    indexes: { 'by-name': string; 'by-sync-status': string };
  };
  notes: {
    key: string;
    value: {
      id: string;
      contactId: string;
      content: string;
      createdAt: string;
      updatedAt: string;
      syncStatus: 'synced' | 'pending' | 'conflict';
      lastSyncAt?: string;
    };
    indexes: { 'by-contact': string; 'by-sync-status': string };
  };
  reminders: {
    key: string;
    value: {
      id: string;
      contactId: string;
      scheduledDate: string;
      frequency: string;
      status: string;
      createdAt: string;
      completedAt?: string;
      syncStatus: 'synced' | 'pending' | 'conflict';
      lastSyncAt?: string;
    };
    indexes: { 'by-contact': string; 'by-status': string; 'by-sync-status': string; 'by-scheduled-date': string };
  };
  syncQueue: {
    key: string;
    value: {
      id: string;
      operation: 'create' | 'update' | 'delete';
      table: 'contacts' | 'contactGroups' | 'notes' | 'reminders';
      recordId: string;
      data?: Record<string, unknown>;
      timestamp: string;
      retryCount: number;
    };
    indexes: { 'by-timestamp': string; 'by-table': string };
  };
}

const DB_NAME = 'KeepInTouchDB';
const DB_VERSION = 1;

let dbInstance: IDBPDatabase<KeepInTouchDB> | null = null;

export async function initDB(): Promise<IDBPDatabase<KeepInTouchDB>> {
  if (dbInstance) {
    return dbInstance;
  }

  dbInstance = await openDB<KeepInTouchDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // Contacts store
      if (!db.objectStoreNames.contains('contacts')) {
        const contactsStore = db.createObjectStore('contacts', { keyPath: 'id' });
        contactsStore.createIndex('by-name', 'name');
        contactsStore.createIndex('by-sync-status', 'syncStatus');
      }

      // Contact Groups store
      if (!db.objectStoreNames.contains('contactGroups')) {
        const groupsStore = db.createObjectStore('contactGroups', { keyPath: 'id' });
        groupsStore.createIndex('by-name', 'name');
        groupsStore.createIndex('by-sync-status', 'syncStatus');
      }

      // Notes store
      if (!db.objectStoreNames.contains('notes')) {
        const notesStore = db.createObjectStore('notes', { keyPath: 'id' });
        notesStore.createIndex('by-contact', 'contactId');
        notesStore.createIndex('by-sync-status', 'syncStatus');
      }

      // Reminders store
      if (!db.objectStoreNames.contains('reminders')) {
        const remindersStore = db.createObjectStore('reminders', { keyPath: 'id' });
        remindersStore.createIndex('by-contact', 'contactId');
        remindersStore.createIndex('by-status', 'status');
        remindersStore.createIndex('by-sync-status', 'syncStatus');
        remindersStore.createIndex('by-scheduled-date', 'scheduledDate');
      }

      // Sync Queue store
      if (!db.objectStoreNames.contains('syncQueue')) {
        const syncStore = db.createObjectStore('syncQueue', { keyPath: 'id' });
        syncStore.createIndex('by-timestamp', 'timestamp');
        syncStore.createIndex('by-table', 'table');
      }
    },
  });

  return dbInstance;
}

export async function getDB(): Promise<IDBPDatabase<KeepInTouchDB>> {
  if (!dbInstance) {
    return initDB();
  }
  return dbInstance;
}

export async function closeDB(): Promise<void> {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}