import React, { useState, useEffect } from 'react';
import { Download, X, Share, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { pwaInstallService, PWAInstallStatus } from '@/services/pwa-install.service';

interface InstallPromptProps {
  className?: string;
}

export function InstallPrompt({ className = '' }: InstallPromptProps) {
  const [installStatus, setInstallStatus] = useState<PWAInstallStatus>(() => 
    pwaInstallService.getInstallStatus()
  );
  const [showPrompt, setShowPrompt] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    // Subscribe to install status changes
    const unsubscribe = pwaInstallService.onInstallStatusChange(setInstallStatus);

    // Show prompt if app can be installed and user hasn't dismissed it recently
    const dismissed = localStorage.getItem('pwa-install-dismissed');
    const dismissedTime = dismissed ? parseInt(dismissed) : 0;
    const daysSinceDismissed = (Date.now() - dismissedTime) / (1000 * 60 * 60 * 24);
    
    if (installStatus.canInstall && daysSinceDismissed > 7) {
      // Show prompt after a short delay to not be intrusive
      const timer = setTimeout(() => setShowPrompt(true), 3000);
      return () => {
        clearTimeout(timer);
        unsubscribe();
      };
    }

    return unsubscribe;
  }, [installStatus.canInstall]);

  const handleInstall = async () => {
    setIsInstalling(true);
    try {
      const installed = await pwaInstallService.showInstallPrompt();
      if (installed) {
        setShowPrompt(false);
      }
    } catch (error) {
      console.error('Installation failed:', error);
    } finally {
      setIsInstalling(false);
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem('pwa-install-dismissed', Date.now().toString());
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

  // Don't show if already installed or can't install
  if (installStatus.isInstalled || !installStatus.canInstall || !showPrompt) {
    return null;
  }

  return (
    <div className={`fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-sm bg-blue-600 text-white p-4 rounded-lg shadow-lg z-50 ${className}`}>
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
          <Smartphone className="h-4 w-4" />
        </div>
        
        <div className="flex-1">
          <h3 className="font-medium mb-1">Install Keep in Touch</h3>
          <p className="text-sm text-blue-100 mb-3">
            Get quick access and work offline. Install the app for the best experience.
          </p>
          
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={handleInstall}
              disabled={isInstalling}
              className="bg-white text-blue-600 hover:bg-blue-50"
            >
              <Download className="h-3 w-3 mr-1" />
              {isInstalling ? 'Installing...' : 'Install'}
            </Button>
            
            {navigator.share && (
              <Button
                size="sm"
                variant="ghost"
                onClick={handleShare}
                className="text-blue-100 hover:text-white hover:bg-blue-700"
              >
                <Share className="h-3 w-3 mr-1" />
                Share
              </Button>
            )}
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