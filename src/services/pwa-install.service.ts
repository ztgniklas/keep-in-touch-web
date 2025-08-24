/**
 * PWA Installation Service
 * Handles PWA installation prompts and related functionality
 */

export interface InstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export interface PWAInstallStatus {
  canInstall: boolean;
  isInstalled: boolean;
  isStandalone: boolean;
  platform: 'ios' | 'android' | 'desktop' | 'unknown';
}

class PWAInstallService {
  private deferredPrompt: InstallPromptEvent | null = null;
  private installCallbacks: ((status: PWAInstallStatus) => void)[] = [];

  constructor() {
    this.initializeInstallPrompt();
  }

  /**
   * Initialize PWA install prompt handling
   */
  private initializeInstallPrompt(): void {
    // Listen for the beforeinstallprompt event
    window.addEventListener('beforeinstallprompt', (e) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      
      // Store the event so it can be triggered later
      this.deferredPrompt = e as InstallPromptEvent;
      
      // Notify listeners that install is available
      this.notifyInstallStatusChange();
    });

    // Listen for the appinstalled event
    window.addEventListener('appinstalled', () => {
      console.log('PWA was installed');
      this.deferredPrompt = null;
      this.notifyInstallStatusChange();
    });
  }

  /**
   * Get current PWA installation status
   */
  getInstallStatus(): PWAInstallStatus {
    const isStandalone = this.isRunningStandalone();
    const platform = this.detectPlatform();
    
    return {
      canInstall: !!this.deferredPrompt && !isStandalone,
      isInstalled: isStandalone || this.isInstalledOnHomeScreen(),
      isStandalone,
      platform
    };
  }

  /**
   * Show the install prompt
   */
  async showInstallPrompt(): Promise<boolean> {
    if (!this.deferredPrompt) {
      return false;
    }

    try {
      // Show the install prompt
      await this.deferredPrompt.prompt();
      
      // Wait for the user to respond to the prompt
      const { outcome } = await this.deferredPrompt.userChoice;
      
      // Clear the deferred prompt
      this.deferredPrompt = null;
      
      // Notify listeners of status change
      this.notifyInstallStatusChange();
      
      return outcome === 'accepted';
    } catch (error) {
      console.error('Failed to show install prompt:', error);
      return false;
    }
  }

  /**
   * Check if the app is running in standalone mode
   */
  private isRunningStandalone(): boolean {
    // Check if running in standalone mode
    if (window.matchMedia('(display-mode: standalone)').matches) {
      return true;
    }
    
    // Check for iOS standalone mode
    if ((window.navigator as any).standalone === true) {
      return true;
    }
    
    // Check for Android TWA
    if (document.referrer.includes('android-app://')) {
      return true;
    }
    
    return false;
  }

  /**
   * Check if the app is installed on home screen (iOS)
   */
  private isInstalledOnHomeScreen(): boolean {
    // This is a heuristic for iOS - if we're in standalone mode or added to home screen
    return (window.navigator as any).standalone === true;
  }

  /**
   * Detect the platform
   */
  private detectPlatform(): 'ios' | 'android' | 'desktop' | 'unknown' {
    const userAgent = navigator.userAgent.toLowerCase();
    
    if (/iphone|ipad|ipod/.test(userAgent)) {
      return 'ios';
    }
    
    if (/android/.test(userAgent)) {
      return 'android';
    }
    
    if (/windows|macintosh|linux/.test(userAgent)) {
      return 'desktop';
    }
    
    return 'unknown';
  }

  /**
   * Get platform-specific install instructions
   */
  getInstallInstructions(): string {
    const platform = this.detectPlatform();
    
    switch (platform) {
      case 'ios':
        return 'Tap the Share button and select "Add to Home Screen"';
      case 'android':
        return 'Tap the menu button and select "Add to Home Screen" or "Install App"';
      case 'desktop':
        return 'Click the install button in your browser\'s address bar';
      default:
        return 'Look for an "Add to Home Screen" or "Install" option in your browser';
    }
  }

  /**
   * Check if PWA features are supported
   */
  isPWASupported(): boolean {
    return 'serviceWorker' in navigator && 'PushManager' in window;
  }

  /**
   * Subscribe to install status changes
   */
  onInstallStatusChange(callback: (status: PWAInstallStatus) => void): () => void {
    this.installCallbacks.push(callback);
    
    // Return unsubscribe function
    return () => {
      const index = this.installCallbacks.indexOf(callback);
      if (index > -1) {
        this.installCallbacks.splice(index, 1);
      }
    };
  }

  /**
   * Get app info for sharing
   */
  getAppInfo(): { name: string; url: string; description: string } {
    return {
      name: 'Keep in Touch',
      url: window.location.origin,
      description: 'Stay connected with your network through timely reminders and smart suggestions'
    };
  }

  /**
   * Share the app (if Web Share API is supported)
   */
  async shareApp(): Promise<boolean> {
    if (!navigator.share) {
      return false;
    }

    try {
      const appInfo = this.getAppInfo();
      await navigator.share({
        title: appInfo.name,
        text: appInfo.description,
        url: appInfo.url
      });
      return true;
    } catch (error) {
      console.error('Failed to share app:', error);
      return false;
    }
  }

  private notifyInstallStatusChange(): void {
    const status = this.getInstallStatus();
    this.installCallbacks.forEach(callback => {
      try {
        callback(status);
      } catch (error) {
        console.error('Install status callback failed:', error);
      }
    });
  }
}

export const pwaInstallService = new PWAInstallService();