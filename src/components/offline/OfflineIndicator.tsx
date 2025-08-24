import React from 'react';
import { WifiOff, Wifi, RefreshCw, Clock } from 'lucide-react';
import { useOffline } from '@/hooks/useOffline';
import { Button } from '@/components/ui/button';
import { formatDistanceToNow } from 'date-fns';

interface OfflineIndicatorProps {
  className?: string;
}

export function OfflineIndicator({ className = '' }: OfflineIndicatorProps) {
  const { isOnline, isOffline, lastSync, pendingSyncCount, syncNow } = useOffline();

  if (isOnline && pendingSyncCount === 0) {
    return null; // Don't show anything when online and no pending syncs
  }

  return (
    <div className={`flex items-center gap-2 p-2 rounded-lg border ${className} ${
      isOffline ? 'bg-red-50 border-red-200 text-red-700' : 'bg-yellow-50 border-yellow-200 text-yellow-700'
    }`}>
      {isOffline ? (
        <WifiOff className="h-4 w-4" />
      ) : (
        <Wifi className="h-4 w-4" />
      )}
      
      <div className="flex-1 text-sm">
        {isOffline ? (
          <span>You're offline</span>
        ) : (
          <span>Syncing changes...</span>
        )}
        
        {pendingSyncCount > 0 && (
          <span className="ml-1">
            ({pendingSyncCount} pending)
          </span>
        )}
        
        {lastSync && (
          <div className="text-xs opacity-75 flex items-center gap-1 mt-1">
            <Clock className="h-3 w-3" />
            Last sync: {formatDistanceToNow(lastSync, { addSuffix: true })}
          </div>
        )}
      </div>

      {isOnline && pendingSyncCount > 0 && (
        <Button
          size="sm"
          variant="outline"
          onClick={syncNow}
          className="h-6 px-2 text-xs"
        >
          <RefreshCw className="h-3 w-3 mr-1" />
          Sync Now
        </Button>
      )}
    </div>
  );
}