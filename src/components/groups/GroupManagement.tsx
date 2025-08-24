import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Users } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { ContactGroupService } from '../../services/contact-group.service';
import { GroupFormDialog } from './GroupFormDialog';
import { DeleteGroupDialog } from './DeleteGroupDialog';
import type { ContactGroup } from '../../types/models';

interface GroupManagementProps {
  onGroupSelect?: (group: ContactGroup | null) => void;
  selectedGroupId?: string;
}

export const GroupManagement: React.FC<GroupManagementProps> = ({
  onGroupSelect,
  selectedGroupId,
}) => {
  const [groups, setGroups] = useState<ContactGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<ContactGroup | null>(null);
  const [deletingGroup, setDeletingGroup] = useState<ContactGroup | null>(null);

  const groupService = new ContactGroupService();

  const loadGroups = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await groupService.getAllGroups();
      
      if (response.success) {
        setGroups(response.data);
      } else {
        setError(response.message || 'Failed to load groups');
      }
    } catch (err) {
      setError('An unexpected error occurred');
      console.error('Error loading groups:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGroups();
  }, []);

  const handleCreateGroup = () => {
    setIsCreateDialogOpen(true);
  };

  const handleEditGroup = (group: ContactGroup) => {
    setEditingGroup(group);
  };

  const handleDeleteGroup = (group: ContactGroup) => {
    setDeletingGroup(group);
  };

  const handleGroupSaved = () => {
    loadGroups();
    setIsCreateDialogOpen(false);
    setEditingGroup(null);
  };

  const handleGroupDeleted = () => {
    loadGroups();
    setDeletingGroup(null);
    // If the deleted group was selected, clear the selection
    if (deletingGroup && selectedGroupId === deletingGroup.id) {
      onGroupSelect?.(null);
    }
  };

  const handleGroupClick = (group: ContactGroup) => {
    if (selectedGroupId === group.id) {
      // Deselect if clicking the same group
      onGroupSelect?.(null);
    } else {
      onGroupSelect?.(group);
    }
  };

  const getContactCount = (group: ContactGroup): number => {
    return group.members?.length || 0;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-muted-foreground">Loading groups...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-8 space-y-4">
        <div className="text-destructive">{error}</div>
        <Button onClick={loadGroups} variant="outline">
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Contact Groups</h2>
        <Button onClick={handleCreateGroup} size="sm">
          <Plus className="h-4 w-4 mr-2" />
          New Group
        </Button>
      </div>

      {groups.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No groups yet</h3>
            <p className="text-muted-foreground text-center mb-4">
              Create your first group to organize your contacts
            </p>
            <Button onClick={handleCreateGroup}>
              <Plus className="h-4 w-4 mr-2" />
              Create Group
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {groups.map((group) => (
            <Card
              key={group.id}
              className={`cursor-pointer transition-colors hover:bg-muted/50 ${
                selectedGroupId === group.id ? 'ring-2 ring-primary' : ''
              }`}
              onClick={() => handleGroupClick(group)}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: group.color }}
                    />
                    <CardTitle className="text-base">{group.name}</CardTitle>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary">
                      {getContactCount(group)} contacts
                    </Badge>
                    <div className="flex items-center space-x-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEditGroup(group);
                        }}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteGroup(group);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardHeader>
              {group.defaultReminderFrequency && (
                <CardContent className="pt-0">
                  <div className="text-sm text-muted-foreground">
                    Default reminder: {group.defaultReminderFrequency}
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}

      <GroupFormDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onSave={handleGroupSaved}
      />

      {editingGroup && (
        <GroupFormDialog
          open={true}
          onOpenChange={(open) => !open && setEditingGroup(null)}
          group={editingGroup}
          onSave={handleGroupSaved}
        />
      )}

      {deletingGroup && (
        <DeleteGroupDialog
          open={true}
          onOpenChange={(open) => !open && setDeletingGroup(null)}
          group={deletingGroup}
          onDelete={handleGroupDeleted}
        />
      )}
    </div>
  );
};