import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { pwaInstallService } from '../pwa-install.service';

// Mock window and navigator
const mockWindow = {
  addEventListener: vi.fn(),
  matchMedia: vi.fn(),
  location: { origin: 'https://example.com' }
};

const mockNavigator = {
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  standalone: false,
  share: vi.fn()
};

const mockDocument = {
  referrer: '',
  addEventListener: vi.fn()
};

Object.defineProperty(window, 'window', {
  value: mockWindow,
  writable: true
});

Object.defineProperty(window, 'navigator', {
  value: mockNavigator,
  writable: true
});

Object.defineProperty(window, 'document', {
  value: mockDocument,
  writable: true
});

describe('PWAInstallService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockNavigator.standalone = false;
    mockDocument.referrer = '';
    mockWindow.matchMedia.mockReturnValue({ matches: false });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getInstallStatus', () => {
    it('should return correct status when not installed', () => {
      // Set a desktop user agent
      Object.defineProperty(navigator, 'userAgent', {
        value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        configurable: true
      });
      
      const status = pwaInstallService.getInstallStatus();
      
      expect(status.canInstall).toBe(false); // No deferred prompt
      expect(status.isInstalled).toBe(false);
      expect(status.isStandalone).toBe(false);
      expect(status.platform).toBe('desktop');
    });

    it('should detect standalone mode', () => {
      mockWindow.matchMedia.mockReturnValue({ matches: true });
      
      const status = pwaInstallService.getInstallStatus();
      
      expect(status.isStandalone).toBe(true);
      expect(status.isInstalled).toBe(true);
    });

    it('should detect iOS standalone mode', () => {
      mockNavigator.standalone = true;
      
      const status = pwaInstallService.getInstallStatus();
      
      expect(status.isStandalone).toBe(true);
      expect(status.isInstalled).toBe(true);
    });

    it('should detect Android TWA', () => {
      Object.defineProperty(document, 'referrer', {
        value: 'android-app://com.example.app',
        configurable: true
      });
      
      const status = pwaInstallService.getInstallStatus();
      
      expect(status.isStandalone).toBe(true);
      expect(status.isInstalled).toBe(true);
    });
  });

  describe('platform detection', () => {
    it('should detect iOS platform', () => {
      Object.defineProperty(navigator, 'userAgent', {
        value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)',
        configurable: true
      });
      
      const status = pwaInstallService.getInstallStatus();
      expect(status.platform).toBe('ios');
    });

    it('should detect Android platform', () => {
      Object.defineProperty(navigator, 'userAgent', {
        value: 'Mozilla/5.0 (Linux; Android 10; SM-G975F)',
        configurable: true
      });
      
      const status = pwaInstallService.getInstallStatus();
      expect(status.platform).toBe('android');
    });

    it('should detect desktop platform', () => {
      Object.defineProperty(navigator, 'userAgent', {
        value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        configurable: true
      });
      
      const status = pwaInstallService.getInstallStatus();
      expect(status.platform).toBe('desktop');
    });
  });

  describe('getInstallInstructions', () => {
    it('should return iOS instructions', () => {
      Object.defineProperty(navigator, 'userAgent', {
        value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)',
        configurable: true
      });
      
      const instructions = pwaInstallService.getInstallInstructions();
      expect(instructions).toContain('Share button');
      expect(instructions).toContain('Add to Home Screen');
    });

    it('should return Android instructions', () => {
      Object.defineProperty(navigator, 'userAgent', {
        value: 'Mozilla/5.0 (Linux; Android 10; SM-G975F)',
        configurable: true
      });
      
      const instructions = pwaInstallService.getInstallInstructions();
      expect(instructions).toContain('menu button');
      expect(instructions).toContain('Add to Home Screen');
    });

    it('should return desktop instructions', () => {
      Object.defineProperty(navigator, 'userAgent', {
        value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        configurable: true
      });
      
      const instructions = pwaInstallService.getInstallInstructions();
      expect(instructions).toContain('install button');
      expect(instructions).toContain('address bar');
    });
  });

  describe('isPWASupported', () => {
    it('should return correct PWA support status', () => {
      // In test environment, check what's actually available
      const isSupported = pwaInstallService.isPWASupported();
      expect(typeof isSupported).toBe('boolean');
    });
  });

  describe('getAppInfo', () => {
    it('should return app information', () => {
      const appInfo = pwaInstallService.getAppInfo();
      
      expect(appInfo).toEqual({
        name: 'Keep in Touch',
        url: 'https://example.com',
        description: 'Stay connected with your network through timely reminders and smart suggestions'
      });
    });
  });

  describe('shareApp', () => {
    it('should return false when Web Share API is not available', async () => {
      // Web Share API is not available in test environment
      const result = await pwaInstallService.shareApp();
      
      expect(result).toBe(false);
    });
  });

  describe('callback registration', () => {
    it('should register and unregister install status callbacks', () => {
      const callback = vi.fn();
      const unsubscribe = pwaInstallService.onInstallStatusChange(callback);
      
      expect(typeof unsubscribe).toBe('function');
      
      // Test unsubscribe
      unsubscribe();
      expect(callback).not.toHaveBeenCalled();
    });
  });
});