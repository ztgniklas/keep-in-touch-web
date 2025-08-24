import React from 'react';
import { GroupManagement } from '../components/groups/GroupManagement';

export const Groups: React.FC = () => {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Contact Groups</h1>
          <p className="text-muted-foreground">
            Organize your contacts into groups to better manage your relationships and set default reminder frequencies.
          </p>
        </div>
        
        <GroupManagement />
      </div>
    </div>
  );
};