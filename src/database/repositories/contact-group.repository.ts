import { ContactGroup, Prisma } from '../../../generated/prisma';
import { prisma } from '../index';
import { BaseRepository, FindManyOptions } from './base.repository';

export type CreateContactGroupInput = Omit<ContactGroup, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateContactGroupInput = Partial<CreateContactGroupInput>;

export class ContactGroupRepository implements BaseRepository<ContactGroup, CreateContactGroupInput, UpdateContactGroupInput> {
  async create(data: CreateContactGroupInput): Promise<ContactGroup> {
    return prisma.contactGroup.create({
      data,
      include: {
        members: {
          include: {
            contact: true,
          },
        },
      },
    });
  }

  async findById(id: string): Promise<ContactGroup | null> {
    return prisma.contactGroup.findUnique({
      where: { id },
      include: {
        members: {
          include: {
            contact: true,
          },
        },
      },
    });
  }

  async findMany(options: FindManyOptions = {}): Promise<ContactGroup[]> {
    return prisma.contactGroup.findMany({
      where: options.where,
      orderBy: options.orderBy || { name: 'asc' },
      skip: options.skip,
      take: options.take,
      include: options.include || {
        members: {
          include: {
            contact: true,
          },
        },
      },
    });
  }

  async update(id: string, data: UpdateContactGroupInput): Promise<ContactGroup> {
    return prisma.contactGroup.update({
      where: { id },
      data,
      include: {
        members: {
          include: {
            contact: true,
          },
        },
      },
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.contactGroup.delete({
      where: { id },
    });
  }

  async count(where?: Prisma.ContactGroupWhereInput): Promise<number> {
    return prisma.contactGroup.count({ where });
  }

  async findByName(name: string): Promise<ContactGroup | null> {
    return prisma.contactGroup.findUnique({
      where: { name },
      include: {
        members: {
          include: {
            contact: true,
          },
        },
      },
    });
  }

  async addContactToGroup(contactId: string, groupId: string): Promise<void> {
    await prisma.contactGroupMember.create({
      data: {
        contactId,
        groupId,
      },
    });
  }

  async removeContactFromGroup(contactId: string, groupId: string): Promise<void> {
    await prisma.contactGroupMember.deleteMany({
      where: {
        contactId,
        groupId,
      },
    });
  }

  async getContactGroups(contactId: string): Promise<ContactGroup[]> {
    const members = await prisma.contactGroupMember.findMany({
      where: { contactId },
      include: {
        group: true,
      },
    });

    return members.map(member => member.group);
  }

  async updateContactCount(groupId: string): Promise<ContactGroup> {
    // Note: We don't have a contactCount field in the schema, 
    // but we can calculate it dynamically when needed
    return this.findById(groupId) as Promise<ContactGroup>;
  }
}