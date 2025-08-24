import React from 'react';
import { WifiOff, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

interface OfflinePageProps {
  title?: string;
  message?: string;
  showHomeButton?: boolean;
}

export function OfflinePage({ 
  title = "You're offline",
  message = "This content isn't available offline. Please check your internet connection and try again.",
  showHomeButton = true
}: OfflinePageProps) {
  const navigate = useNavigate();

  const handleRetry = () => {
    window.location.reload();
  };

  const handleGoHome = () => {
    navigate('/');
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] p-8 text-center">
      <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-6">
        <WifiOff className="h-8 w-8 text-red-600" />
      </div>
      
      <h2 className="text-2xl font-semibold text-gray-900 mb-4">
        {title}
      </h2>
      
      <p className="text-gray-600 mb-8 max-w-md">
        {message}
      </p>
      
      <div className="flex gap-4">
        <Button onClick={handleRetry} className="flex items-center gap-2">
          <RefreshCw className="h-4 w-4" />
          Try Again
        </Button>
        
        {showHomeButton && (
          <Button variant="outline" onClick={handleGoHome} className="flex items-center gap-2">
            <Home className="h-4 w-4" />
            Go Home
          </Button>
        )}
      </div>
      
      <div className="mt-8 p-4 bg-blue-50 rounded-lg max-w-md">
        <h3 className="font-medium text-blue-900 mb-2">Available offline:</h3>
        <ul className="text-sm text-blue-700 space-y-1">
          <li>• View your contacts</li>
          <li>• Add and edit contact information</li>
          <li>• Create and view notes</li>
          <li>• Manage reminders</li>
        </ul>
        <p className="text-xs text-blue-600 mt-2">
          Changes will sync when you're back online.
        </p>
      </div>
    </div>
  );
}