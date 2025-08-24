import React, { useState, useEffect } from 'react';
import { Download, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ServiceWorkerUpdate() {
  const [showUpdate, setShowUpdate] = useState(false);

  useEffect(() => {
    const handleUpdateAvailable = () => {
      setShowUpdate(true);
    };

    window.addEventListener('sw-update-available', handleUpdateAvailable);

    return () => {
      window.removeEventListener('sw-update-available', handleUpdateAvailable);
    };
  }, []);

  const handleUpdate = () => {
    window.location.reload();
  };

  const handleDismiss = () => {
    setShowUpdate(false);
  };

  if (!showUpdate) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-sm bg-blue-600 text-white p-4 rounded-lg shadow-lg z-50">
      <div className="flex items-start gap-3">
        <Download className="h-5 w-5 mt-0.5 flex-shrink-0" />
        
        <div className="flex-1">
          <h3 className="font-medium mb-1">Update Available</h3>
          <p className="text-sm text-blue-100 mb-3">
            A new version of the app is ready. Refresh to get the latest features and improvements.
          </p>
          
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={handleUpdate}
              className="bg-white text-blue-600 hover:bg-blue-50"
            >
              Update Now
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleDismiss}
              className="text-blue-100 hover:text-white hover:bg-blue-700"
            >
              Later
            </Button>
          </div>
        </div>
        
        <Button
          size="sm"
          variant="ghost"
          onClick={handleDismiss}
          className="text-blue-100 hover:text-white hover:bg-blue-700 p-1"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}