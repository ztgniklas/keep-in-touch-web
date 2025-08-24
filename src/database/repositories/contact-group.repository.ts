import { ContactGroup } from '../../../generated/prisma';
import { getDB } from '../indexeddb';
import { BaseRepository, FindManyOptions } from './base.repository';
import { v4 as uuidv4 } from 'uuid';

export type CreateContactGroupInput = Omit<ContactGroup, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateContactGroupInput = Partial<CreateContactGroupInput>;

export class ContactGroupRepository implements BaseRepository<ContactGroup, CreateContactGroupInput, UpdateContactGroupInput> {
  async create(data: CreateContactGroupInput): Promise<ContactGroup> {
    const db = await getDB();
    const now = new Date();
    const group = {
      id: uuidv4(),
      ...data,
      createdAt: now,
      updatedAt: now,
    };

    // Store in IndexedDB
    await db.put('contactGroups', {
      ...group,
      defaultReminderFrequency: group.defaultReminderFrequency || undefined,
      createdAt: group.createdAt.toISOString(),
      updatedAt: group.updatedAt.toISOString(),
      syncStatus: 'synced',
      lastSyncAt: now.toISOString(),
    });

    return {
      ...group,
      contactCount: 0, // Initialize with 0 contacts
    } as ContactGroup;
  }

  async findById(id: string): Promise<ContactGroup | null> {
    const db = await getDB();
    const cached = await db.get('contactGroups', id);
    if (!cached) return null;

    return {
      ...cached,
      contactCount: 0, // TODO: Calculate actual count
      createdAt: new Date(cached.createdAt),
      updatedAt: new Date(cached.updatedAt),
    } as ContactGroup;
  }

  async findMany(options: FindManyOptions = {}): Promise<ContactGroup[]> {
    const db = await getDB();
    const cached = await db.getAll('contactGroups');
    
    let groups = cached.map(group => ({
      ...group,
      contactCount: 0, // TODO: Calculate actual count
      createdAt: new Date(group.createdAt),
      updatedAt: new Date(group.updatedAt),
    })) as ContactGroup[];

    // Apply basic sorting
    if (options.orderBy?.name) {
      groups.sort((a, b) => {
        const order = options.orderBy?.name === 'asc' ? 1 : -1;
        return a.name.localeCompare(b.name) * order;
      });
    }

    if (options.skip) {
      groups = groups.slice(options.skip);
    }

    if (options.take) {
      groups = groups.slice(0, options.take);
    }

    return groups;
  }

  async update(id: string, data: UpdateContactGroupInput): Promise<ContactGroup> {
    const db = await getDB();
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error('Contact group not found');
    }

    const updatedGroup: ContactGroup = {
      ...existing,
      ...data,
      updatedAt: new Date(),
    };

    // Store in IndexedDB
    await db.put('contactGroups', {
      ...updatedGroup,
      defaultReminderFrequency: updatedGroup.defaultReminderFrequency || undefined,
      createdAt: updatedGroup.createdAt.toISOString(),
      updatedAt: updatedGroup.updatedAt.toISOString(),
      syncStatus: 'synced',
      lastSyncAt: new Date().toISOString(),
    });

    return updatedGroup;
  }

  async delete(id: string): Promise<void> {
    const db = await getDB();
    await db.delete('contactGroups', id);
  }

  async count(): Promise<number> {
    const db = await getDB();
    const groups = await db.getAll('contactGroups');
    return groups.length;
  }

  async findByName(name: string): Promise<ContactGroup | null> {
    const db = await getDB();
    const cached = await db.getAll('contactGroups');
    const group = cached.find(g => g.name === name);
    if (!group) return null;

    return {
      ...group,
      contactCount: 0, // TODO: Calculate actual count
      createdAt: new Date(group.createdAt),
      updatedAt: new Date(group.updatedAt),
    } as ContactGroup;
  }

  async addContactToGroup(contactId: string, groupId: string): Promise<void> {
    // For now, we'll skip the relationship management since it's complex
    // This would need a separate table/store for contact-group relationships
    console.log(`Adding contact ${contactId} to group ${groupId} - not implemented yet`);
  }

  async removeContactFromGroup(contactId: string, groupId: string): Promise<void> {
    // For now, we'll skip the relationship management since it's complex
    console.log(`Removing contact ${contactId} from group ${groupId} - not implemented yet`);
  }

  async getContactGroups(_contactId: string): Promise<ContactGroup[]> {
    // For now, return empty array since we don't have relationship management
    return [];
  }

  async updateContactCount(groupId: string): Promise<ContactGroup> {
    // Just return the group as-is for now
    return this.findById(groupId) as Promise<ContactGroup>;
  }
}