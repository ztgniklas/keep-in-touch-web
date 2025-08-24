import React, { useEffect } from 'react';
import { useErrorHandling } from '@/hooks/useErrorHandling';
import { useToast } from '@/hooks/useToast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, RefreshCw, Wifi, WifiOff } from 'lucide-react';

interface GlobalErrorHandlerProps {
  children: React.ReactNode;
}

export function GlobalErrorHandler({ children }: GlobalErrorHandlerProps) {
  const { toast } = useToast();
  const { reportError } = useErrorHandling();

  useEffect(() => {
    // Handle unhandled promise rejections
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error('Unhandled promise rejection:', event.reason);
      reportError(new Error(`Unhandled promise rejection: ${event.reason}`));
      
      toast({
        title: 'Something went wrong',
        description: 'An unexpected error occurred. Please try again.',
        variant: 'destructive',
      });
      
      event.preventDefault();
    };

    // Handle JavaScript errors
    const handleError = (event: ErrorEvent) => {
      console.error('JavaScript error:', event.error);
      reportError(event.error || new Error(event.message));
      
      toast({
        title: 'Application Error',
        description: 'A technical error occurred. The page will reload automatically.',
        variant: 'destructive',
      });
    };

    // Handle network status changes
    const handleOnline = () => {
      toast({
        title: 'Back Online',
        description: 'Your internet connection has been restored.',
        variant: 'default',
      });
    };

    const handleOffline = () => {
      toast({
        title: 'You\'re Offline',
        description: 'Some features may be limited without an internet connection.',
        variant: 'destructive',
      });
    };

    // Handle visibility changes (tab switching)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        // Check for any pending sync operations when user returns
        const event = new CustomEvent('app:visibility-changed', { detail: { visible: true } });
        window.dispatchEvent(event);
      }
    };

    // Add event listeners
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('error', handleError);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Cleanup
    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('error', handleError);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [toast, reportError]);

  return (
    <>
      {children}
      <NetworkStatusIndicator />
      <PerformanceMonitor />
    </>
  );
}

function NetworkStatusIndicator() {
  const [isOnline, setIsOnline] = React.useState(navigator.onLine);
  const [showIndicator, setShowIndicator] = React.useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setShowIndicator(true);
      setTimeout(() => setShowIndicator(false), 3000);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setShowIndicator(true);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (!showIndicator && isOnline) return null;

  return (
    <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50">
      <Card className={`transition-all duration-300 ${isOnline ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
        <CardContent className="flex items-center gap-2 p-3">
          {isOnline ? (
            <Wifi className="h-4 w-4 text-green-600" />
          ) : (
            <WifiOff className="h-4 w-4 text-red-600" />
          )}
          <span className={`text-sm font-medium ${isOnline ? 'text-green-800' : 'text-red-800'}`}>
            {isOnline ? 'Back online' : 'You\'re offline'}
          </span>
        </CardContent>
      </Card>
    </div>
  );
}

function PerformanceMonitor() {
  const [performanceIssues, setPerformanceIssues] = React.useState<string[]>([]);

  useEffect(() => {
    const checkPerformance = () => {
      const issues: string[] = [];

      // Check memory usage (if available)
      if ('memory' in performance) {
        const memory = (performance as any).memory;
        const usedMB = memory.usedJSHeapSize / 1024 / 1024;
        const limitMB = memory.jsHeapSizeLimit / 1024 / 1024;
        
        if (usedMB > limitMB * 0.8) {
          issues.push('High memory usage detected');
        }
      }

      // Check for long tasks
      if ('PerformanceObserver' in window) {
        try {
          const observer = new PerformanceObserver((list) => {
            const entries = list.getEntries();
            entries.forEach((entry) => {
              if (entry.duration > 50) {
                issues.push('Slow operation detected');
              }
            });
          });
          observer.observe({ entryTypes: ['longtask'] });
        } catch (error) {
          // PerformanceObserver not supported
        }
      }

      setPerformanceIssues(issues);
    };

    // Check performance periodically
    const interval = setInterval(checkPerformance, 30000); // Every 30 seconds
    checkPerformance(); // Initial check

    return () => clearInterval(interval);
  }, []);

  if (performanceIssues.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50">
      <Card className="bg-yellow-50 border-yellow-200">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2 text-yellow-800">
            <AlertTriangle className="h-4 w-4" />
            Performance Warning
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <CardDescription className="text-yellow-700 text-xs mb-2">
            {performanceIssues[0]}
          </CardDescription>
          <Button
            size="sm"
            variant="outline"
            onClick={() => window.location.reload()}
            className="text-xs"
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            Refresh App
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}