import React, { useState, useEffect } from 'react';
import { RefreshCw, CheckCircle, AlertTriangle, XCircle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { backgroundSyncService, SyncResult, SyncConflict } from '@/services/background-sync.service';
import { ConflictResolution } from './ConflictResolution';
import { formatDistanceToNow } from 'date-fns';

interface SyncStatusProps {
  className?: string;
}

export function SyncStatus({ className = '' }: SyncStatusProps) {
  const [syncStats, setSyncStats] = useState(() => backgroundSyncService.getSyncStats());
  const [lastSyncResult, setLastSyncResult] = useState<SyncResult | null>(null);
  const [conflicts, setConflicts] = useState<SyncConflict[]>([]);
  const [showConflictResolution, setShowConflictResolution] = useState(false);

  useEffect(() => {
    // Subscribe to sync completion
    const unsubscribeSync = backgroundSyncService.onSyncComplete((result) => {
      setLastSyncResult(result);
      setSyncStats(backgroundSyncService.getSyncStats());
      
      if (result.conflicts.length > 0) {
        setConflicts(result.conflicts);
        setShowConflictResolution(true);
      }
    });

    // Subscribe to conflict resolution
    const unsubscribeConflicts = backgroundSyncService.onConflictResolution(async (conflicts) => {
      // Auto-resolve simple conflicts (prefer local changes)
      const autoResolved: SyncConflict[] = [];
      const needsUserInput: SyncConflict[] = [];

      conflicts.forEach(conflict => {
        // Auto-resolve if local version is significantly newer
        const localTime = conflict.localData?.updatedAt ? new Date(conflict.localData.updatedAt) : null;
        const serverTime = new Date(conflict.timestamp);
        
        if (localTime && (localTime.getTime() - serverTime.getTime()) > 60000) { // 1 minute difference
          autoResolved.push(conflict);
        } else {
          needsUserInput.push(conflict);
        }
      });

      // Apply auto-resolutions (keep local)
      for (const conflict of autoResolved) {
        try {
          await applyConflictResolution(conflict.id, 'local');
        } catch (error) {
          console.error('Failed to auto-resolve conflict:', error);
          needsUserInput.push(conflict);
        }
      }

      return needsUserInput;
    });

    // Update stats periodically
    const interval = setInterval(() => {
      setSyncStats(backgroundSyncService.getSyncStats());
    }, 1000);

    return () => {
      unsubscribeSync();
      unsubscribeConflicts();
      clearInterval(interval);
    };
  }, []);

  const handleManualSync = async () => {
    try {
      await backgroundSyncService.triggerSync();
    } catch (error) {
      console.error('Manual sync failed:', error);
    }
  };

  const handleResolveConflicts = async (resolutions: { conflictId: string; resolution: 'local' | 'server' | 'merge' }[]) => {
    try {
      for (const { conflictId, resolution } of resolutions) {
        await applyConflictResolution(conflictId, resolution);
      }
      setShowConflictResolution(false);
      setConflicts([]);
    } catch (error) {
      console.error('Failed to resolve conflicts:', error);
    }
  };

  const applyConflictResolution = async (conflictId: string, resolution: 'local' | 'server' | 'merge') => {
    const conflict = conflicts.find(c => c.id === conflictId);
    if (!conflict) return;

    const endpoint = `/api/${conflict.type}s/${conflict.id}`;
    const data = resolution === 'local' ? conflict.localData : conflict.serverData;
    
    if (data) {
      const response = await fetch(endpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      if (!response.ok) {
        throw new Error(`Failed to resolve conflict: ${response.statusText}`);
      }
    }
  };

  const getSyncStatusIcon = () => {
    if (syncStats.isInProgress) {
      return <RefreshCw className="h-4 w-4 animate-spin text-blue-600" />;
    }
    
    if (lastSyncResult) {
      if (lastSyncResult.conflicts.length > 0) {
        return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
      }
      if (lastSyncResult.success) {
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      }
      return <XCircle className="h-4 w-4 text-red-600" />;
    }
    
    return <Clock className="h-4 w-4 text-gray-400" />;
  };

  const getSyncStatusText = () => {
    if (syncStats.isInProgress) {
      return 'Syncing...';
    }
    
    if (lastSyncResult) {
      if (lastSyncResult.conflicts.length > 0) {
        return `${lastSyncResult.conflicts.length} conflicts need resolution`;
      }
      if (lastSyncResult.success) {
        return `Synced ${lastSyncResult.syncedCount} items`;
      }
      return 'Sync failed';
    }
    
    if (syncStats.lastSync) {
      return `Last sync: ${formatDistanceToNow(syncStats.lastSync, { addSuffix: true })}`;
    }
    
    return 'Never synced';
  };

  // Don't show if sync is working fine and no conflicts
  if (!syncStats.isInProgress && (!lastSyncResult || (lastSyncResult.success && lastSyncResult.conflicts.length === 0))) {
    return null;
  }

  return (
    <>
      <div className={`flex items-center gap-2 p-2 rounded-lg border bg-white ${className}`}>
        {getSyncStatusIcon()}
        
        <div className="flex-1 text-sm">
          <span>{getSyncStatusText()}</span>
          
          {lastSyncResult && lastSyncResult.failedCount > 0 && (
            <div className="text-xs text-red-600 mt-1">
              {lastSyncResult.failedCount} items failed to sync
            </div>
          )}
        </div>

        {!syncStats.isInProgress && (
          <Button
            size="sm"
            variant="outline"
            onClick={handleManualSync}
            className="h-6 px-2 text-xs"
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            Sync
          </Button>
        )}

        {lastSyncResult && lastSyncResult.conflicts.length > 0 && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowConflictResolution(true)}
            className="h-6 px-2 text-xs bg-yellow-50 border-yellow-200 text-yellow-700 hover:bg-yellow-100"
          >
            <AlertTriangle className="h-3 w-3 mr-1" />
            Resolve
          </Button>
        )}
      </div>

      {showConflictResolution && conflicts.length > 0 && (
        <ConflictResolution
          conflicts={conflicts}
          onResolve={handleResolveConflicts}
          onCancel={() => setShowConflictResolution(false)}
        />
      )}
    </>
  );
}