import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useOffline } from '../useOffline';
import { serviceWorkerService } from '@/services/service-worker.service';

// Mock the service worker service
vi.mock('@/services/service-worker.service', () => ({
  serviceWorkerService: {
    getOfflineStatus: vi.fn(),
    onOfflineStatusChange: vi.fn(),
    processSyncQueue: vi.fn(),
    clearCache: vi.fn(),
    getCacheInfo: vi.fn()
  }
}));

const mockServiceWorkerService = serviceWorkerService as any;

describe('useOffline', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    mockServiceWorkerService.getOfflineStatus.mockReturnValue({
      isOnline: true,
      lastSync: null,
      pendingSyncCount: 0
    });
    
    mockServiceWorkerService.onOfflineStatusChange.mockReturnValue(() => {});
  });

  it('should return initial offline status', () => {
    const { result } = renderHook(() => useOffline());

    expect(result.current.isOnline).toBe(true);
    expect(result.current.isOffline).toBe(false);
    expect(result.current.lastSync).toBeNull();
    expect(result.current.pendingSyncCount).toBe(0);
  });

  it('should update status when offline', () => {
    mockServiceWorkerService.getOfflineStatus.mockReturnValue({
      isOnline: false,
      lastSync: new Date('2023-01-01'),
      pendingSyncCount: 3
    });

    const { result } = renderHook(() => useOffline());

    expect(result.current.isOnline).toBe(false);
    expect(result.current.isOffline).toBe(true);
    expect(result.current.pendingSyncCount).toBe(3);
  });

  it('should call syncNow when requested', async () => {
    const { result } = renderHook(() => useOffline());

    await act(async () => {
      await result.current.syncNow();
    });

    expect(mockServiceWorkerService.processSyncQueue).toHaveBeenCalled();
  });

  it('should call clearCache when requested', async () => {
    const { result } = renderHook(() => useOffline());

    await act(async () => {
      await result.current.clearCache();
    });

    expect(mockServiceWorkerService.clearCache).toHaveBeenCalled();
  });

  it('should call getCacheInfo when requested', async () => {
    mockServiceWorkerService.getCacheInfo.mockResolvedValue({
      size: 1024,
      entries: 10
    });

    const { result } = renderHook(() => useOffline());

    let cacheInfo;
    await act(async () => {
      cacheInfo = await result.current.getCacheInfo();
    });

    expect(cacheInfo).toEqual({ size: 1024, entries: 10 });
    expect(mockServiceWorkerService.getCacheInfo).toHaveBeenCalled();
  });

  it('should subscribe to status changes on mount', () => {
    renderHook(() => useOffline());

    expect(mockServiceWorkerService.onOfflineStatusChange).toHaveBeenCalled();
  });

  it('should unsubscribe on unmount', () => {
    const unsubscribe = vi.fn();
    mockServiceWorkerService.onOfflineStatusChange.mockReturnValue(unsubscribe);

    const { unmount } = renderHook(() => useOffline());
    unmount();

    expect(unsubscribe).toHaveBeenCalled();
  });
});