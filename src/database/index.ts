// Mock Prisma client for browser environment
// This app uses IndexedDB for local storage instead of Prisma

const createMockPrismaClient = () => ({
  contact: {
    create: () => Promise.reject(new Error('Use ContactService instead of direct Prisma access')),
    findMany: () => Promise.reject(new Error('Use ContactService instead of direct Prisma access')),
    findUnique: () => Promise.reject(new Error('Use ContactService instead of direct Prisma access')),
    update: () => Promise.reject(new Error('Use ContactService instead of direct Prisma access')),
    delete: () => Promise.reject(new Error('Use ContactService instead of direct Prisma access')),
  },
  contactGroup: {
    create: () => Promise.reject(new Error('Use ContactGroupService instead of direct Prisma access')),
    findMany: () => Promise.reject(new Error('Use ContactGroupService instead of direct Prisma access')),
    findUnique: () => Promise.reject(new Error('Use ContactGroupService instead of direct Prisma access')),
    update: () => Promise.reject(new Error('Use ContactGroupService instead of direct Prisma access')),
    delete: () => Promise.reject(new Error('Use ContactGroupService instead of direct Prisma access')),
  },
  note: {
    create: () => Promise.reject(new Error('Use NoteService instead of direct Prisma access')),
    findMany: () => Promise.reject(new Error('Use NoteService instead of direct Prisma access')),
    findUnique: () => Promise.reject(new Error('Use NoteService instead of direct Prisma access')),
    update: () => Promise.reject(new Error('Use NoteService instead of direct Prisma access')),
    delete: () => Promise.reject(new Error('Use NoteService instead of direct Prisma access')),
  },
  reminder: {
    create: () => Promise.reject(new Error('Use ReminderService instead of direct Prisma access')),
    findMany: () => Promise.reject(new Error('Use ReminderService instead of direct Prisma access')),
    findUnique: () => Promise.reject(new Error('Use ReminderService instead of direct Prisma access')),
    update: () => Promise.reject(new Error('Use ReminderService instead of direct Prisma access')),
    delete: () => Promise.reject(new Error('Use ReminderService instead of direct Prisma access')),
  },
  $connect: () => Promise.resolve(),
  $disconnect: () => Promise.resolve(),
});

// Create mock prisma instance
const prisma = createMockPrismaClient();

export { prisma };

// Export all repositories
export * from './repositories';

// Export IndexedDB cache service
export * from './indexeddb/cache.service';
export * from './indexeddb';

// Export the main database service
export * from './database.service';

export default prisma;