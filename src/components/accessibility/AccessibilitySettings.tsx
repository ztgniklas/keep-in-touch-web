import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useHighContrast, useReducedMotion } from '@/hooks/useAccessibility';
import { LiveRegion } from './LiveRegion';
import { 
  Accessibility, 
  Eye, 
  Zap, 
  Volume2, 
  Keyboard,
  Monitor
} from 'lucide-react';

interface AccessibilitySettingsProps {
  className?: string;
}

export function AccessibilitySettings({ className }: AccessibilitySettingsProps) {
  const { isHighContrast, toggleHighContrast } = useHighContrast();
  const prefersReducedMotion = useReducedMotion();
  
  const [settings, setSettings] = useState({
    reducedMotion: prefersReducedMotion,
    screenReaderOptimized: false,
    keyboardNavigation: true,
    largeText: false,
    soundEnabled: true,
  });

  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    // Load settings from localStorage
    const stored = localStorage.getItem('accessibility-settings');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setSettings(prev => ({ ...prev, ...parsed }));
      } catch (error) {
        console.error('Failed to parse accessibility settings:', error);
      }
    }
  }, []);

  const updateSetting = (key: keyof typeof settings, value: boolean) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    localStorage.setItem('accessibility-settings', JSON.stringify(newSettings));
    
    // Apply settings to document
    applySettings(key, value);
    
    // Announce change
    const settingName = key.replace(/([A-Z])/g, ' $1').toLowerCase();
    setAnnouncement(`${settingName} ${value ? 'enabled' : 'disabled'}`);
  };

  const applySettings = (key: string, value: boolean) => {
    const root = document.documentElement;
    
    switch (key) {
      case 'reducedMotion':
        root.classList.toggle('reduce-motion', value);
        break;
      case 'largeText':
        root.classList.toggle('large-text', value);
        break;
      case 'screenReaderOptimized':
        root.classList.toggle('screen-reader-optimized', value);
        break;
    }
  };

  // Apply all settings on mount
  useEffect(() => {
    Object.entries(settings).forEach(([key, value]) => {
      applySettings(key, value);
    });
  }, [settings]);

  const resetToDefaults = () => {
    const defaults = {
      reducedMotion: prefersReducedMotion,
      screenReaderOptimized: false,
      keyboardNavigation: true,
      largeText: false,
      soundEnabled: true,
    };
    
    setSettings(defaults);
    localStorage.setItem('accessibility-settings', JSON.stringify(defaults));
    setAnnouncement('Accessibility settings reset to defaults');
  };

  return (
    <>
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Accessibility className="h-5 w-5" />
            Accessibility Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Visual Settings */}
          <div>
            <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
              <Eye className="h-4 w-4" />
              Visual
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="high-contrast" className="flex-1">
                  High Contrast Mode
                  <span className="block text-xs text-muted-foreground">
                    Increases contrast for better visibility
                  </span>
                </Label>
                <Switch
                  id="high-contrast"
                  checked={isHighContrast}
                  onCheckedChange={toggleHighContrast}
                  aria-describedby="high-contrast-desc"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <Label htmlFor="large-text" className="flex-1">
                  Large Text
                  <span className="block text-xs text-muted-foreground">
                    Increases text size throughout the app
                  </span>
                </Label>
                <Switch
                  id="large-text"
                  checked={settings.largeText}
                  onCheckedChange={(checked) => updateSetting('largeText', checked)}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Motion Settings */}
          <div>
            <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Motion
            </h3>
            <div className="flex items-center justify-between">
              <Label htmlFor="reduced-motion" className="flex-1">
                Reduce Motion
                <span className="block text-xs text-muted-foreground">
                  Minimizes animations and transitions
                </span>
              </Label>
              <Switch
                id="reduced-motion"
                checked={settings.reducedMotion}
                onCheckedChange={(checked) => updateSetting('reducedMotion', checked)}
              />
            </div>
          </div>

          <Separator />

          {/* Navigation Settings */}
          <div>
            <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
              <Keyboard className="h-4 w-4" />
              Navigation
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="keyboard-nav" className="flex-1">
                  Enhanced Keyboard Navigation
                  <span className="block text-xs text-muted-foreground">
                    Improved keyboard shortcuts and focus indicators
                  </span>
                </Label>
                <Switch
                  id="keyboard-nav"
                  checked={settings.keyboardNavigation}
                  onCheckedChange={(checked) => updateSetting('keyboardNavigation', checked)}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <Label htmlFor="screen-reader" className="flex-1">
                  Screen Reader Optimized
                  <span className="block text-xs text-muted-foreground">
                    Enhanced descriptions and navigation for screen readers
                  </span>
                </Label>
                <Switch
                  id="screen-reader"
                  checked={settings.screenReaderOptimized}
                  onCheckedChange={(checked) => updateSetting('screenReaderOptimized', checked)}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Audio Settings */}
          <div>
            <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
              <Volume2 className="h-4 w-4" />
              Audio
            </h3>
            <div className="flex items-center justify-between">
              <Label htmlFor="sound-enabled" className="flex-1">
                Sound Notifications
                <span className="block text-xs text-muted-foreground">
                  Enable audio feedback for notifications and actions
                </span>
              </Label>
              <Switch
                id="sound-enabled"
                checked={settings.soundEnabled}
                onCheckedChange={(checked) => updateSetting('soundEnabled', checked)}
              />
            </div>
          </div>

          <Separator />

          {/* Reset Button */}
          <div className="flex justify-end">
            <Button
              variant="outline"
              onClick={resetToDefaults}
              className="flex items-center gap-2"
            >
              <Monitor className="h-4 w-4" />
              Reset to Defaults
            </Button>
          </div>
        </CardContent>
      </Card>
      
      <LiveRegion message={announcement} />
    </>
  );
}