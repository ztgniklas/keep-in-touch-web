import React, { useEffect, useState } from 'react';
import { OnboardingFlow } from '@/components/onboarding/OnboardingFlow';
import { ErrorBoundary } from '@/components/error/ErrorBoundary';
import { ResponsiveEnhancements } from '@/components/responsive/ResponsiveEnhancements';
import { initDB } from '@/database/indexeddb';

interface AppIntegrationProps {
  children: React.ReactNode;
}

export function AppIntegration({ children }: AppIntegrationProps) {
  const [isInitialized, setIsInitialized] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Initialize IndexedDB
        await initDB();
        console.log('Database initialized successfully');

        // Apply accessibility settings
        const accessibilitySettings = localStorage.getItem('accessibility-settings');
        if (accessibilitySettings) {
          try {
            const settings = JSON.parse(accessibilitySettings);
            const root = document.documentElement;
            
            // Apply accessibility classes
            if (settings.reducedMotion) root.classList.add('reduce-motion');
            if (settings.largeText) root.classList.add('large-text');
            if (settings.highContrast) root.classList.add('high-contrast');
            if (settings.screenReaderOptimized) root.classList.add('screen-reader-optimized');
            if (settings.keyboardNavigation) root.classList.add('keyboard-nav-enhanced');
          } catch (error) {
            console.warn('Failed to apply accessibility settings:', error);
          }
        }
        
        setIsInitialized(true);
      } catch (error) {
        console.error('Failed to initialize app:', error);
        setInitError(error instanceof Error ? error.message : 'Unknown initialization error');
        setIsInitialized(true); // Still allow app to load
      }
    };

    initializeApp();
  }, []);

  if (!isInitialized) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-muted border-t-primary mx-auto" />
          <p className="text-muted-foreground">Initializing Keep in Touch...</p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <ResponsiveEnhancements>
        {initError && (
          <div className="bg-destructive/10 border border-destructive/20 text-destructive px-4 py-2 text-sm">
            <strong>Initialization Warning:</strong> {initError}
          </div>
        )}
        
        {/* Core app content */}
        {children}
        
        {/* Integration components */}
        <OnboardingFlow />
        
        {/* Development tools */}
        {process.env.NODE_ENV === 'development' && (
          <div className="fixed bottom-4 right-4 z-50">
            <details className="bg-background border rounded-lg shadow-lg">
              <summary className="p-2 cursor-pointer text-sm font-medium">
                Dev Tools
              </summary>
              <div className="p-4 space-y-2 min-w-[200px]">
                <button
                  onClick={() => localStorage.removeItem('onboarding-completed')}
                  className="block w-full text-left text-sm hover:bg-muted p-1 rounded"
                >
                  Reset Onboarding
                </button>
                <button
                  onClick={() => {
                    localStorage.clear();
                    window.location.reload();
                  }}
                  className="block w-full text-left text-sm hover:bg-muted p-1 rounded text-destructive"
                >
                  Clear All Data
                </button>
                <button
                  onClick={() => window.open('/help', '_blank')}
                  className="block w-full text-left text-sm hover:bg-muted p-1 rounded"
                >
                  Open Help Center
                </button>
              </div>
            </details>
          </div>
        )}
      </ResponsiveEnhancements>
    </ErrorBoundary>
  );
}