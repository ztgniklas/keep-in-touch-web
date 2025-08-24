import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { backgroundSyncService } from '../background-sync.service';

// Mock fetch
global.fetch = vi.fn();

// Mock navigator and localStorage
const mockNavigator = {
  onLine: true
};

const mockLocalStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn()
};

Object.defineProperty(window, 'navigator', {
  value: mockNavigator,
  writable: true
});

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage,
  writable: true
});

// Mock document for visibility change events
Object.defineProperty(document, 'hidden', {
  value: false,
  writable: true
});

describe('BackgroundSyncService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockNavigator.onLine = true;
    mockLocalStorage.getItem.mockReturnValue(null);
    (global.fetch as any).mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('performBackgroundSync', () => {
    it('should not sync when offline', async () => {
      mockNavigator.onLine = false;
      
      const result = await backgroundSyncService.performBackgroundSync();
      
      expect(result.success).toBe(false);
      expect(result.syncedCount).toBe(0);
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('should perform sync when online', async () => {
      mockNavigator.onLine = true;
      
      // Mock server changes response
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([
          {
            type: 'contact',
            id: 'test-1',
            data: { name: 'Test Contact', updatedAt: new Date().toISOString() },
            timestamp: Date.now()
          }
        ])
      });

      // Mock local data check (no local version)
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 404
      });

      // Mock apply server change
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({})
      });

      const result = await backgroundSyncService.performBackgroundSync();
      
      expect(result.success).toBe(true);
      expect(result.syncedCount).toBe(1);
      expect(result.conflicts).toHaveLength(0);
    });

    it('should detect conflicts when local version is newer', async () => {
      mockNavigator.onLine = true;
      
      const serverTimestamp = Date.now() - 60000; // 1 minute ago
      const localTimestamp = Date.now(); // now
      
      // Mock server changes response
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([
          {
            type: 'contact',
            id: 'test-1',
            data: { name: 'Server Contact', updatedAt: new Date(serverTimestamp).toISOString() },
            timestamp: serverTimestamp
          }
        ])
      });

      // Mock local data check (has newer local version)
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          name: 'Local Contact',
          updatedAt: localTimestamp
        })
      });

      const result = await backgroundSyncService.performBackgroundSync();
      
      expect(result.success).toBe(true);
      expect(result.conflicts).toHaveLength(1);
      expect(result.conflicts[0]).toMatchObject({
        id: 'test-1',
        type: 'contact',
        localData: expect.objectContaining({ name: 'Local Contact' }),
        serverData: expect.objectContaining({ name: 'Server Contact' })
      });
    });
  });

  describe('getSyncStats', () => {
    it('should return sync statistics', () => {
      const stats = backgroundSyncService.getSyncStats();
      
      expect(stats).toHaveProperty('lastSync');
      expect(stats).toHaveProperty('isInProgress');
      expect(typeof stats.isInProgress).toBe('boolean');
    });
  });

  describe('triggerSync', () => {
    it('should manually trigger a sync', async () => {
      mockNavigator.onLine = true;
      
      // Mock empty server changes
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([])
      });

      const result = await backgroundSyncService.triggerSync();
      
      expect(result.success).toBe(true);
      expect(global.fetch).toHaveBeenCalled();
    });
  });

  describe('isSyncInProgress', () => {
    it('should return false initially', () => {
      expect(backgroundSyncService.isSyncInProgress()).toBe(false);
    });
  });

  describe('callback registration', () => {
    it('should register and unregister sync completion callbacks', () => {
      const callback = vi.fn();
      const unsubscribe = backgroundSyncService.onSyncComplete(callback);
      
      expect(typeof unsubscribe).toBe('function');
      
      // Test unsubscribe
      unsubscribe();
      expect(callback).not.toHaveBeenCalled();
    });

    it('should register and unregister conflict resolution callbacks', () => {
      const callback = vi.fn().mockResolvedValue([]);
      const unsubscribe = backgroundSyncService.onConflictResolution(callback);
      
      expect(typeof unsubscribe).toBe('function');
      
      // Test unsubscribe
      unsubscribe();
      expect(callback).not.toHaveBeenCalled();
    });
  });
});