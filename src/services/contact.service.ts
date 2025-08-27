import { v4 as uuidv4 } from 'uuid';
import { ContactRepository } from '../database/repositories/contact.repository';
import { ContactGroupRepository } from '../database/repositories/contact-group.repository';
import { CacheService } from '../database/indexeddb/cache.service';
import type { Contact as PrismaContact } from '../../generated/prisma';
import type { Contact } from '../types/models';
import { ReminderFrequency } from '../types/models';
import type {
  CreateContactRequest,
  UpdateContactRequest,
  SearchQuery,
  ApiResponse,
  PaginatedResponse,
} from '../types/api';
import type { ContactService as IContactService } from '../types/services';

export class ContactService implements IContactService {
  private contactRepository: ContactRepository;
  private contactGroupRepository: ContactGroupRepository;
  private cacheService: CacheService;

  constructor() {
    this.contactRepository = new ContactRepository();
    this.contactGroupRepository = new ContactGroupRepository();
    this.cacheService = new CacheService();
  }

  private convertPrismaContactToModel(prismaContact: PrismaContact): Contact {
    return {
      ...prismaContact,
      email: prismaContact.email || undefined,
      phone: prismaContact.phone || undefined,
      reminderFrequency: prismaContact.reminderFrequency as ReminderFrequency | undefined,
      lastContactDate: prismaContact.lastContactDate || undefined,
      groups: (prismaContact as any).groups || [],
      notes: (prismaContact as any).notes || [],
    };
  }

  async createContact(contactData: CreateContactRequest): Promise<ApiResponse<Contact>> {
    try {
      // Validate required fields
      if (!contactData.name?.trim()) {
        return {
          success: false,
          message: 'Contact name is required',
          data: null as any,
        };
      }

      // Create contact with generated ID
      const contactInput = {
        id: uuidv4(),
        name: contactData.name.trim(),
        email: contactData.email?.trim() || null,
        phone: contactData.phone?.trim() || null,
        reminderFrequency: contactData.reminderFrequency || ReminderFrequency.DAILY, // Default to daily
        lastContactDate: null,
      };

      const contact = await this.contactRepository.create(contactInput);

      // Handle group assignments if provided
      if (contactData.groupIds && contactData.groupIds.length > 0) {
        for (const groupId of contactData.groupIds) {
          try {
            await this.contactGroupRepository.addContactToGroup(contact.id, groupId);
          } catch (error) {
            console.warn(`Failed to add contact to group ${groupId}:`, error);
          }
        }
        
        // Refetch contact with groups to get updated data
        const updatedContact = await this.contactRepository.findById(contact.id);
        if (updatedContact) {
          await this.cacheService.cacheContact(updatedContact);
          return {
            success: true,
            message: 'Contact created successfully',
            data: this.convertPrismaContactToModel(updatedContact),
          };
        }
      }

      // Cache the contact
      await this.cacheService.cacheContact(contact);

      return {
        success: true,
        message: 'Contact created successfully',
        data: this.convertPrismaContactToModel(contact),
      };
    } catch (error) {
      console.error('Error creating contact:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to create contact',
        data: null as any,
      };
    }
  }

  async updateContact(id: string, updates: UpdateContactRequest): Promise<ApiResponse<Contact>> {
    try {
      // Check if contact exists
      const existingContact = await this.contactRepository.findById(id);
      if (!existingContact) {
        return {
          success: false,
          message: 'Contact not found',
          data: null as any,
        };
      }

      // Prepare update data
      const updateData: any = {};
      if (updates.name !== undefined) {
        if (!updates.name.trim()) {
          return {
            success: false,
            message: 'Contact name cannot be empty',
            data: null as any,
          };
        }
        updateData.name = updates.name.trim();
      }
      if (updates.email !== undefined) {
        updateData.email = updates.email?.trim() || null;
      }
      if (updates.phone !== undefined) {
        updateData.phone = updates.phone?.trim() || null;
      }
      if (updates.reminderFrequency !== undefined) {
        updateData.reminderFrequency = updates.reminderFrequency;
      }
      if (updates.lastContactDate !== undefined) {
        updateData.lastContactDate = updates.lastContactDate;
      }

      await this.contactRepository.update(id, updateData);

      // Handle group assignments if provided
      if (updates.groupIds !== undefined) {
        // Get current groups for the contact
        const currentGroups = await this.contactGroupRepository.getContactGroups(id);
        const currentGroupIds = currentGroups.map(group => group.id);
        const newGroupIds = updates.groupIds || [];

        // Remove contact from groups that are no longer assigned
        for (const groupId of currentGroupIds) {
          if (!newGroupIds.includes(groupId)) {
            try {
              await this.contactGroupRepository.removeContactFromGroup(id, groupId);
            } catch (error) {
              console.warn(`Failed to remove contact from group ${groupId}:`, error);
            }
          }
        }

        // Add contact to new groups
        for (const groupId of newGroupIds) {
          if (!currentGroupIds.includes(groupId)) {
            try {
              await this.contactGroupRepository.addContactToGroup(id, groupId);
            } catch (error) {
              console.warn(`Failed to add contact to group ${groupId}:`, error);
            }
          }
        }
      }

      const finalContact = await this.contactRepository.findById(id);
      if (finalContact) {
        await this.cacheService.cacheContact(finalContact);
        return {
          success: true,
          message: 'Contact updated successfully',
          data: this.convertPrismaContactToModel(finalContact),
        };
      }
    } catch (error) {
      console.error('Error updating contact:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to update contact',
        data: null as any,
      };
    }
  }

