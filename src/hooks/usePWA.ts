import { useState, useEffect } from 'react';
import { pwaInstallService, PWAInstallStatus } from '@/services/pwa-install.service';

export interface UsePWAReturn extends PWAInstallStatus {
  install: () => Promise<boolean>;
  share: () => Promise<boolean>;
  getInstructions: () => string;
  isSupported: boolean;
}

/**
 * Hook to manage PWA installation and status
 */
export function usePWA(): UsePWAReturn {
  const [status, setStatus] = useState<PWAInstallStatus>(() => 
    pwaInstallService.getInstallStatus()
  );

  useEffect(() => {
    // Subscribe to install status changes
    const unsubscribe = pwaInstallService.onInstallStatusChange(setStatus);

    // Initial status check
    setStatus(pwaInstallService.getInstallStatus());

    return unsubscribe;
  }, []);

  const install = async (): Promise<boolean> => {
    return await pwaInstallService.showInstallPrompt();
  };

  const share = async (): Promise<boolean> => {
    return await pwaInstallService.shareApp();
  };

  const getInstructions = (): string => {
    return pwaInstallService.getInstallInstructions();
  };

  const isSupported = pwaInstallService.isPWASupported();

  return {
    ...status,
    install,
    share,
    getInstructions,
    isSupported
  };
}