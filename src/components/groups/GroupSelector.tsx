import React, { useState, useEffect } from 'react';
import { Check, X, Plus } from 'lucide-react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../ui/popover';
import { Input } from '../ui/input';
import { ContactGroupService } from '../../services/contact-group.service';
import { GroupFormDialog } from './GroupFormDialog';
import type { ContactGroup } from '../../types/models';

interface GroupSelectorProps {
  selectedGroupIds: string[];
  onSelectionChange: (groupIds: string[]) => void;
  disabled?: boolean;
  placeholder?: string;
}

export const GroupSelector: React.FC<GroupSelectorProps> = ({
  selectedGroupIds,
  onSelectionChange,
  disabled = false,
  placeholder = "Select groups...",
}) => {
  const [groups, setGroups] = useState<ContactGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  const groupService = new ContactGroupService();

  const loadGroups = async () => {
    try {
      setLoading(true);
      const response = await groupService.getAllGroups();
      if (response.success) {
        setGroups(response.data);
      }
    } catch (error) {
      console.error('Error loading groups:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGroups();
  }, []);

  const selectedGroups = groups.filter(group => 
    selectedGroupIds.includes(group.id)
  );

  const filteredGroups = groups.filter(group =>
    group.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleGroupToggle = (groupId: string) => {
    if (selectedGroupIds.includes(groupId)) {
      onSelectionChange(selectedGroupIds.filter(id => id !== groupId));
    } else {
      onSelectionChange([...selectedGroupIds, groupId]);
    }
  };

  const handleRemoveGroup = (groupId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    onSelectionChange(selectedGroupIds.filter(id => id !== groupId));
  };

  const handleCreateGroup = () => {
    setIsCreateDialogOpen(true);
    setIsOpen(false);
  };

  const handleGroupCreated = () => {
    loadGroups();
    setIsCreateDialogOpen(false);
  };

  return (
    <>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={isOpen}
            className="w-full justify-start text-left font-normal"
            disabled={disabled}
          >
            {selectedGroups.length === 0 ? (
              <span className="text-muted-foreground">{placeholder}</span>
            ) : (
              <div className="flex flex-wrap gap-1">
                {selectedGroups.map((group) => (
                  <Badge
                    key={group.id}
                    variant="secondary"
                    className="text-xs"
                  >
                    <div
                      className="w-2 h-2 rounded-full mr-1"
                      style={{ backgroundColor: group.color }}
                    />
                    {group.name}
                    <button
                      type="button"
                      className="ml-1 hover:bg-muted rounded-full p-0.5"
                      onClick={(e) => handleRemoveGroup(group.id, e)}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-0" align="start">
          <div className="p-3 border-b">
            <Input
              placeholder="Search groups..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8"
            />
          </div>
          <div className="max-h-60 overflow-auto">
            {loading ? (
              <div className="p-3 text-sm text-muted-foreground">
                Loading groups...
              </div>
            ) : filteredGroups.length === 0 ? (
              <div className="p-3 text-sm text-muted-foreground">
                {searchQuery ? 'No groups found' : 'No groups available'}
              </div>
            ) : (
              <div className="p-1">
                {filteredGroups.map((group) => (
                  <div
                    key={group.id}
                    className="flex items-center space-x-2 rounded-sm px-2 py-1.5 text-sm cursor-pointer hover:bg-accent"
                    onClick={() => handleGroupToggle(group.id)}
                  >
                    <div className="flex items-center space-x-2 flex-1">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: group.color }}
                      />
                      <span>{group.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({group.members?.length || 0})
                      </span>
                    </div>
                    {selectedGroupIds.includes(group.id) && (
                      <Check className="h-4 w-4" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="p-2 border-t">
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start"
              onClick={handleCreateGroup}
            >
              <Plus className="h-4 w-4 mr-2" />
              Create New Group
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      <GroupFormDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onSave={handleGroupCreated}
      />
    </>
  );
};