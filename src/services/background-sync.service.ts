/**
 * Background Sync Service
 * Handles background synchronization of data when the app comes back online
 */

import { serviceWorkerService } from './service-worker.service';

export interface SyncConflict {
  id: string;
  type: 'contact' | 'reminder' | 'note' | 'group';
  localData: any;
  serverData: any;
  timestamp: number;
}

export interface SyncResult {
  success: boolean;
  conflicts: SyncConflict[];
  syncedCount: number;
  failedCount: number;
}

class BackgroundSyncService {
  private syncInProgress = false;
  private syncCallbacks: ((result: SyncResult) => void)[] = [];
  private conflictResolutionCallbacks: ((conflicts: SyncConflict[]) => Promise<SyncConflict[]>)[] = [];

  constructor() {
    this.initializeBackgroundSync();
  }

  /**
   * Initialize background sync listeners
   */
  private initializeBackgroundSync(): void {
    // Listen for online events to trigger sync
    window.addEventListener('online', () => {
      this.performBackgroundSync();
    });

    // Listen for visibility change to sync when app becomes active
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && navigator.onLine) {
        this.performBackgroundSync();
      }
    });

    // Periodic sync when online (every 5 minutes)
    setInterval(() => {
      if (navigator.onLine && !this.syncInProgress) {
        this.performBackgroundSync();
      }
    }, 5 * 60 * 1000);
  }

  /**
   * Perform background synchronization
   */
  async performBackgroundSync(): Promise<SyncResult> {
    if (this.syncInProgress || !navigator.onLine) {
      return {
        success: false,
        conflicts: [],
        syncedCount: 0,
        failedCount: 0
      };
    }

    this.syncInProgress = true;

    try {
      // First, sync pending local changes
      await serviceWorkerService.processSyncQueue();

      // Then, fetch and merge server changes
      const result = await this.syncServerChanges();
      
      this.notifySyncComplete(result);
      return result;
    } catch (error) {
      console.error('Background sync failed:', error);
      const failedResult: SyncResult = {
        success: false,
        conflicts: [],
        syncedCount: 0,
        failedCount: 1
      };
      this.notifySyncComplete(failedResult);
      return failedResult;
    } finally {
      this.syncInProgress = false;
    }
  }

  /**
   * Sync changes from server and detect conflicts
   */
  private async syncServerChanges(): Promise<SyncResult> {
    const result: SyncResult = {
      success: true,
      conflicts: [],
      syncedCount: 0,
      failedCount: 0
    };

    try {
      // Get last sync timestamp
      const lastSync = this.getLastSyncTimestamp();
      
      // Fetch changes from server since last sync
      const serverChanges = await this.fetchServerChanges(lastSync);
      
      // Process each change and detect conflicts
      for (const change of serverChanges) {
        try {
          const conflict = await this.processServerChange(change);
          if (conflict) {
            result.conflicts.push(conflict);
          } else {
            result.syncedCount++;
          }
        } catch (error) {
          console.error('Failed to process server change:', change, error);
          result.failedCount++;
        }
      }

      // Resolve conflicts if any
      if (result.conflicts.length > 0) {
        result.conflicts = await this.resolveConflicts(result.conflicts);
      }

      // Update last sync timestamp
      this.setLastSyncTimestamp(new Date());

    } catch (error) {
      console.error('Failed to sync server changes:', error);
      result.success = false;
      result.failedCount++;
    }

    return result;
  }

  /**
   * Fetch changes from server since last sync
   */
  private async fetchServerChanges(since: Date | null): Promise<any[]> {
    const params = new URLSearchParams();
    if (since) {
      params.append('since', since.toISOString());
    }

    const response = await fetch(`/api/sync/changes?${params}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch server changes: ${response.statusText}`);
    }

    return await response.json();
  }

  /**
   * Process a single server change and detect conflicts
   */
  private async processServerChange(serverChange: any): Promise<SyncConflict | null> {
    const { type, id, data, timestamp } = serverChange;

    // Get local version if it exists
    const localData = await this.getLocalData(type, id);
    
    if (localData && localData.updatedAt > timestamp) {
      // Local version is newer - conflict detected
      return {
        id,
        type,
        localData,
        serverData: data,
        timestamp
      };
    }

    // No conflict - apply server change
    await this.applyServerChange(type, id, data);
    return null;
  }

  /**
   * Get local data for conflict detection
   */
  private async getLocalData(type: string, id: string): Promise<any | null> {
    try {
      const response = await fetch(`/api/${type}s/${id}`);
      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      console.warn('Failed to get local data for conflict detection:', error);
    }
    return null;
  }

  /**
   * Apply server change to local data
   */
  private async applyServerChange(type: string, id: string, data: any): Promise<void> {
    const endpoint = `/api/${type}s/${id}`;
    const method = data ? 'PUT' : 'DELETE';
    
    const response = await fetch(endpoint, {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
      body: data ? JSON.stringify(data) : undefined
    });

    if (!response.ok) {
      throw new Error(`Failed to apply server change: ${response.statusText}`);
    }
  }

  /**
   * Resolve conflicts using registered conflict resolution strategies
   */
  private async resolveConflicts(conflicts: SyncConflict[]): Promise<SyncConflict[]> {
    let remainingConflicts = [...conflicts];

    for (const resolver of this.conflictResolutionCallbacks) {
      try {
        remainingConflicts = await resolver(remainingConflicts);
      } catch (error) {
        console.error('Conflict resolution failed:', error);
      }
    }

    return remainingConflicts;
  }

  /**
   * Register a conflict resolution callback
   */
  onConflictResolution(callback: (conflicts: SyncConflict[]) => Promise<SyncConflict[]>): () => void {
    this.conflictResolutionCallbacks.push(callback);
    
    return () => {
      const index = this.conflictResolutionCallbacks.indexOf(callback);
      if (index > -1) {
        this.conflictResolutionCallbacks.splice(index, 1);
      }
    };
  }

  /**
   * Register a sync completion callback
   */
  onSyncComplete(callback: (result: SyncResult) => void): () => void {
    this.syncCallbacks.push(callback);
    
    return () => {
      const index = this.syncCallbacks.indexOf(callback);
      if (index > -1) {
        this.syncCallbacks.splice(index, 1);
      }
    };
  }

  /**
   * Manually trigger a sync
   */
  async triggerSync(): Promise<SyncResult> {
    return await this.performBackgroundSync();
  }

  /**
   * Check if sync is currently in progress
   */
  isSyncInProgress(): boolean {
    return this.syncInProgress;
  }

  /**
   * Get sync statistics
   */
  getSyncStats(): { lastSync: Date | null; isInProgress: boolean } {
    return {
      lastSync: this.getLastSyncTimestamp(),
      isInProgress: this.syncInProgress
    };
  }

  private notifySyncComplete(result: SyncResult): void {
    this.syncCallbacks.forEach(callback => {
      try {
        callback(result);
      } catch (error) {
        console.error('Sync callback failed:', error);
      }
    });
  }

  private getLastSyncTimestamp(): Date | null {
    const timestamp = localStorage.getItem('last-background-sync');
    return timestamp ? new Date(timestamp) : null;
  }

  private setLastSyncTimestamp(date: Date): void {
    localStorage.setItem('last-background-sync', date.toISOString());
  }
}

export const backgroundSyncService = new BackgroundSyncService();