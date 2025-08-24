import { serviceWorkerService } from '@/services/service-worker.service';
import type { Contact, Reminder, Note, ContactGroup } from '@/types/models';

/**
 * Utility functions to integrate offline sync with existing services
 */

export async function syncContactOperation(
  action: 'create' | 'update' | 'delete',
  contact: Contact
): Promise<void> {
  await serviceWorkerService.addToSyncQueue({
    type: 'contact',
    action,
    data: contact
  });
}

export async function syncReminderOperation(
  action: 'create' | 'update' | 'delete',
  reminder: Reminder
): Promise<void> {
  await serviceWorkerService.addToSyncQueue({
    type: 'reminder',
    action,
    data: reminder
  });
}

export async function syncNoteOperation(
  action: 'create' | 'update' | 'delete',
  note: Note
): Promise<void> {
  await serviceWorkerService.addToSyncQueue({
    type: 'note',
    action,
    data: note
  });
}

export async function syncGroupOperation(
  action: 'create' | 'update' | 'delete',
  group: ContactGroup
): Promise<void> {
  await serviceWorkerService.addToSyncQueue({
    type: 'group',
    action,
    data: group
  });
}

/**
 * Wrapper function to handle operations that might fail offline
 */
export async function withOfflineSupport<T>(
  operation: () => Promise<T>,
  fallback?: () => Promise<T>
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    // If we're offline and have a fallback, use it
    if (!navigator.onLine && fallback) {
      return await fallback();
    }
    throw error;
  }
}

/**
 * Check if we should use offline-first approach
 */
export function shouldUseOfflineFirst(): boolean {
  return !navigator.onLine || 
         (navigator.connection && navigator.connection.effectiveType === 'slow-2g');
}