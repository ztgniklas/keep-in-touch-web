import React, { useState, useEffect } from 'react';
import { Smartphone, Download, CheckCircle, Share, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { pwaInstallService, PWAInstallStatus } from '@/services/pwa-install.service';

interface PWAStatusProps {
  className?: string;
}

export function PWAStatus({ className = '' }: PWAStatusProps) {
  const [installStatus, setInstallStatus] = useState<PWAInstallStatus>(() => 
    pwaInstallService.getInstallStatus()
  );
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    const unsubscribe = pwaInstallService.onInstallStatusChange(setInstallStatus);
    return unsubscribe;
  }, []);

  const handleInstall = async () => {
    setIsInstalling(true);
    try {
      await pwaInstallService.showInstallPrompt();
    } catch (error) {
      console.error('Installation failed:', error);
    } finally {
      setIsInstalling(false);
    }
  };

  const handleShare = async () => {
    const shared = await pwaInstallService.shareApp();
    if (!shared) {
      // Fallback to copying URL
      try {
        await navigator.clipboard.writeText(window.location.origin);
        // You could show a toast notification here
      } catch (error) {
        console.error('Failed to copy URL:', error);
      }
    }
  };

  const getStatusIcon = () => {
    if (installStatus.isInstalled) {
      return <CheckCircle className="h-5 w-5 text-green-600" />;
    }
    if (installStatus.canInstall) {
      return <Download className="h-5 w-5 text-blue-600" />;
    }
    return <Smartphone className="h-5 w-5 text-gray-400" />;
  };

  const getStatusText = () => {
    if (installStatus.isInstalled) {
      return 'App is installed';
    }
    if (installStatus.canInstall) {
      return 'App can be installed';
    }
    return 'Installation not available';
  };

  const getStatusDescription = () => {
    if (installStatus.isInstalled) {
      return 'You\'re using the installed version of Keep in Touch. Enjoy offline access and quick launch!';
    }
    if (installStatus.canInstall) {
      return 'Install the app for offline access, push notifications, and a native app experience.';
    }
    return pwaInstallService.getInstallInstructions();
  };

  return (
    <div className={`border rounded-lg p-4 ${className}`}>
      <div className="flex items-start gap-3">
        {getStatusIcon()}
        
        <div className="flex-1">
          <h3 className="font-medium text-gray-900 mb-1">
            Progressive Web App
          </h3>
          
          <p className="text-sm text-gray-600 mb-1">
            {getStatusText()}
          </p>
          
          <p className="text-xs text-gray-500 mb-3">
            {getStatusDescription()}
          </p>
          
          <div className="flex gap-2">
            {installStatus.canInstall && (
              <Button
                size="sm"
                onClick={handleInstall}
                disabled={isInstalling}
                className="flex items-center gap-1"
              >
                <Download className="h-3 w-3" />
                {isInstalling ? 'Installing...' : 'Install App'}
              </Button>
            )}
            
            <Button
              size="sm"
              variant="outline"
              onClick={handleShare}
              className="flex items-center gap-1"
            >
              <Share className="h-3 w-3" />
              Share App
            </Button>
          </div>
          
          {installStatus.isStandalone && (
            <div className="mt-3 p-2 bg-green-50 border border-green-200 rounded text-xs text-green-700 flex items-center gap-1">
              <Info className="h-3 w-3" />
              Running in standalone mode
            </div>
          )}
        </div>
      </div>
      
      <div className="mt-4 pt-4 border-t">
        <h4 className="text-sm font-medium text-gray-900 mb-2">PWA Features</h4>
        <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
          <div className="flex items-center gap-1">
            <CheckCircle className="h-3 w-3 text-green-500" />
            Offline access
          </div>
          <div className="flex items-center gap-1">
            <CheckCircle className="h-3 w-3 text-green-500" />
            Background sync
          </div>
          <div className="flex items-center gap-1">
            <CheckCircle className="h-3 w-3 text-green-500" />
            Push notifications
          </div>
          <div className="flex items-center gap-1">
            <CheckCircle className="h-3 w-3 text-green-500" />
            Native app feel
          </div>
        </div>
      </div>
    </div>
  );
}