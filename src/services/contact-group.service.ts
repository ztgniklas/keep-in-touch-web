import { v4 as uuidv4 } from 'uuid';
import { ContactGroupRepository } from '../database/repositories/contact-group.repository';
import { CacheService } from '../database/indexeddb/cache.service';
import type { ContactGroup as PrismaContactGroup } from '../../generated/prisma';
import type { ContactGroup, ReminderFrequency } from '../types/models';
import type {
  CreateContactGroupRequest,
  UpdateContactGroupRequest,
  ApiResponse,
} from '../types/api';
import type { ContactGroupService as IContactGroupService } from '../types/services';

export class ContactGroupService implements IContactGroupService {
  private contactGroupRepository: ContactGroupRepository;
  private cacheService: CacheService;

  constructor() {
    this.contactGroupRepository = new ContactGroupRepository();
    this.cacheService = new CacheService();
  }

  private convertPrismaContactGroupToModel(prismaGroup: PrismaContactGroup): ContactGroup {
    return {
      ...prismaGroup,
      defaultReminderFrequency: prismaGroup.defaultReminderFrequency as ReminderFrequency | undefined,
      contactCount: (prismaGroup as any).contactCount || 0,
    };
  }

  async createGroup(groupData: CreateContactGroupRequest): Promise<ApiResponse<ContactGroup>> {
    try {
      // Validate required fields
      if (!groupData.name?.trim()) {
        return {
          success: false,
          message: 'Group name is required',
          data: null as any,
        };
      }

      // Check if group name already exists
      const existingGroup = await this.contactGroupRepository.findByName(groupData.name.trim());
      if (existingGroup) {
        return {
          success: false,
          message: 'A group with this name already exists',
          data: null as any,
        };
      }

      // Create group with generated ID
      const groupInput = {
        id: uuidv4(),
        name: groupData.name.trim(),
        color: groupData.color || '#3B82F6',
        defaultReminderFrequency: groupData.defaultReminderFrequency || null,
      };

      const group = await this.contactGroupRepository.create(groupInput);

      // Cache the group
      await this.cacheService.cacheContactGroup(group);

      return {
        success: true,
        message: 'Group created successfully',
        data: this.convertPrismaContactGroupToModel(group),
      };
    } catch (error) {
      console.error('Error creating group:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to create group',
        data: null as any,
      };
    }
  }

  async updateGroup(id: string, updates: UpdateContactGroupRequest): Promise<ApiResponse<ContactGroup>> {
    try {
      // Check if group exists
      const existingGroup = await this.contactGroupRepository.findById(id);
      if (!existingGroup) {
        return {
          success: false,
          message: 'Group not found',
          data: null as any,
        };
      }

      // Check if new name conflicts with existing group
      if (updates.name && updates.name.trim() !== existingGroup.name) {
        const conflictingGroup = await this.contactGroupRepository.findByName(updates.name.trim());
        if (conflictingGroup && conflictingGroup.id !== id) {
          return {
            success: false,
            message: 'A group with this name already exists',
            data: null as any,
          };
        }
      }

      // Prepare update data
      const updateData: any = {};
      if (updates.name !== undefined) {
        if (!updates.name.trim()) {
          return {
            success: false,
            message: 'Group name cannot be empty',
            data: null as any,
          };
        }
        updateData.name = updates.name.trim();
      }
      if (updates.color !== undefined) {
        updateData.color = updates.color;
      }
      if (updates.defaultReminderFrequency !== undefined) {
        updateData.defaultReminderFrequency = updates.defaultReminderFrequency;
      }

      const updatedGroup = await this.contactGroupRepository.update(id, updateData);

      // Update cache
      await this.cacheService.cacheContactGroup(updatedGroup);

      return {
        success: true,
        message: 'Group updated successfully',
        data: this.convertPrismaContactGroupToModel(updatedGroup),
      };
    } catch (error) {
      console.error('Error updating group:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to update group',
        data: null as any,
      };
    }
  }

