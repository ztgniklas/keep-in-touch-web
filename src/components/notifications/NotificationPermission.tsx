import React, { useState, useEffect } from 'react';
import { Bell, BellOff, AlertCircle, CheckCircle, X } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Alert, AlertDescription } from '../ui/alert';
import { NotificationService } from '../../services/notification.service';

interface NotificationPermissionProps {
  onPermissionChange?: (granted: boolean) => void;
  showTestButton?: boolean;
  className?: string;
}

export const NotificationPermission: React.FC<NotificationPermissionProps> = ({
  onPermissionChange,
  showTestButton = true,
  className = '',
}) => {
  const [permissionStatus, setPermissionStatus] = useState<{
    granted: boolean;
    denied: boolean;
    default: boolean;
  }>({ granted: false, denied: false, default: true });
  const [isRequesting, setIsRequesting] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);

  const notificationService = NotificationService.getInstance();

  useEffect(() => {
    const supported = notificationService.isNotificationSupported();
    setIsSupported(supported);
    
    if (supported) {
      const status = notificationService.getPermissionStatus();
      setPermissionStatus(status);
    }
  }, []);

  const handleRequestPermission = async () => {
    if (!isSupported) return;

    setIsRequesting(true);
    try {
      const result = await notificationService.requestPermission();
      setPermissionStatus(result);
      onPermissionChange?.(result.granted);
    } catch (error) {
      console.error('Failed to request permission:', error);
    } finally {
      setIsRequesting(false);
    }
  };

  const handleTestNotification = async () => {
    if (!permissionStatus.granted) return;

    try {
      await notificationService.testNotification();
      setTestResult('success');
      setTimeout(() => setTestResult(null), 3000);
    } catch (error) {
      console.error('Failed to show test notification:', error);
      setTestResult('error');
      setTimeout(() => setTestResult(null), 3000);
    }
  };

  if (!isSupported) {
    return (
      <Alert variant="destructive" className={className}>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Notifications are not supported in your browser. Please use a modern browser like Chrome, Firefox, or Safari.
        </AlertDescription>
      </Alert>
    );
  }

  if (permissionStatus.granted) {
    return (
      <Card className={className}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center space-x-2 text-green-700">
            <CheckCircle className="w-5 h-5" />
            <span>Notifications Enabled</span>
          </CardTitle>
          <CardDescription>
            You'll receive notifications when it's time to contact someone.
          </CardDescription>
        </CardHeader>
        {showTestButton && (
          <CardContent className="pt-0">
            <div className="flex items-center space-x-2">
              <Button
                onClick={handleTestNotification}
                variant="outline"
                size="sm"
                className="flex items-center space-x-2"
              >
                <Bell className="w-4 h-4" />
                <span>Test Notification</span>
              </Button>
              
              {testResult === 'success' && (
                <div className="flex items-center space-x-1 text-green-600 text-sm">
                  <CheckCircle className="w-4 h-4" />
                  <span>Test sent!</span>
                </div>
              )}
              
              {testResult === 'error' && (
                <div className="flex items-center space-x-1 text-red-600 text-sm">
                  <X className="w-4 h-4" />
                  <span>Test failed</span>
                </div>
              )}
            </div>
          </CardContent>
        )}
      </Card>
    );
  }

  if (permissionStatus.denied) {
    return (
      <Alert variant="destructive" className={className}>
        <BellOff className="h-4 w-4" />
        <AlertDescription>
          <div className="space-y-2">
            <p>Notifications are blocked. To enable them:</p>
            <ol className="list-decimal list-inside text-sm space-y-1 ml-4">
              <li>Click the lock icon in your browser's address bar</li>
              <li>Change notifications from "Block" to "Allow"</li>
              <li>Refresh this page</li>
            </ol>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center space-x-2">
          <Bell className="w-5 h-5" />
          <span>Enable Notifications</span>
        </CardTitle>
        <CardDescription>
          Get notified when it's time to reach out to your contacts. We'll only send reminders you've scheduled.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-3">
          <div className="text-sm text-gray-600">
            <p className="mb-2">Benefits of enabling notifications:</p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Never miss an important contact reminder</li>
              <li>Stay connected with your network</li>
              <li>Maintain stronger relationships</li>
            </ul>
          </div>
          
          <Button
            onClick={handleRequestPermission}
            disabled={isRequesting}
            className="flex items-center space-x-2"
          >
            <Bell className="w-4 h-4" />
            <span>{isRequesting ? 'Requesting...' : 'Enable Notifications'}</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};