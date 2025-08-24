import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { PWAStatus } from '@/components/pwa/PWAStatus';
import { AccessibilitySettings } from '@/components/accessibility/AccessibilitySettings';
import { 
  Settings as SettingsIcon, 
  Bell, 
  Shield, 
  Download, 
  Trash2,
  Moon,
  Globe
} from 'lucide-react';

function Settings() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight" id="settings-title">Settings</h1>
      </div>

      {/* PWA Status */}
      <PWAStatus className="mb-6" />

      {/* Accessibility Settings */}
      <AccessibilitySettings className="mb-6" />

      <div className="grid gap-6 md:grid-cols-2">
        {/* General Settings */}
        <Card className="p-6">
          <div className="flex items-center mb-4">
            <SettingsIcon className="h-5 w-5 mr-2" />
            <h2 className="text-lg font-semibold">General</h2>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Moon className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="font-medium">Dark Mode</p>
                  <p className="text-sm text-muted-foreground">Toggle dark theme</p>
                </div>
              </div>
              <Button variant="outline" size="sm">
                Toggle
              </Button>
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Globe className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="font-medium">Language</p>
                  <p className="text-sm text-muted-foreground">English (US)</p>
                </div>
              </div>
              <Button variant="outline" size="sm">
                Change
              </Button>
            </div>
          </div>
        </Card>

        {/* Notification Settings */}
        <Card className="p-6">
          <div className="flex items-center mb-4">
            <Bell className="h-5 w-5 mr-2" />
            <h2 className="text-lg font-semibold">Notifications</h2>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Push Notifications</p>
                <p className="text-sm text-muted-foreground">Receive reminder notifications</p>
              </div>
              <Button variant="outline" size="sm">
                Enable
              </Button>
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Default Reminder Frequency</p>
                <p className="text-sm text-muted-foreground">Weekly</p>
              </div>
              <Button variant="outline" size="sm">
                Change
              </Button>
            </div>
          </div>
        </Card>

        {/* Privacy & Data */}
        <Card className="p-6">
          <div className="flex items-center mb-4">
            <Shield className="h-5 w-5 mr-2" />
            <h2 className="text-lg font-semibold">Privacy & Data</h2>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Download className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="font-medium">Export Data</p>
                  <p className="text-sm text-muted-foreground">Download your contacts and notes</p>
                </div>
              </div>
              <Button variant="outline" size="sm">
                Export
              </Button>
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Trash2 className="h-4 w-4 text-destructive" />
                <div>
                  <p className="font-medium">Delete All Data</p>
                  <p className="text-sm text-muted-foreground">Permanently remove all data</p>
                </div>
              </div>
              <Button variant="destructive" size="sm">
                Delete
              </Button>
            </div>
          </div>
        </Card>

        {/* About */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">About</h2>
          
          <div className="space-y-4">
            <div>
              <p className="font-medium">Keep in Touch</p>
              <p className="text-sm text-muted-foreground">Version 1.0.0</p>
            </div>

            <Separator />

            <div>
              <p className="text-sm text-muted-foreground">
                A simple app to help you maintain your social connections and never lose touch with the people who matter most.
              </p>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                Privacy Policy
              </Button>
              <Button variant="outline" size="sm">
                Terms of Service
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}export 
default Settings;