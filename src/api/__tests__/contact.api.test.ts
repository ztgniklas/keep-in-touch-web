import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ContactAPI } from '../contact.api';
import { ContactService } from '../../services/contact.service';
import { ReminderFrequency } from '../../types/models';
import type { Contact } from '../../../generated/prisma';

// Mock the ContactService
vi.mock('../../services/contact.service');

describe('ContactAPI', () => {
  let contactAPI: ContactAPI;
  let mockContactService: ContactService;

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

  beforeEach(() => {
    vi.clearAllMocks();
    
    mockContactService = new ContactService();
    contactAPI = new ContactAPI();
    
    // Access private property for testing
    (contactAPI as any).contactService = mockContactService;
  });

  describe('createContact', () => {
    it('should delegate to ContactService.createContact', async () => {
      const createRequest = {
        name: 'John Doe',
        email: 'john@example.com',
        reminderFrequency: ReminderFrequency.WEEKLY,
      };

      const expectedResponse = {
        success: true,
        message: 'Contact created successfully',
        data: mockContact,
      };

      (mockContactService.createContact as any).mockResolvedValue(expectedResponse);

      const result = await contactAPI.createContact(createRequest);

      expect(result).toEqual(expectedResponse);
      expect(mockContactService.createContact).toHaveBeenCalledWith(createRequest);
    });
  });

  describe('updateContact', () => {
    it('should delegate to ContactService.updateContact', async () => {
      const updateRequest = {
        name: 'Jane Doe',
        email: 'jane@example.com',
      };

      const expectedResponse = {
        success: true,
        message: 'Contact updated successfully',
        data: { ...mockContact, name: 'Jane Doe', email: 'jane@example.com' },
      };

      (mockContactService.updateContact as any).mockResolvedValue(expectedResponse);

      const result = await contactAPI.updateContact('test-uuid-123', updateRequest);

      expect(result).toEqual(expectedResponse);
      expect(mockContactService.updateContact).toHaveBeenCalledWith('test-uuid-123', updateRequest);
    });
  });

  describe('deleteContact', () => {
    it('should delegate to ContactService.deleteContact', async () => {
      const expectedResponse = {
        success: true,
        message: 'Contact deleted successfully',
        data: undefined,
      };

      (mockContactService.deleteContact as any).mockResolvedValue(expectedResponse);

      const result = await contactAPI.deleteContact('test-uuid-123');

      expect(result).toEqual(expectedResponse);
      expect(mockContactService.deleteContact).toHaveBeenCalledWith('test-uuid-123');
    });
  });

  describe('getContact', () => {
    it('should delegate to ContactService.getContact', async () => {
      const expectedResponse = {
        success: true,
        message: 'Contact retrieved successfully',
        data: mockContact,
      };

      (mockContactService.getContact as any).mockResolvedValue(expectedResponse);

      const result = await contactAPI.getContact('test-uuid-123');

      expect(result).toEqual(expectedResponse);
      expect(mockContactService.getContact).toHaveBeenCalledWith('test-uuid-123');
    });
  });

  describe('searchContacts', () => {
    it('should delegate to ContactService.searchContacts', async () => {
      const searchQuery = {
        query: 'John',
        limit: 10,
        offset: 0,
      };

      const expectedResponse = {
        success: true,
        message: 'Contacts retrieved successfully',
        data: [mockContact],
        pagination: {
          total: 1,
          limit: 10,
          offset: 0,
          hasMore: false,
        },
      };

      (mockContactService.searchContacts as any).mockResolvedValue(expectedResponse);

      const result = await contactAPI.searchContacts(searchQuery);

      expect(result).toEqual(expectedResponse);
      expect(mockContactService.searchContacts).toHaveBeenCalledWith(searchQuery);
    });
  });

  describe('getContactsByGroup', () => {
    it('should delegate to ContactService.getContactsByGroup', async () => {
      const expectedResponse = {
        success: true,
        message: 'Contacts retrieved successfully',
        data: [mockContact],
      };

      (mockContactService.getContactsByGroup as any).mockResolvedValue(expectedResponse);

      const result = await contactAPI.getContactsByGroup('group-id');

      expect(result).toEqual(expectedResponse);
      expect(mockContactService.getContactsByGroup).toHaveBeenCalledWith('group-id');
    });
  });

  describe('getAllContacts', () => {
    it('should delegate to ContactService.getAllContacts', async () => {
      const expectedResponse = {
        success: true,
        message: 'All contacts retrieved successfully',
        data: [mockContact],
      };

      (mockContactService.getAllContacts as any).mockResolvedValue(expectedResponse);

      const result = await contactAPI.getAllContacts();

      expect(result).toEqual(expectedResponse);
      expect(mockContactService.getAllContacts).toHaveBeenCalled();
    });
  });

  describe('updateLastContactDate', () => {
    it('should delegate to ContactService.updateLastContactDate', async () => {
      const testDate = new Date('2024-02-01');
      const expectedResponse = {
        success: true,
        message: 'Last contact date updated successfully',
        data: { ...mockContact, lastContactDate: testDate },
      };

      (mockContactService.updateLastContactDate as any).mockResolvedValue(expectedResponse);

      const result = await contactAPI.updateLastContactDate('test-uuid-123', testDate);

      expect(result).toEqual(expectedResponse);
      expect(mockContactService.updateLastContactDate).toHaveBeenCalledWith('test-uuid-123', testDate);
    });

    it('should work without providing a date', async () => {
      const expectedResponse = {
        success: true,
        message: 'Last contact date updated successfully',
        data: mockContact,
      };

      (mockContactService.updateLastContactDate as any).mockResolvedValue(expectedResponse);

      const result = await contactAPI.updateLastContactDate('test-uuid-123');

      expect(result).toEqual(expectedResponse);
      expect(mockContactService.updateLastContactDate).toHaveBeenCalledWith('test-uuid-123', undefined);
    });
  });

  describe('getContactsCount', () => {
    it('should delegate to ContactService.getContactsCount', async () => {
      const expectedResponse = {
        success: true,
        message: 'Contact count retrieved successfully',
        data: 5,
      };

      (mockContactService.getContactsCount as any).mockResolvedValue(expectedResponse);

      const result = await contactAPI.getContactsCount();

      expect(result).toEqual(expectedResponse);
      expect(mockContactService.getContactsCount).toHaveBeenCalled();
    });
  });
});