  async deleteContact(id: string): Promise<ApiResponse<void>> {
    try {
      // Check if contact exists
      const existingContact = await this.contactRepository.findById(id);
      if (!existingContact) {
        return {
          success: false,
          message: 'Contact not found',
          data: undefined,
        };
      }

      await this.contactRepository.delete(id);

      // Remove from cache
      await this.cacheService.removeCachedContact(id);

      return {
        success: true,
        message: 'Contact deleted successfully',
        data: undefined,
      };
    } catch (error) {
      console.error('Error deleting contact:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to delete contact',
        data: undefined,
      };
    }
  }

  async getContact(id: string): Promise<ApiResponse<Contact>> {
    try {
      // Try to get from cache first
      const cachedContact = await this.cacheService.getCachedContact(id);
      if (cachedContact) {
        return {
          success: true,
          message: 'Contact retrieved successfully',
          data: this.convertPrismaContactToModel(cachedContact),
        };
      }

      // Get from database
      const contact = await this.contactRepository.findById(id);
      if (!contact) {
        return {
          success: false,
          message: 'Contact not found',
          data: null as any,
        };
      }

      // Cache the contact
      await this.cacheService.cacheContact(contact);

      return {
        success: true,
        message: 'Contact retrieved successfully',
        data: this.convertPrismaContactToModel(contact),
      };
    } catch (error) {
      console.error('Error getting contact:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to retrieve contact',
        data: null as any,
      };
    }
  }

  async searchContacts(query: SearchQuery): Promise<PaginatedResponse<Contact>> {
    try {
      const searchOptions = {
        query: query.query,
        groupIds: query.groupIds,
        includeNotes: true,
        includeGroups: true,
      };

      const paginationOptions = {
        page: Math.floor((query.offset || 0) / (query.limit || 20)) + 1,
        limit: query.limit || 20,
        ...searchOptions,
      };

      const result = await this.contactRepository.findPaginated(paginationOptions);

      return {
        success: true,
        message: 'Contacts retrieved successfully',
        data: result.data.map(contact => this.convertPrismaContactToModel(contact)),
        pagination: {
          total: result.total,
          limit: result.limit,
          offset: (result.page - 1) * result.limit,
          hasMore: result.page < result.totalPages,
        },
      };
    } catch (error) {
      console.error('Error searching contacts:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to search contacts',
        data: [],
        pagination: {
          total: 0,
          limit: query.limit || 20,
          offset: query.offset || 0,
          hasMore: false,
        },
      };
    }
  }

  async getContactsByGroup(groupId: string): Promise<ApiResponse<Contact[]>> {
    try {
      const contacts = await this.contactRepository.findByGroupId(groupId);

      return {
        success: true,
        message: 'Contacts retrieved successfully',
        data: contacts.map(contact => this.convertPrismaContactToModel(contact)),
      };
    } catch (error) {
      console.error('Error getting contacts by group:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to retrieve contacts',
        data: [],
      };
    }
  }

  async getAllContacts(): Promise<ApiResponse<Contact[]>> {
    try {
      const contacts = await this.contactRepository.findMany({
        orderBy: { name: 'asc' },
        include: {
          contactGroups: {
            include: { group: true },
          },
        },
      });

      return {
        success: true,
        message: 'All contacts retrieved successfully',
        data: contacts.map(contact => this.convertPrismaContactToModel(contact)),
      };
    } catch (error) {
      console.error('Error getting all contacts:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to retrieve contacts',
        data: [],
      };
    }
  }

  // Additional utility methods for contact management
  async updateLastContactDate(id: string, date: Date = new Date()): Promise<ApiResponse<Contact>> {
    try {
      const updatedContact = await this.contactRepository.updateLastContactDate(id, date);
      
      // Update cache
      await this.cacheService.cacheContact(updatedContact);

      return {
        success: true,
        message: 'Last contact date updated successfully',
        data: this.convertPrismaContactToModel(updatedContact),
      };
    } catch (error) {
      console.error('Error updating last contact date:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to update last contact date',
        data: null as any,
      };
    }
  }

  async getContactsCount(): Promise<ApiResponse<number>> {
    try {
      const count = await this.contactRepository.count();
      return {
        success: true,
        message: 'Contact count retrieved successfully',
        data: count,
      };
    } catch (error) {
      console.error('Error getting contacts count:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to get contact count',
        data: 0,
      };
    }
  }
}