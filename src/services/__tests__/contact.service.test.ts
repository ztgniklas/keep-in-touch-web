import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { ReminderFrequency } from '../../types/models';
import type { Contact } from '../../../generated/prisma';
import type { CreateContactRequest, UpdateContactRequest } from '../../types/api';

// Mock the dependencies before importing
vi.mock('../../database/repositories/contact.repository', () => ({
  ContactRepository: vi.fn().mockImplementation(() => ({
    create: vi.fn(),
    findById: vi.fn(),
    findMany: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    count: vi.fn(),
    search: vi.fn(),
    findPaginated: vi.fn(),
    findByGroupId: vi.fn(),
    updateLastContactDate: vi.fn(),
  })),
}));

vi.mock('../../database/repositories/contact-group.repository', () => ({
  ContactGroupRepository: vi.fn().mockImplementation(() => ({
    create: vi.fn(),
    findById: vi.fn(),
    findMany: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    addContactToGroup: vi.fn(),
    removeContactFromGroup: vi.fn(),
    getContactGroups: vi.fn(),
  })),
}));

vi.mock('../../database/indexeddb/cache.service', () => ({
  CacheService: vi.fn().mockImplementation(() => ({
    cacheContact: vi.fn(),
    getCachedContact: vi.fn(),
    getCachedContacts: vi.fn(),
    removeCachedContact: vi.fn(),
    cacheContactGroup: vi.fn(),
    getCachedContactGroup: vi.fn(),
    getCachedContactGroups: vi.fn(),
    cacheNote: vi.fn(),
    getCachedNote: vi.fn(),
    getCachedNotesByContact: vi.fn(),
    cacheReminder: vi.fn(),
    getCachedReminder: vi.fn(),
    getCachedRemindersByStatus: vi.fn(),
    addToSyncQueue: vi.fn(),
    getSyncQueue: vi.fn(),
    removeSyncQueueItem: vi.fn(),
    incrementRetryCount: vi.fn(),
    getPendingRecords: vi.fn(),
    markAsSynced: vi.fn(),
    markAsPending: vi.fn(),
    clearCache: vi.fn(),
    isOnline: vi.fn(),
  })),
}));

vi.mock('uuid', () => ({
  v4: () => 'test-uuid-123',
}));

