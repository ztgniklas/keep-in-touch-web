import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { ContactGroupService } from '../contact-group.service';
import { ContactGroupRepository } from '../../database/repositories/contact-group.repository';
import { CacheService } from '../../database/indexeddb/cache.service';
import type { ContactGroup } from '../../../generated/prisma';
import type { CreateContactGroupRequest, UpdateContactGroupRequest } from '../../types/api';

// Mock dependencies
vi.mock('../../database/repositories/contact-group.repository');
vi.mock('../../database/indexeddb/cache.service');
vi.mock('uuid', () => ({
  v4: () => 'test-uuid-123',
}));

describe('ContactGroupService', () => {
  let service: ContactGroupService;
  let mockRepository: jest.Mocked<ContactGroupRepository>;
  let mockCacheService: jest.Mocked<CacheService>;

  const mockGroup: ContactGroup = {
    id: 'test-uuid-123',
    name: 'Test Group',
    color: '#3B82F6',
    defaultReminderFrequency: null,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    members: [],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    mockRepository = {
      create: vi.fn(),
      findById: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
      findByName: vi.fn(),
      addContactToGroup: vi.fn(),
      removeContactFromGroup: vi.fn(),
      getContactGroups: vi.fn(),
      updateContactCount: vi.fn(),
    } as any;

    mockCacheService = {
      get: vi.fn(),
      set: vi.fn(),
      remove: vi.fn(),
      clear: vi.fn(),
    } as any;

    (ContactGroupRepository as Mock).mockImplementation(() => mockRepository);
    (CacheService as Mock).mockImplementation(() => mockCacheService);

    service = new ContactGroupService();
  });

  describe('createGroup', () => {
    it('should create a group successfully', async () => {
      const groupData: CreateContactGroupRequest = {
        name: 'Test Group',
        color: '#3B82F6',
      };

      mockRepository.findByName.mockResolvedValue(null);
      mockRepository.create.mockResolvedValue(mockGroup);

      const result = await service.createGroup(groupData);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockGroup);
      expect(mockRepository.create).toHaveBeenCalledWith({
        id: 'test-uuid-123',
        name: 'Test Group',
        color: '#3B82F6',
        defaultReminderFrequency: null,
      });
      expect(mockCacheService.set).toHaveBeenCalledWith('group:test-uuid-123', mockGroup);
    });

    it('should fail when group name is empty', async () => {
      const groupData: CreateContactGroupRequest = {
        name: '',
        color: '#3B82F6',
      };

      const result = await service.createGroup(groupData);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Group name is required');
      expect(mockRepository.create).not.toHaveBeenCalled();
    });

    it('should fail when group name already exists', async () => {
      const groupData: CreateContactGroupRequest = {
        name: 'Existing Group',
        color: '#3B82F6',
      };

      mockRepository.findByName.mockResolvedValue(mockGroup);

      const result = await service.createGroup(groupData);

      expect(result.success).toBe(false);
      expect(result.message).toBe('A group with this name already exists');
      expect(mockRepository.create).not.toHaveBeenCalled();
    });

    it('should use default color when not provided', async () => {
      const groupData: CreateContactGroupRequest = {
        name: 'Test Group',
        color: '',
      };

      mockRepository.findByName.mockResolvedValue(null);
      mockRepository.create.mockResolvedValue(mockGroup);

      await service.createGroup(groupData);

      expect(mockRepository.create).toHaveBeenCalledWith({
        id: 'test-uuid-123',
        name: 'Test Group',
        color: '#3B82F6',
        defaultReminderFrequency: null,
      });
    });
  });

  describe('updateGroup', () => {
    it('should update a group successfully', async () => {
      const updates: UpdateContactGroupRequest = {
        name: 'Updated Group',
        color: '#10B981',
      };

      mockRepository.findById.mockResolvedValue(mockGroup);
      mockRepository.findByName.mockResolvedValue(null);
      mockRepository.update.mockResolvedValue({ ...mockGroup, ...updates });

      const result = await service.updateGroup('test-uuid-123', updates);

      expect(result.success).toBe(true);
      expect(mockRepository.update).toHaveBeenCalledWith('test-uuid-123', {
        name: 'Updated Group',
        color: '#10B981',
      });
      expect(mockCacheService.set).toHaveBeenCalled();
    });

    it('should fail when group does not exist', async () => {
      const updates: UpdateContactGroupRequest = {
        name: 'Updated Group',
      };

      mockRepository.findById.mockResolvedValue(null);

      const result = await service.updateGroup('nonexistent-id', updates);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Group not found');
      expect(mockRepository.update).not.toHaveBeenCalled();
    });

    it('should fail when new name conflicts with existing group', async () => {
      const updates: UpdateContactGroupRequest = {
        name: 'Conflicting Name',
      };

      const existingGroup = { ...mockGroup, name: 'Original Name' };
      const conflictingGroup = { ...mockGroup, id: 'different-id', name: 'Conflicting Name' };

      mockRepository.findById.mockResolvedValue(existingGroup);
      mockRepository.findByName.mockResolvedValue(conflictingGroup);

      const result = await service.updateGroup('test-uuid-123', updates);

      expect(result.success).toBe(false);
      expect(result.message).toBe('A group with this name already exists');
      expect(mockRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('deleteGroup', () => {
    it('should delete an empty group successfully', async () => {
      const emptyGroup = { ...mockGroup, members: [] };
      mockRepository.findById.mockResolvedValue(emptyGroup);

      const result = await service.deleteGroup('test-uuid-123');

      expect(result.success).toBe(true);
      expect(mockRepository.delete).toHaveBeenCalledWith('test-uuid-123');
      expect(mockCacheService.remove).toHaveBeenCalledWith('group:test-uuid-123');
    });

    it('should fail when group does not exist', async () => {
      mockRepository.findById.mockResolvedValue(null);

      const result = await service.deleteGroup('nonexistent-id');

      expect(result.success).toBe(false);
      expect(result.message).toBe('Group not found');
      expect(mockRepository.delete).not.toHaveBeenCalled();
    });

    it('should fail when group has members', async () => {
      const groupWithMembers = {
        ...mockGroup,
        members: [{ id: 'member-1', contactId: 'contact-1', groupId: 'test-uuid-123', createdAt: new Date() }],
      };
      mockRepository.findById.mockResolvedValue(groupWithMembers);

      const result = await service.deleteGroup('test-uuid-123');

      expect(result.success).toBe(false);
      expect(result.message).toBe('Cannot delete group that contains contacts. Remove all contacts from the group first.');
      expect(mockRepository.delete).not.toHaveBeenCalled();
    });
  });

  describe('getGroup', () => {
    it('should get group from cache first', async () => {
      mockCacheService.get.mockResolvedValue(mockGroup);

      const result = await service.getGroup('test-uuid-123');

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockGroup);
      expect(mockCacheService.get).toHaveBeenCalledWith('group:test-uuid-123');
      expect(mockRepository.findById).not.toHaveBeenCalled();
    });

    it('should get group from database when not in cache', async () => {
      mockCacheService.get.mockResolvedValue(null);
      mockRepository.findById.mockResolvedValue(mockGroup);

      const result = await service.getGroup('test-uuid-123');

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockGroup);
      expect(mockRepository.findById).toHaveBeenCalledWith('test-uuid-123');
      expect(mockCacheService.set).toHaveBeenCalledWith('group:test-uuid-123', mockGroup);
    });

    it('should fail when group does not exist', async () => {
      mockCacheService.get.mockResolvedValue(null);
      mockRepository.findById.mockResolvedValue(null);

      const result = await service.getGroup('nonexistent-id');

      expect(result.success).toBe(false);
      expect(result.message).toBe('Group not found');
    });
  });

  describe('getAllGroups', () => {
    it('should get all groups successfully', async () => {
      const groups = [mockGroup];
      mockRepository.findMany.mockResolvedValue(groups);

      const result = await service.getAllGroups();

      expect(result.success).toBe(true);
      expect(result.data).toEqual(groups);
      expect(mockRepository.findMany).toHaveBeenCalledWith({
        orderBy: { name: 'asc' },
        include: {
          members: {
            include: { contact: true },
          },
        },
      });
    });
  });

  describe('addContactToGroup', () => {
    it('should add contact to group successfully', async () => {
      mockRepository.findById.mockResolvedValue(mockGroup);

      const result = await service.addContactToGroup('contact-id', 'group-id');

      expect(result.success).toBe(true);
      expect(mockRepository.addContactToGroup).toHaveBeenCalledWith('contact-id', 'group-id');
      expect(mockCacheService.remove).toHaveBeenCalledWith('group:group-id');
    });

    it('should fail when group does not exist', async () => {
      mockRepository.findById.mockResolvedValue(null);

      const result = await service.addContactToGroup('contact-id', 'nonexistent-group');

      expect(result.success).toBe(false);
      expect(result.message).toBe('Group not found');
      expect(mockRepository.addContactToGroup).not.toHaveBeenCalled();
    });

    it('should fail when contact is already a member', async () => {
      const groupWithMember = {
        ...mockGroup,
        members: [{ id: 'member-1', contactId: 'contact-id', groupId: 'group-id', createdAt: new Date() }],
      };
      mockRepository.findById.mockResolvedValue(groupWithMember);

      const result = await service.addContactToGroup('contact-id', 'group-id');

      expect(result.success).toBe(false);
      expect(result.message).toBe('Contact is already a member of this group');
      expect(mockRepository.addContactToGroup).not.toHaveBeenCalled();
    });
  });

  describe('removeContactFromGroup', () => {
    it('should remove contact from group successfully', async () => {
      const groupWithMember = {
        ...mockGroup,
        members: [{ id: 'member-1', contactId: 'contact-id', groupId: 'group-id', createdAt: new Date() }],
      };
      mockRepository.findById.mockResolvedValue(groupWithMember);

      const result = await service.removeContactFromGroup('contact-id', 'group-id');

      expect(result.success).toBe(true);
      expect(mockRepository.removeContactFromGroup).toHaveBeenCalledWith('contact-id', 'group-id');
      expect(mockCacheService.remove).toHaveBeenCalledWith('group:group-id');
    });

    it('should fail when group does not exist', async () => {
      mockRepository.findById.mockResolvedValue(null);

      const result = await service.removeContactFromGroup('contact-id', 'nonexistent-group');

      expect(result.success).toBe(false);
      expect(result.message).toBe('Group not found');
      expect(mockRepository.removeContactFromGroup).not.toHaveBeenCalled();
    });

    it('should fail when contact is not a member', async () => {
      mockRepository.findById.mockResolvedValue(mockGroup);

      const result = await service.removeContactFromGroup('contact-id', 'group-id');

      expect(result.success).toBe(false);
      expect(result.message).toBe('Contact is not a member of this group');
      expect(mockRepository.removeContactFromGroup).not.toHaveBeenCalled();
    });
  });
});