import React, { useState } from 'react';
import { Bell, BellOff, Settings, TestTube, Trash2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Switch } from '../ui/switch';
import { Alert, AlertDescription } from '../ui/alert';
import { NotificationPermission } from './NotificationPermission';
import { useNotifications } from '../../hooks/useNotifications';

interface NotificationSettingsProps {
  className?: string;
}

export const NotificationSettings: React.FC<NotificationSettingsProps> = ({
  className = '',
}) => {
  const {
    isSupported,
    permission,
    showTestNotification,
    clearAllNotifications,
    scheduledCount,
  } = useNotifications();

  const [isTestingNotification, setIsTestingNotification] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);

  const handleTestNotification = async () => {
    setIsTestingNotification(true);
    setTestResult(null);

    try {
      await showTestNotification();
      setTestResult('success');
    } catch (error) {
      console.error('Test notification failed:', error);
      setTestResult('error');
    } finally {
      setIsTestingNotification(false);
      setTimeout(() => setTestResult(null), 3000);
    }
  };

  const handleClearNotifications = () => {
    clearAllNotifications();
  };

  if (!isSupported) {
    return (
      <div className={className}>
        <Alert variant="destructive">
          <BellOff className="h-4 w-4" />
          <AlertDescription>
            Notifications are not supported in your browser. Please use a modern browser to enable reminder notifications.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      <div className="flex items-center space-x-2">
        <Settings className="w-6 h-6 text-gray-600" />
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Notification Settings</h2>
          <p className="text-gray-600">Manage how you receive reminder notifications</p>
        </div>
      </div>

      {/* Permission Status */}
      <NotificationPermission 
        showTestButton={false}
        onPermissionChange={(granted) => {
          // Handle permission change if needed
        }}
      />

      {/* Notification Controls */}
      {permission.granted && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Bell className="w-5 h-5" />
              <span>Notification Controls</span>
            </CardTitle>
            <CardDescription>
              Test notifications and manage scheduled reminders
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Test Notification */}
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <h4 className="font-medium">Test Notification</h4>
                <p className="text-sm text-gray-600">
                  Send a test notification to verify everything is working
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  onClick={handleTestNotification}
                  disabled={isTestingNotification}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <TestTube className="w-4 h-4" />
                  <span>{isTestingNotification ? 'Sending...' : 'Send Test'}</span>
                </Button>
                
                {testResult === 'success' && (
                  <span className="text-green-600 text-sm">✓ Sent!</span>
                )}
                
                {testResult === 'error' && (
                  <span className="text-red-600 text-sm">✗ Failed</span>
                )}
              </div>
            </div>

            {/* Scheduled Notifications Count */}
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <h4 className="font-medium">Scheduled Notifications</h4>
                <p className="text-sm text-gray-600">
                  {scheduledCount === 0 
                    ? 'No notifications currently scheduled'
                    : `${scheduledCount} notification${scheduledCount === 1 ? '' : 's'} scheduled`
                  }
                </p>
              </div>
              {scheduledCount > 0 && (
                <Button
                  onClick={handleClearNotifications}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2 text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Clear All</span>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Browser Compatibility Info */}
      <Card>
        <CardHeader>
          <CardTitle>Browser Compatibility</CardTitle>
          <CardDescription>
            Notification support varies by browser and device
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium text-green-700 mb-2">✓ Fully Supported</h4>
                <ul className="space-y-1 text-gray-600">
                  <li>• Chrome (Desktop & Mobile)</li>
                  <li>• Firefox (Desktop & Mobile)</li>
                  <li>• Safari (Desktop & Mobile)</li>
                  <li>• Edge (Desktop)</li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-yellow-700 mb-2">⚠ Limited Support</h4>
                <ul className="space-y-1 text-gray-600">
                  <li>• Safari (iOS) - requires add to home screen</li>
                  <li>• Chrome (iOS) - limited functionality</li>
                  <li>• Private/Incognito mode</li>
                </ul>
              </div>
            </div>
            
            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-blue-800 text-sm">
                <strong>Tip:</strong> For the best experience on mobile devices, 
                consider adding this app to your home screen. This enables more 
                reliable notifications and offline functionality.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Troubleshooting */}
      <Card>
        <CardHeader>
          <CardTitle>Troubleshooting</CardTitle>
          <CardDescription>
            Common issues and solutions for notifications
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div>
              <h4 className="font-medium mb-1">Notifications not appearing?</h4>
              <ul className="list-disc list-inside text-gray-600 space-y-1 ml-4">
                <li>Check that notifications are enabled in your browser settings</li>
                <li>Ensure "Do Not Disturb" mode is disabled on your device</li>
                <li>Try refreshing the page and testing again</li>
                <li>Check if notifications are blocked for this site specifically</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-medium mb-1">Notifications appearing late?</h4>
              <ul className="list-disc list-inside text-gray-600 space-y-1 ml-4">
                <li>Keep the browser tab open or pinned</li>
                <li>Avoid putting your device to sleep for extended periods</li>
                <li>Consider using the mobile app if available</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};