  async deleteGroup(id: string): Promise<ApiResponse<void>> {
    try {
      // Check if group exists
      const existingGroup = await this.contactGroupRepository.findById(id);
      if (!existingGroup) {
        return {
          success: false,
          message: 'Group not found',
          data: undefined,
        };
      }

      // Check if group has members (skip for now since we don't have relationship management)
      // TODO: Implement proper member checking when relationships are implemented

      await this.contactGroupRepository.delete(id);

      // Remove from cache - no specific method for groups, skip for now
      // await this.cacheService.removeCachedContactGroup(id);

      return {
        success: true,
        message: 'Group deleted successfully',
        data: undefined,
      };
    } catch (error) {
      console.error('Error deleting group:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to delete group',
        data: undefined,
      };
    }
  }

  async getGroup(id: string): Promise<ApiResponse<ContactGroup>> {
    try {
      // Try to get from cache first
      const cachedGroup = await this.cacheService.getCachedContactGroup(id);
      if (cachedGroup) {
        return {
          success: true,
          message: 'Group retrieved successfully',
          data: this.convertPrismaContactGroupToModel(cachedGroup),
        };
      }

      // Get from database
      const group = await this.contactGroupRepository.findById(id);
      if (!group) {
        return {
          success: false,
          message: 'Group not found',
          data: null as any,
        };
      }

      // Cache the group
      await this.cacheService.cacheContactGroup(group);

      return {
        success: true,
        message: 'Group retrieved successfully',
        data: this.convertPrismaContactGroupToModel(group),
      };
    } catch (error) {
      console.error('Error getting group:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to retrieve group',
        data: null as any,
      };
    }
  }

  async getAllGroups(): Promise<ApiResponse<ContactGroup[]>> {
    try {
      const groups = await this.contactGroupRepository.findMany({
        orderBy: { name: 'asc' },
        include: {
          members: {
            include: { contact: true },
          },
        },
      });

      return {
        success: true,
        message: 'Groups retrieved successfully',
        data: groups.map(group => this.convertPrismaContactGroupToModel(group)),
      };
    } catch (error) {
      console.error('Error getting all groups:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to retrieve groups',
        data: [],
      };
    }
  }

  async addContactToGroup(contactId: string, groupId: string): Promise<ApiResponse<void>> {
    try {
      // Check if group exists
      const group = await this.contactGroupRepository.findById(groupId);
      if (!group) {
        return {
          success: false,
          message: 'Group not found',
          data: undefined,
        };
      }

      // Check if contact is already in the group (skip for now since we don't have relationship management)
      // TODO: Implement proper member checking when relationships are implemented

      await this.contactGroupRepository.addContactToGroup(contactId, groupId);

      // Clear cache for the group to force refresh - skip for now
      // await this.cacheService.removeCachedContactGroup(groupId);

      return {
        success: true,
        message: 'Contact added to group successfully',
        data: undefined,
      };
    } catch (error) {
      console.error('Error adding contact to group:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to add contact to group',
        data: undefined,
      };
    }
  }

  async removeContactFromGroup(contactId: string, groupId: string): Promise<ApiResponse<void>> {
    try {
      // Check if group exists
      const group = await this.contactGroupRepository.findById(groupId);
      if (!group) {
        return {
          success: false,
          message: 'Group not found',
          data: undefined,
        };
      }

      // Check if contact is a member of the group (skip for now since we don't have relationship management)
      // TODO: Implement proper member checking when relationships are implemented

      await this.contactGroupRepository.removeContactFromGroup(contactId, groupId);

      // Clear cache for the group to force refresh - skip for now
      // await this.cacheService.removeCachedContactGroup(groupId);

      return {
        success: true,
        message: 'Contact removed from group successfully',
        data: undefined,
      };
    } catch (error) {
      console.error('Error removing contact from group:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to remove contact from group',
        data: undefined,
      };
    }
  }

  // Additional utility methods
  async getContactGroups(contactId: string): Promise<ApiResponse<ContactGroup[]>> {
    try {
      const groups = await this.contactGroupRepository.getContactGroups(contactId);

      return {
        success: true,
        message: 'Contact groups retrieved successfully',
        data: groups.map(group => this.convertPrismaContactGroupToModel(group)),
      };
    } catch (error) {
      console.error('Error getting contact groups:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to retrieve contact groups',
        data: [],
      };
    }
  }

  async getGroupsCount(): Promise<ApiResponse<number>> {
    try {
      const count = await this.contactGroupRepository.count();
      return {
        success: true,
        message: 'Group count retrieved successfully',
        data: count,
      };
    } catch (error) {
      console.error('Error getting groups count:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to get group count',
        data: 0,
      };
    }
  }
}