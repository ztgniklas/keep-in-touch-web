import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { serviceWorkerService } from '../service-worker.service';

// Mock navigator and localStorage
const mockNavigator = {
  onLine: true,
  serviceWorker: {
    register: vi.fn(),
    controller: null
  }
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

// Mock crypto.randomUUID
Object.defineProperty(window, 'crypto', {
  value: {
    randomUUID: vi.fn(() => 'test-uuid-123')
  }
});

describe('ServiceWorkerService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockNavigator.onLine = true;
    mockLocalStorage.getItem.mockReturnValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('isOnline', () => {
    it('should return true when navigator.onLine is true', () => {
      mockNavigator.onLine = true;
      expect(serviceWorkerService.isOnline()).toBe(true);
    });

    it('should return false when navigator.onLine is false', () => {
      mockNavigator.onLine = false;
      expect(serviceWorkerService.isOnline()).toBe(false);
    });
  });

  describe('getOfflineStatus', () => {
    it('should return correct offline status', () => {
      mockNavigator.onLine = true;
      const status = serviceWorkerService.getOfflineStatus();
      
      expect(status.isOnline).toBe(true);
      expect(status.lastSync).toBeNull();
      expect(status.pendingSyncCount).toBe(0);
    });

    it('should return offline status when offline', () => {
      mockNavigator.onLine = false;
      const status = serviceWorkerService.getOfflineStatus();
      
      expect(status.isOnline).toBe(false);
    });
  });

  describe('addToSyncQueue', () => {
    it('should add item to sync queue', async () => {
      const syncData = {
        type: 'contact' as const,
        action: 'create' as const,
        data: { name: 'Test Contact' }
      };

      await serviceWorkerService.addToSyncQueue(syncData);

      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        'sync-queue',
        expect.stringContaining('Test Contact')
      );
    });

    it('should generate unique ID and timestamp', async () => {
      const syncData = {
        type: 'contact' as const,
        action: 'create' as const,
        data: { name: 'Test Contact' }
      };

      await serviceWorkerService.addToSyncQueue(syncData);

      const savedData = mockLocalStorage.setItem.mock.calls[0][1];
      const parsedData = JSON.parse(savedData);
      
      expect(parsedData[0]).toMatchObject({
        ...syncData,
        id: 'test-uuid-123',
        timestamp: expect.any(Number)
      });
    });
  });

  describe('onOfflineStatusChange', () => {
    it('should register callback and return unsubscribe function', () => {
      const callback = vi.fn();
      const unsubscribe = serviceWorkerService.onOfflineStatusChange(callback);
      
      expect(typeof unsubscribe).toBe('function');
      
      // Test unsubscribe
      unsubscribe();
      expect(callback).not.toHaveBeenCalled();
    });
  });

  describe('register', () => {
    it('should register service worker when supported', async () => {
      const mockRegistration = {
        addEventListener: vi.fn()
      };
      mockNavigator.serviceWorker.register.mockResolvedValue(mockRegistration);

      await serviceWorkerService.register();

      expect(mockNavigator.serviceWorker.register).toHaveBeenCalledWith('/sw.js');
    });

    it('should handle registration errors gracefully', async () => {
      mockNavigator.serviceWorker.register.mockRejectedValue(new Error('Registration failed'));
      
      // Should not throw
      await expect(serviceWorkerService.register()).resolves.toBeUndefined();
    });
  });

  describe('processSyncQueue', () => {
    beforeEach(() => {
      // Mock fetch for sync operations
      global.fetch = vi.fn();
    });

    it('should not process queue when offline', async () => {
      mockNavigator.onLine = false;
      
      await serviceWorkerService.processSyncQueue();
      
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('should process queue items when online', async () => {
      mockNavigator.onLine = true;
      
      // Mock existing queue
      mockLocalStorage.getItem.mockReturnValue(JSON.stringify([
        {
          id: 'test-1',
          type: 'contact',
          action: 'create',
          data: { name: 'Test Contact' },
          timestamp: Date.now()
        }
      ]));

      (global.fetch as any).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({})
      });

      await serviceWorkerService.processSyncQueue();

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/contacts',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'Test Contact' })
        })
      );
    });
  });
});