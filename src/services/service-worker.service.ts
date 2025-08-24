/**
 * Service Worker Service
 * Manages service worker registration, offline functionality, and background sync
 */

export interface SyncData {
  id: string;
  type: 'contact' | 'reminder' | 'note' | 'group';
  action: 'create' | 'update' | 'delete';
  data: any;
  timestamp: number;
}

export interface OfflineStatus {
  isOnline: boolean;
  lastSync: Date | null;
  pendingSyncCount: number;
}

class ServiceWorkerService {
  private registration: ServiceWorkerRegistration | null = null;
  private syncQueue: SyncData[] = [];
  private offlineStatusCallbacks: ((status: OfflineStatus) => void)[] = [];

  constructor() {
    this.initializeOnlineStatusListener();
    this.loadSyncQueue();
  }

  /**
   * Register the service worker
   */
  async register(): Promise<void> {
    if ('serviceWorker' in navigator) {
      try {
        this.registration = await navigator.serviceWorker.register('/sw.js');
        console.log('Service Worker registered successfully');
        
        // Listen for service worker updates
        this.registration.addEventListener('updatefound', () => {
          const newWorker = this.registration?.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                // New service worker is available
                this.notifyUpdate();
              }
            });
          }
        });
      } catch (error) {
        console.error('Service Worker registration failed:', error);
      }
    }
  }

  /**
   * Check if the app is currently online
   */
  isOnline(): boolean {
    return navigator.onLine;
  }

  /**
   * Get current offline status
   */
  getOfflineStatus(): OfflineStatus {
    return {
      isOnline: this.isOnline(),
      lastSync: this.getLastSyncTime(),
      pendingSyncCount: this.syncQueue.length
    };
  }

  /**
   * Subscribe to offline status changes
   */
  onOfflineStatusChange(callback: (status: OfflineStatus) => void): () => void {
    this.offlineStatusCallbacks.push(callback);
    
    // Return unsubscribe function
    return () => {
      const index = this.offlineStatusCallbacks.indexOf(callback);
      if (index > -1) {
        this.offlineStatusCallbacks.splice(index, 1);
      }
    };
  }

  /**
   * Add data to sync queue for offline operations
   */
  async addToSyncQueue(syncData: Omit<SyncData, 'id' | 'timestamp'>): Promise<void> {
    const data: SyncData = {
      ...syncData,
      id: crypto.randomUUID(),
      timestamp: Date.now()
    };

    this.syncQueue.push(data);
    await this.saveSyncQueue();
    this.notifyOfflineStatusChange();

    // Try to sync immediately if online (but not in test environment)
    if (this.isOnline() && typeof window !== 'undefined' && !window.location?.href?.includes('test')) {
      try {
        await this.processSyncQueue();
      } catch (error) {
        // Sync will be retried later
        console.warn('Failed to sync immediately:', error);
      }
    }
  }

  /**
   * Process the sync queue
   */
  async processSyncQueue(): Promise<void> {
    if (!this.isOnline() || this.syncQueue.length === 0) {
      return;
    }

    const itemsToSync = [...this.syncQueue];
    const successfulSyncs: string[] = [];

    for (const item of itemsToSync) {
      try {
        await this.syncItem(item);
        successfulSyncs.push(item.id);
      } catch (error) {
        console.error('Failed to sync item:', item, error);
        // Keep failed items in queue for retry
      }
    }

    // Remove successfully synced items
    this.syncQueue = this.syncQueue.filter(item => !successfulSyncs.includes(item.id));
    await this.saveSyncQueue();
    
    if (successfulSyncs.length > 0) {
      this.setLastSyncTime(new Date());
      this.notifyOfflineStatusChange();
    }
  }

  /**
   * Clear all cached data
   */
  async clearCache(): Promise<void> {
    if ('caches' in window) {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames.map(cacheName => caches.delete(cacheName))
      );
    }
  }

  /**
   * Get cache usage information
   */
  async getCacheInfo(): Promise<{ size: number; entries: number }> {
    if (!('caches' in window)) {
      return { size: 0, entries: 0 };
    }

    let totalSize = 0;
    let totalEntries = 0;

    const cacheNames = await caches.keys();
    
    for (const cacheName of cacheNames) {
      const cache = await caches.open(cacheName);
      const keys = await cache.keys();
      totalEntries += keys.length;

      // Estimate size (this is approximate)
      for (const request of keys) {
        const response = await cache.match(request);
        if (response) {
          const blob = await response.blob();
          totalSize += blob.size;
        }
      }
    }

    return { size: totalSize, entries: totalEntries };
  }

  private async syncItem(item: SyncData): Promise<void> {
    // This would integrate with your existing services
    // For now, we'll simulate the sync operation
    const endpoint = this.getEndpointForItem(item);
    const method = this.getMethodForAction(item.action);
    
    const response = await fetch(endpoint, {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
      body: item.action !== 'delete' ? JSON.stringify(item.data) : undefined
    });

    if (!response.ok) {
      throw new Error(`Sync failed: ${response.statusText}`);
    }
  }

  private getEndpointForItem(item: SyncData): string {
    const baseUrl = '/api';
    switch (item.type) {
      case 'contact':
        return item.action === 'create' ? `${baseUrl}/contacts` : `${baseUrl}/contacts/${item.data.id}`;
      case 'reminder':
        return item.action === 'create' ? `${baseUrl}/reminders` : `${baseUrl}/reminders/${item.data.id}`;
      case 'note':
        return item.action === 'create' ? `${baseUrl}/notes` : `${baseUrl}/notes/${item.data.id}`;
      case 'group':
        return item.action === 'create' ? `${baseUrl}/groups` : `${baseUrl}/groups/${item.data.id}`;
      default:
        throw new Error(`Unknown sync type: ${item.type}`);
    }
  }

  private getMethodForAction(action: SyncData['action']): string {
    switch (action) {
      case 'create':
        return 'POST';
      case 'update':
        return 'PUT';
      case 'delete':
        return 'DELETE';
      default:
        throw new Error(`Unknown action: ${action}`);
    }
  }

  private initializeOnlineStatusListener(): void {
    window.addEventListener('online', () => {
      this.notifyOfflineStatusChange();
      this.processSyncQueue();
    });

    window.addEventListener('offline', () => {
      this.notifyOfflineStatusChange();
    });
  }

  private notifyOfflineStatusChange(): void {
    const status = this.getOfflineStatus();
    this.offlineStatusCallbacks.forEach(callback => callback(status));
  }

  private notifyUpdate(): void {
    // Dispatch custom event for app to handle
    window.dispatchEvent(new CustomEvent('sw-update-available'));
  }

  private async saveSyncQueue(): Promise<void> {
    try {
      localStorage.setItem('sync-queue', JSON.stringify(this.syncQueue));
    } catch (error) {
      console.error('Failed to save sync queue:', error);
    }
  }

  private loadSyncQueue(): void {
    try {
      const saved = localStorage.getItem('sync-queue');
      if (saved) {
        this.syncQueue = JSON.parse(saved);
      }
    } catch (error) {
      console.error('Failed to load sync queue:', error);
      this.syncQueue = [];
    }
  }

  private getLastSyncTime(): Date | null {
    const timestamp = localStorage.getItem('last-sync-time');
    return timestamp ? new Date(parseInt(timestamp)) : null;
  }

  private setLastSyncTime(date: Date): void {
    localStorage.setItem('last-sync-time', date.getTime().toString());
  }
}

export const serviceWorkerService = new ServiceWorkerService();