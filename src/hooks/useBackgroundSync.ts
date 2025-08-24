import { useState, useEffect } from 'react';
import { backgroundSyncService, SyncResult } from '@/services/background-sync.service';

export interface UseBackgroundSyncReturn {
  isInProgress: boolean;
  lastSync: Date | null;
  lastResult: SyncResult | null;
  triggerSync: () => Promise<SyncResult>;
}

/**
 * Hook to manage background sync functionality
 */
export function useBackgroundSync(): UseBackgroundSyncReturn {
  const [isInProgress, setIsInProgress] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [lastResult, setLastResult] = useState<SyncResult | null>(null);

  useEffect(() => {
    // Initialize state
    const stats = backgroundSyncService.getSyncStats();
    setIsInProgress(stats.isInProgress);
    setLastSync(stats.lastSync);

    // Subscribe to sync completion
    const unsubscribe = backgroundSyncService.onSyncComplete((result) => {
      setLastResult(result);
      setIsInProgress(false);
      
      // Update last sync time if successful
      if (result.success) {
        setLastSync(new Date());
      }
    });

    // Poll for sync status changes
    const interval = setInterval(() => {
      const currentStats = backgroundSyncService.getSyncStats();
      setIsInProgress(currentStats.isInProgress);
      
      if (currentStats.lastSync && currentStats.lastSync !== lastSync) {
        setLastSync(currentStats.lastSync);
      }
    }, 1000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [lastSync]);

  const triggerSync = async (): Promise<SyncResult> => {
    setIsInProgress(true);
    try {
      const result = await backgroundSyncService.triggerSync();
      return result;
    } finally {
      // isInProgress will be set to false by the sync completion callback
    }
  };

  return {
    isInProgress,
    lastSync,
    lastResult,
    triggerSync
  };
}