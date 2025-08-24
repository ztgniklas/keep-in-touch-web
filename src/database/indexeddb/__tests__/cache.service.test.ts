import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import 'fake-indexeddb/auto';
import { CacheService } from '../cache.service';
import { initDB, closeDB } from '../index';

describe('CacheService', () => {
  let cacheService: CacheService;

  beforeEach(async () => {
    cacheService = new CacheService();
    // Initialize the database for each test
    await initDB();
    // Clear all data before each test
    await cacheService.clearCache();
  });

  afterEach(async () => {
    await closeDB();
    vi.clearAllMocks();
  });

  describe('Contact caching', () => {
    it('should cache and retrieve a contact', async () => {
      const contact = {
        id: 'contact1',
        name: 'John Doe',
        email: 'john@example.com',
        phone: '+1234567890',
        reminderFrequency: null,
        lastContactDate: new Date('2023-01-01'),
        createdAt: new Date('2023-01-01'),
        updatedAt: new Date('2023-01-01'),
        syncStatus: 'synced' as const,
      };

      await cacheService.cacheContact(contact);
      const retrieved = await cacheService.getCachedContact('contact1');

      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe('contact1');
      expect(retrieved?.name).toBe('John Doe');
      expect(retrieved?.email).toBe('john@example.com');
      expect(retrieved?.syncStatus).toBe('synced');
    });

    it('should return undefined for non-existent contact', async () => {
      const retrieved = await cacheService.getCachedContact('nonexistent');
      expect(retrieved).toBeUndefined();
    });

    it('should cache multiple contacts and retrieve all', async () => {
      const contacts = [
        {
          id: 'contact1',
          name: 'John Doe',
          email: 'john@example.com',
          phone: null,
          reminderFrequency: null,
          lastContactDate: null,
          createdAt: new Date('2023-01-01'),
          updatedAt: new Date('2023-01-01'),
          syncStatus: 'synced' as const,
        },
        {
          id: 'contact2',
          name: 'Jane Smith',
          email: 'jane@example.com',
          phone: null,
          reminderFrequency: null,
          lastContactDate: null,
          createdAt: new Date('2023-01-02'),
          updatedAt: new Date('2023-01-02'),
          syncStatus: 'pending' as const,
        },
      ];

      for (const contact of contacts) {
        await cacheService.cacheContact(contact);
      }

      const retrieved = await cacheService.getCachedContacts();

      expect(retrieved).toHaveLength(2);
      expect(retrieved.map(c => c.id)).toContain('contact1');
      expect(retrieved.map(c => c.id)).toContain('contact2');
    });

    it('should remove cached contact', async () => {
      const contact = {
        id: 'contact1',
        name: 'John Doe',
        email: 'john@example.com',
        phone: null,
        reminderFrequency: null,
        lastContactDate: null,
        createdAt: new Date('2023-01-01'),
        updatedAt: new Date('2023-01-01'),
        syncStatus: 'synced' as const,
      };

      await cacheService.cacheContact(contact);
      let retrieved = await cacheService.getCachedContact('contact1');
      expect(retrieved).toBeDefined();

      await cacheService.removeCachedContact('contact1');
      retrieved = await cacheService.getCachedContact('contact1');
      expect(retrieved).toBeUndefined();
    });
  });

  describe('Note caching', () => {
    it('should cache and retrieve notes by contact', async () => {
      const notes = [
        {
          id: 'note1',
          contactId: 'contact1',
          content: 'First note',
          createdAt: new Date('2023-01-01'),
          updatedAt: new Date('2023-01-01'),
          syncStatus: 'synced' as const,
        },
        {
          id: 'note2',
          contactId: 'contact1',
          content: 'Second note',
          createdAt: new Date('2023-01-02'),
          updatedAt: new Date('2023-01-02'),
          syncStatus: 'pending' as const,
        },
      ];

      for (const note of notes) {
        await cacheService.cacheNote(note);
      }

      const retrieved = await cacheService.getCachedNotesByContact('contact1');

      expect(retrieved).toHaveLength(2);
      expect(retrieved.map(n => n.content)).toContain('First note');
      expect(retrieved.map(n => n.content)).toContain('Second note');
    });
  });

  describe('Reminder caching', () => {
    it('should cache and retrieve reminders by status', async () => {
      const reminders = [
        {
          id: 'reminder1',
          contactId: 'contact1',
          scheduledDate: new Date('2023-12-01'),
          frequency: 'monthly',
          status: 'PENDING',
          createdAt: new Date('2023-01-01'),
          completedAt: null,
          syncStatus: 'synced' as const,
        },
        {
          id: 'reminder2',
          contactId: 'contact2',
          scheduledDate: new Date('2023-12-02'),
          frequency: 'weekly',
          status: 'COMPLETED',
          createdAt: new Date('2023-01-02'),
          completedAt: new Date('2023-01-03'),
          syncStatus: 'synced' as const,
        },
      ];

      for (const reminder of reminders) {
        await cacheService.cacheReminder(reminder);
      }

      const pendingReminders = await cacheService.getCachedRemindersByStatus('PENDING');
      const completedReminders = await cacheService.getCachedRemindersByStatus('COMPLETED');

      expect(pendingReminders).toHaveLength(1);
      expect(pendingReminders[0].id).toBe('reminder1');
      expect(completedReminders).toHaveLength(1);
      expect(completedReminders[0].id).toBe('reminder2');
    });
  });

  describe('Sync queue operations', () => {
    it('should add and retrieve sync queue items', async () => {
      await cacheService.addToSyncQueue('create', 'contacts', 'contact1', { name: 'John Doe' });
      await cacheService.addToSyncQueue('update', 'notes', 'note1', { content: 'Updated note' });

      const queue = await cacheService.getSyncQueue();

      expect(queue).toHaveLength(2);
      expect(queue.some(item => item.operation === 'create' && item.table === 'contacts')).toBe(true);
      expect(queue.some(item => item.operation === 'update' && item.table === 'notes')).toBe(true);
    });

    it('should remove sync queue items', async () => {
      await cacheService.addToSyncQueue('create', 'contacts', 'contact1', { name: 'John Doe' });
      
      let queue = await cacheService.getSyncQueue();
      expect(queue).toHaveLength(1);
      
      const itemId = queue[0].id;
      await cacheService.removeSyncQueueItem(itemId);
      
      queue = await cacheService.getSyncQueue();
      expect(queue).toHaveLength(0);
    });
  });

  describe('Sync status operations', () => {
    it('should mark records as synced', async () => {
      const contact = {
        id: 'contact1',
        name: 'John Doe',
        email: 'john@example.com',
        phone: null,
        reminderFrequency: null,
        lastContactDate: null,
        createdAt: new Date('2023-01-01'),
        updatedAt: new Date('2023-01-01'),
        syncStatus: 'pending' as const,
      };

      await cacheService.cacheContact(contact);
      await cacheService.markAsSynced('contacts', 'contact1');

      const retrieved = await cacheService.getCachedContact('contact1');
      expect(retrieved?.syncStatus).toBe('synced');
      expect(retrieved?.lastSyncAt).toBeDefined();
    });

    it('should mark records as pending', async () => {
      const contact = {
        id: 'contact1',
        name: 'John Doe',
        email: 'john@example.com',
        phone: null,
        reminderFrequency: null,
        lastContactDate: null,
        createdAt: new Date('2023-01-01'),
        updatedAt: new Date('2023-01-01'),
        syncStatus: 'synced' as const,
      };

      await cacheService.cacheContact(contact);
      await cacheService.markAsPending('contacts', 'contact1');

      const retrieved = await cacheService.getCachedContact('contact1');
      expect(retrieved?.syncStatus).toBe('pending');
    });
  });

  describe('Utility methods', () => {
    it('should clear all cache', async () => {
      // Add some data
      await cacheService.cacheContact({
        id: 'contact1',
        name: 'John Doe',
        email: 'john@example.com',
        phone: null,
        reminderFrequency: null,
        lastContactDate: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        syncStatus: 'synced',
      });

      await cacheService.addToSyncQueue('create', 'contacts', 'contact1', {});

      // Verify data exists
      let contacts = await cacheService.getCachedContacts();
      let queue = await cacheService.getSyncQueue();
      expect(contacts).toHaveLength(1);
      expect(queue).toHaveLength(1);

      // Clear cache
      await cacheService.clearCache();

      // Verify data is cleared
      contacts = await cacheService.getCachedContacts();
      queue = await cacheService.getSyncQueue();
      expect(contacts).toHaveLength(0);
      expect(queue).toHaveLength(0);
    });

    it('should check online status', async () => {
      // Mock navigator.onLine
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: true,
      });

      const isOnline = await cacheService.isOnline();
      expect(isOnline).toBe(true);

      // Test offline
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: false,
      });

      const isOffline = await cacheService.isOnline();
      expect(isOffline).toBe(false);
    });
  });
});