import React, { useState, useEffect } from 'react';
import { Filter, X } from 'lucide-react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../ui/popover';
import { Input } from '../ui/input';
import { Separator } from '../ui/separator';
import { ContactGroupService } from '../../services/contact-group.service';
import type { ContactGroup } from '../../types/models';

interface GroupFilterProps {
  selectedGroupIds: string[];
  onSelectionChange: (groupIds: string[]) => void;
  disabled?: boolean;
}

export const GroupFilter: React.FC<GroupFilterProps> = ({
  selectedGroupIds,
  onSelectionChange,
  disabled = false,
}) => {
  const [groups, setGroups] = useState<ContactGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);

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

  const handleClearAll = () => {
    onSelectionChange([]);
  };

  const handleSelectAll = () => {
    onSelectionChange(groups.map(group => group.id));
  };

  const getContactCount = (group: ContactGroup): number => {
    return group.members?.length || 0;
  };

  return (
    <div className="flex items-center gap-2">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-8"
            disabled={disabled}
          >
            <Filter className="h-4 w-4 mr-2" />
            Groups
            {selectedGroupIds.length > 0 && (
              <Badge variant="secondary" className="ml-2 h-5 px-1.5 text-xs">
                {selectedGroupIds.length}
              </Badge>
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
          
          <div className="p-2 border-b">
            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSelectAll}
                disabled={loading || groups.length === 0}
              >
                Select All
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearAll}
                disabled={selectedGroupIds.length === 0}
              >
                Clear All
              </Button>
            </div>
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
                    <input
                      type="checkbox"
                      checked={selectedGroupIds.includes(group.id)}
                      onChange={() => handleGroupToggle(group.id)}
                      className="h-4 w-4 rounded border-gray-300"
                    />
                    <div className="flex items-center space-x-2 flex-1">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: group.color }}
                      />
                      <span>{group.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({getContactCount(group)})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </PopoverContent>
      </Popover>

      {selectedGroups.length > 0 && (
        <>
          <Separator orientation="vertical" className="h-4" />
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
                  onClick={() => handleGroupToggle(group.id)}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        </>
      )}
    </div>
  );
};