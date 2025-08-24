import React, { useState } from 'react';
import { AlertTriangle, Clock, User, Server } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SyncConflict } from '@/services/background-sync.service';
import { formatDistanceToNow } from 'date-fns';

interface ConflictResolutionProps {
  conflicts: SyncConflict[];
  onResolve: (resolutions: { conflictId: string; resolution: 'local' | 'server' | 'merge' }[]) => void;
  onCancel: () => void;
}

export function ConflictResolution({ conflicts, onResolve, onCancel }: ConflictResolutionProps) {
  const [resolutions, setResolutions] = useState<Record<string, 'local' | 'server' | 'merge'>>({});

  const handleResolutionChange = (conflictId: string, resolution: 'local' | 'server' | 'merge') => {
    setResolutions(prev => ({
      ...prev,
      [conflictId]: resolution
    }));
  };

  const handleResolveAll = () => {
    const resolvedConflicts = conflicts.map(conflict => ({
      conflictId: conflict.id,
      resolution: resolutions[conflict.id] || 'local'
    }));
    onResolve(resolvedConflicts);
  };

  const handleUseLocalForAll = () => {
    const resolvedConflicts = conflicts.map(conflict => ({
      conflictId: conflict.id,
      resolution: 'local' as const
    }));
    onResolve(resolvedConflicts);
  };

  const handleUseServerForAll = () => {
    const resolvedConflicts = conflicts.map(conflict => ({
      conflictId: conflict.id,
      resolution: 'server' as const
    }));
    onResolve(resolvedConflicts);
  };

  const getDisplayName = (conflict: SyncConflict): string => {
    const data = conflict.localData || conflict.serverData;
    return data?.name || data?.title || `${conflict.type} ${conflict.id}`;
  };

  const getConflictDescription = (conflict: SyncConflict): string => {
    const localTime = conflict.localData?.updatedAt ? new Date(conflict.localData.updatedAt) : null;
    const serverTime = new Date(conflict.timestamp);
    
    if (localTime) {
      return `Local version updated ${formatDistanceToNow(localTime, { addSuffix: true })}, server version updated ${formatDistanceToNow(serverTime, { addSuffix: true })}`;
    }
    
    return `Server version updated ${formatDistanceToNow(serverTime, { addSuffix: true })}`;
  };

  return (
    <Dialog open={true} onOpenChange={() => onCancel()}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-yellow-600" />
            Sync Conflicts Detected
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            The following items have been modified both locally and on the server. 
            Please choose which version to keep for each item.
          </p>

          <div className="space-y-4">
            {conflicts.map((conflict) => (
              <div key={conflict.id} className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium">{getDisplayName(conflict)}</h3>
                  <span className="text-xs text-gray-500 capitalize">{conflict.type}</span>
                </div>
                
                <p className="text-sm text-gray-600">
                  {getConflictDescription(conflict)}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Local Version */}
                  <div className="border rounded p-3 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <User className="h-4 w-4 text-blue-600" />
                      Local Version
                      {conflict.localData?.updatedAt && (
                        <span className="text-xs text-gray-500">
                          <Clock className="h-3 w-3 inline mr-1" />
                          {formatDistanceToNow(new Date(conflict.localData.updatedAt), { addSuffix: true })}
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-gray-700">
                      {conflict.localData ? (
                        <pre className="whitespace-pre-wrap text-xs bg-gray-50 p-2 rounded">
                          {JSON.stringify(conflict.localData, null, 2)}
                        </pre>
                      ) : (
                        <span className="text-gray-500 italic">Deleted locally</span>
                      )}
                    </div>
                  </div>

                  {/* Server Version */}
                  <div className="border rounded p-3 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <Server className="h-4 w-4 text-green-600" />
                      Server Version
                      <span className="text-xs text-gray-500">
                        <Clock className="h-3 w-3 inline mr-1" />
                        {formatDistanceToNow(new Date(conflict.timestamp), { addSuffix: true })}
                      </span>
                    </div>
                    <div className="text-sm text-gray-700">
                      {conflict.serverData ? (
                        <pre className="whitespace-pre-wrap text-xs bg-gray-50 p-2 rounded">
                          {JSON.stringify(conflict.serverData, null, 2)}
                        </pre>
                      ) : (
                        <span className="text-gray-500 italic">Deleted on server</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Resolution Options */}
                <div className="flex gap-2 pt-2">
                  <Button
                    size="sm"
                    variant={resolutions[conflict.id] === 'local' ? 'default' : 'outline'}
                    onClick={() => handleResolutionChange(conflict.id, 'local')}
                    className="flex items-center gap-1"
                  >
                    <User className="h-3 w-3" />
                    Keep Local
                  </Button>
                  <Button
                    size="sm"
                    variant={resolutions[conflict.id] === 'server' ? 'default' : 'outline'}
                    onClick={() => handleResolutionChange(conflict.id, 'server')}
                    className="flex items-center gap-1"
                  >
                    <Server className="h-3 w-3" />
                    Keep Server
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex justify-between pt-4 border-t">
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleUseLocalForAll}>
                Keep All Local
              </Button>
              <Button variant="outline" onClick={handleUseServerForAll}>
                Keep All Server
              </Button>
            </div>
            
            <div className="flex gap-2">
              <Button variant="outline" onClick={onCancel}>
                Cancel
              </Button>
              <Button onClick={handleResolveAll}>
                Resolve Conflicts
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}