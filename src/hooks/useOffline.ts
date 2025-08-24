import { useState, useEffect } from 'react';
import { serviceWorkerService, OfflineStatus } from '@/services/service-worker.service';

export interface UseOfflineReturn {
  isOnline: boolean;
  isOffline: boolean;
  lastSync: Date | null;
  pendingSyncCount: number;
  syncNow: () => Promise<void>;
  clearCache: () => Promise<void>;
  getCacheInfo: () => Promise<{ size: number; entries: number }>;
}

/**
 * Hook to manage offline functionality and sync status
 */
export function useOffline(): UseOfflineReturn {
  const [status, setStatus] = useState<OfflineStatus>(() => 
    serviceWorkerService.getOfflineStatus()
  );

  useEffect(() => {
    // Subscribe to offline status changes
    const unsubscribe = serviceWorkerService.onOfflineStatusChange(setStatus);

    // Initial status check
    setStatus(serviceWorkerService.getOfflineStatus());

    return unsubscribe;
  }, []);

  const syncNow = async (): Promise<void> => {
    await serviceWorkerService.processSyncQueue();
  };

  const clearCache = async (): Promise<void> => {
    await serviceWorkerService.clearCache();
  };

  const getCacheInfo = async (): Promise<{ size: number; entries: number }> => {
    return await serviceWorkerService.getCacheInfo();
  };

  return {
    isOnline: status.isOnline,
    isOffline: !status.isOnline,
    lastSync: status.lastSync,
    pendingSyncCount: status.pendingSyncCount,
    syncNow,
    clearCache,
    getCacheInfo
  };
}