describe('ContactService', () => {
  let contactService: any;
  let mockContactRepository: any;
  let mockContactGroupRepository: any;
  let mockCacheService: any;

  const mockContact: Contact = {
    id: 'test-uuid-123',
    name: 'John Doe',
    email: 'john@example.com',
    phone: '+1234567890',
    reminderFrequency: 'WEEKLY',
    lastContactDate: new Date('2024-01-01'),
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    
    const { ContactRepository } = await import('../../database/repositories/contact.repository');
    const { ContactGroupRepository } = await import('../../database/repositories/contact-group.repository');
    const { CacheService } = await import('../../database/indexeddb/cache.service');
    const { ContactService } = await import('../contact.service');
    
    mockContactRepository = new (ContactRepository as any)();
    mockContactGroupRepository = new (ContactGroupRepository as any)();
    mockCacheService = new (CacheService as any)();
    
    contactService = new ContactService();
    
    // Access private properties for testing
    (contactService as any).contactRepository = mockContactRepository;
    (contactService as any).contactGroupRepository = mockContactGroupRepository;
    (contactService as any).cacheService = mockCacheService;
  });

  describe('createContact', () => {
    it('should create a contact successfully', async () => {
      const createRequest: CreateContactRequest = {
        name: 'John Doe',
        email: 'john@example.com',
        phone: '+1234567890',
        reminderFrequency: ReminderFrequency.WEEKLY,
      };

      (mockContactRepository.create as Mock).mockResolvedValue(mockContact);
      (mockCacheService.cacheContact as Mock).mockResolvedValue(undefined);

      const result = await contactService.createContact(createRequest);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockContact);
      expect(result.message).toBe('Contact created successfully');
      expect(mockContactRepository.create).toHaveBeenCalledWith({
        id: 'test-uuid-123',
        name: 'John Doe',
        email: 'john@example.com',
        phone: '+1234567890',
        reminderFrequency: ReminderFrequency.WEEKLY,
        lastContactDate: null,
      });
      expect(mockCacheService.cacheContact).toHaveBeenCalledWith(mockContact);
    });

    it('should fail when name is empty', async () => {
      const createRequest: CreateContactRequest = {
        name: '',
      };

      const result = await contactService.createContact(createRequest);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Contact name is required');
      expect(mockContactRepository.create).not.toHaveBeenCalled();
    });

    it('should handle repository errors', async () => {
      const createRequest: CreateContactRequest = {
        name: 'John Doe',
      };

      (mockContactRepository.create as Mock).mockRejectedValue(new Error('Database error'));

      const result = await contactService.createContact(createRequest);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Database error');
    });

    it('should trim whitespace from contact fields', async () => {
      const createRequest: CreateContactRequest = {
        name: '  John Doe  ',
        email: '  john@example.com  ',
        phone: '  +1234567890  ',
      };

      (mockContactRepository.create as Mock).mockResolvedValue(mockContact);
      (mockCacheService.cacheContact as Mock).mockResolvedValue(undefined);

      await contactService.createContact(createRequest);

      expect(mockContactRepository.create).toHaveBeenCalledWith({
        id: 'test-uuid-123',
        name: 'John Doe',
        email: 'john@example.com',
        phone: '+1234567890',
        reminderFrequency: null,
        lastContactDate: null,
      });
    });
  });

  describe('updateContact', () => {
    it('should update a contact successfully', async () => {
      const updateRequest: UpdateContactRequest = {
        name: 'Jane Doe',
        email: 'jane@example.com',
      };

      const updatedContact = { ...mockContact, name: 'Jane Doe', email: 'jane@example.com' };

      (mockContactRepository.findById as Mock).mockResolvedValue(mockContact);
      (mockContactRepository.update as Mock).mockResolvedValue(updatedContact);
      (mockCacheService.cacheContact as Mock).mockResolvedValue(undefined);

      const result = await contactService.updateContact('test-uuid-123', updateRequest);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(updatedContact);
      expect(result.message).toBe('Contact updated successfully');
      expect(mockContactRepository.update).toHaveBeenCalledWith('test-uuid-123', {
        name: 'Jane Doe',
        email: 'jane@example.com',
      });
      expect(mockCacheService.cacheContact).toHaveBeenCalledWith(updatedContact);
    });

    it('should fail when contact does not exist', async () => {
      (mockContactRepository.findById as Mock).mockResolvedValue(null);

      const result = await contactService.updateContact('nonexistent-id', { name: 'Jane Doe' });

      expect(result.success).toBe(false);
      expect(result.message).toBe('Contact not found');
      expect(mockContactRepository.update).not.toHaveBeenCalled();
    });

    it('should fail when name is empty', async () => {
      (mockContactRepository.findById as Mock).mockResolvedValue(mockContact);

      const result = await contactService.updateContact('test-uuid-123', { name: '' });

      expect(result.success).toBe(false);
      expect(result.message).toBe('Contact name cannot be empty');
      expect(mockContactRepository.update).not.toHaveBeenCalled();
    });

    it('should handle repository errors', async () => {
      (mockContactRepository.findById as Mock).mockResolvedValue(mockContact);
      (mockContactRepository.update as Mock).mockRejectedValue(new Error('Database error'));

      const result = await contactService.updateContact('test-uuid-123', { name: 'Jane Doe' });

      expect(result.success).toBe(false);
      expect(result.message).toBe('Database error');
    });
  });

  describe('deleteContact', () => {
    it('should delete a contact successfully', async () => {
      (mockContactRepository.findById as Mock).mockResolvedValue(mockContact);
      (mockContactRepository.delete as Mock).mockResolvedValue(undefined);
      (mockCacheService.removeCachedContact as Mock).mockResolvedValue(undefined);

      const result = await contactService.deleteContact('test-uuid-123');

      expect(result.success).toBe(true);
      expect(result.message).toBe('Contact deleted successfully');
      expect(mockContactRepository.delete).toHaveBeenCalledWith('test-uuid-123');
      expect(mockCacheService.removeCachedContact).toHaveBeenCalledWith('test-uuid-123');
    });

    it('should fail when contact does not exist', async () => {
      (mockContactRepository.findById as Mock).mockResolvedValue(null);

      const result = await contactService.deleteContact('nonexistent-id');

      expect(result.success).toBe(false);
      expect(result.message).toBe('Contact not found');
      expect(mockContactRepository.delete).not.toHaveBeenCalled();
    });

    it('should handle repository errors', async () => {
      (mockContactRepository.findById as Mock).mockResolvedValue(mockContact);
      (mockContactRepository.delete as Mock).mockRejectedValue(new Error('Database error'));

      const result = await contactService.deleteContact('test-uuid-123');

      expect(result.success).toBe(false);
      expect(result.message).toBe('Database error');
    });
  });

  describe('getContact', () => {
    it('should get contact from cache if available', async () => {
      (mockCacheService.getCachedContact as Mock).mockResolvedValue(mockContact);

      const result = await contactService.getContact('test-uuid-123');

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockContact);
      expect(result.message).toBe('Contact retrieved successfully');
      expect(mockCacheService.getCachedContact).toHaveBeenCalledWith('test-uuid-123');
      expect(mockContactRepository.findById).not.toHaveBeenCalled();
    });

    it('should get contact from database if not in cache', async () => {
      (mockCacheService.getCachedContact as Mock).mockResolvedValue(null);
      (mockContactRepository.findById as Mock).mockResolvedValue(mockContact);
      (mockCacheService.cacheContact as Mock).mockResolvedValue(undefined);

      const result = await contactService.getContact('test-uuid-123');

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockContact);
      expect(result.message).toBe('Contact retrieved successfully');
      expect(mockContactRepository.findById).toHaveBeenCalledWith('test-uuid-123');
      expect(mockCacheService.cacheContact).toHaveBeenCalledWith(mockContact);
    });

    it('should fail when contact does not exist', async () => {
      (mockCacheService.getCachedContact as Mock).mockResolvedValue(null);
      (mockContactRepository.findById as Mock).mockResolvedValue(null);

      const result = await contactService.getContact('nonexistent-id');

      expect(result.success).toBe(false);
      expect(result.message).toBe('Contact not found');
    });

    it('should handle repository errors', async () => {
      (mockCacheService.getCachedContact as Mock).mockResolvedValue(null);
      (mockContactRepository.findById as Mock).mockRejectedValue(new Error('Database error'));

      const result = await contactService.getContact('test-uuid-123');

      expect(result.success).toBe(false);
      expect(result.message).toBe('Database error');
    });
  });

  describe('searchContacts', () => {
    it('should search contacts successfully', async () => {
      const searchQuery = {
        query: 'John',
        limit: 10,
        offset: 0,
      };

      const paginatedResult = {
        data: [mockContact],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      (mockContactRepository.findPaginated as Mock).mockResolvedValue(paginatedResult);

      const result = await contactService.searchContacts(searchQuery);

      expect(result.success).toBe(true);
      expect(result.data).toEqual([mockContact]);
      expect(result.pagination).toEqual({
        total: 1,
        limit: 10,
        offset: 0,
        hasMore: false,
      });
      expect(mockContactRepository.findPaginated).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        query: 'John',
        groupIds: undefined,
        includeNotes: true,
        includeGroups: true,
      });
    });

    it('should handle repository errors', async () => {
      (mockContactRepository.findPaginated as Mock).mockRejectedValue(new Error('Database error'));

      const result = await contactService.searchContacts({ query: 'John' });

      expect(result.success).toBe(false);
      expect(result.message).toBe('Database error');
      expect(result.data).toEqual([]);
    });
  });

  describe('getContactsByGroup', () => {
    it('should get contacts by group successfully', async () => {
      (mockContactRepository.findByGroupId as Mock).mockResolvedValue([mockContact]);

      const result = await contactService.getContactsByGroup('group-id');

      expect(result.success).toBe(true);
      expect(result.data).toEqual([mockContact]);
      expect(result.message).toBe('Contacts retrieved successfully');
      expect(mockContactRepository.findByGroupId).toHaveBeenCalledWith('group-id');
    });

    it('should handle repository errors', async () => {
      (mockContactRepository.findByGroupId as Mock).mockRejectedValue(new Error('Database error'));

      const result = await contactService.getContactsByGroup('group-id');

      expect(result.success).toBe(false);
      expect(result.message).toBe('Database error');
      expect(result.data).toEqual([]);
    });
  });

  describe('getAllContacts', () => {
    it('should get all contacts successfully', async () => {
      (mockContactRepository.findMany as Mock).mockResolvedValue([mockContact]);

      const result = await contactService.getAllContacts();

      expect(result.success).toBe(true);
      expect(result.data).toEqual([mockContact]);
      expect(result.message).toBe('All contacts retrieved successfully');
      expect(mockContactRepository.findMany).toHaveBeenCalledWith({
        orderBy: { name: 'asc' },
        include: {
          contactGroups: {
            include: { group: true },
          },
        },
      });
    });

    it('should handle repository errors', async () => {
      (mockContactRepository.findMany as Mock).mockRejectedValue(new Error('Database error'));

      const result = await contactService.getAllContacts();

      expect(result.success).toBe(false);
      expect(result.message).toBe('Database error');
      expect(result.data).toEqual([]);
    });
  });

  describe('updateLastContactDate', () => {
    it('should update last contact date successfully', async () => {
      const testDate = new Date('2024-02-01');
      const updatedContact = { ...mockContact, lastContactDate: testDate };

      (mockContactRepository.updateLastContactDate as Mock).mockResolvedValue(updatedContact);
      (mockCacheService.cacheContact as Mock).mockResolvedValue(undefined);

      const result = await contactService.updateLastContactDate('test-uuid-123', testDate);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(updatedContact);
      expect(result.message).toBe('Last contact date updated successfully');
      expect(mockContactRepository.updateLastContactDate).toHaveBeenCalledWith('test-uuid-123', testDate);
      expect(mockCacheService.cacheContact).toHaveBeenCalledWith(updatedContact);
    });

    it('should use current date when no date provided', async () => {
      const updatedContact = { ...mockContact, lastContactDate: new Date() };

      (mockContactRepository.updateLastContactDate as Mock).mockResolvedValue(updatedContact);
      (mockCacheService.cacheContact as Mock).mockResolvedValue(undefined);

      const result = await contactService.updateLastContactDate('test-uuid-123');

      expect(result.success).toBe(true);
      expect(mockContactRepository.updateLastContactDate).toHaveBeenCalledWith('test-uuid-123', expect.any(Date));
    });

    it('should handle repository errors', async () => {
      (mockContactRepository.updateLastContactDate as Mock).mockRejectedValue(new Error('Database error'));

      const result = await contactService.updateLastContactDate('test-uuid-123');

      expect(result.success).toBe(false);
      expect(result.message).toBe('Database error');
    });
  });

  describe('getContactsCount', () => {
    it('should get contacts count successfully', async () => {
      (mockContactRepository.count as Mock).mockResolvedValue(5);

      const result = await contactService.getContactsCount();

      expect(result.success).toBe(true);
      expect(result.data).toBe(5);
      expect(result.message).toBe('Contact count retrieved successfully');
      expect(mockContactRepository.count).toHaveBeenCalled();
    });

    it('should handle repository errors', async () => {
      (mockContactRepository.count as Mock).mockRejectedValue(new Error('Database error'));

      const result = await contactService.getContactsCount();

      expect(result.success).toBe(false);
      expect(result.message).toBe('Database error');
      expect(result.data).toBe(0);
    });
  });
});