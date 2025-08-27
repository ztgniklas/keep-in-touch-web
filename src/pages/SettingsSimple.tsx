import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Settings, Bell, User, Database } from 'lucide-react';

function SettingsSimple() {
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground mt-1">
            Manage your preferences and app settings
          </p>
        </div>
        <Settings className="h-8 w-8 text-muted-foreground" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Reminder Settings */}
        <Card className="p-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-blue-600" />
              <h3 className="text-lg font-semibold">Reminder Settings</h3>
            </div>
            <p className="text-sm text-muted-foreground">
              Configure default reminder frequencies and notification preferences.
            </p>
            <div className="space-y-2">
              <div className="flex justify-between items-center text-sm">
                <span>Default frequency:</span>
                <span className="font-medium">Daily</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span>Notifications:</span>
                <span className="font-medium">Enabled</span>
              </div>
            </div>
            <Button variant="outline" size="sm" className="w-full">
              Configure Reminders
            </Button>
          </div>
        </Card>

        {/* Contact Settings */}
        <Card className="p-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-green-600" />
              <h3 className="text-lg font-semibold">Contact Settings</h3>
            </div>
            <p className="text-sm text-muted-foreground">
              Manage contact display preferences and default values.
            </p>
            <div className="space-y-2">
              <div className="flex justify-between items-center text-sm">
                <span>Show email:</span>
                <span className="font-medium">Yes</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span>Show phone:</span>
                <span className="font-medium">Yes</span>
              </div>
            </div>
            <Button variant="outline" size="sm" className="w-full">
              Configure Contacts
            </Button>
          </div>
        </Card>

        {/* Data Settings */}
        <Card className="p-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-purple-600" />
              <h3 className="text-lg font-semibold">Data Management</h3>
            </div>
            <p className="text-sm text-muted-foreground">
              Export, import, or clear your data.
            </p>
            <div className="space-y-2">
              <Button variant="outline" size="sm" className="w-full">
                Export Data
              </Button>
              <Button variant="outline" size="sm" className="w-full">
                Import Data
              </Button>
              <Button variant="destructive" size="sm" className="w-full">
                Clear All Data
              </Button>
            </div>
          </div>
        </Card>

        {/* App Info */}
        <Card className="p-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-gray-600" />
              <h3 className="text-lg font-semibold">App Information</h3>
            </div>
            <p className="text-sm text-muted-foreground">
              Version and support information.
            </p>
            <div className="space-y-2">
              <div className="flex justify-between items-center text-sm">
                <span>Version:</span>
                <span className="font-medium">1.0.0</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span>Last updated:</span>
                <span className="font-medium">Today</span>
              </div>
            </div>
            <Button variant="outline" size="sm" className="w-full">
              About Keep in Touch
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default SettingsSimple;