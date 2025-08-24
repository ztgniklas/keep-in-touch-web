import React, { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog';
import { ContactGroupService } from '../../services/contact-group.service';
import type { ContactGroup } from '../../types/models';

interface DeleteGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group: ContactGroup;
  onDelete: () => void;
}

export const DeleteGroupDialog: React.FC<DeleteGroupDialogProps> = ({
  open,
  onOpenChange,
  group,
  onDelete,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const groupService = new ContactGroupService();

  const handleDelete = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await groupService.deleteGroup(group.id);

      if (response.success) {
        onDelete();
        onOpenChange(false);
      } else {
        setError(response.message || 'Failed to delete group');
      }
    } catch (err) {
      setError('An unexpected error occurred');
      console.error('Error deleting group:', err);
    } finally {
      setLoading(false);
    }
  };

  const contactCount = group.members?.length || 0;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Group</AlertDialogTitle>
          <AlertDialogDescription className="space-y-2">
            <div>
              Are you sure you want to delete the group "{group.name}"?
            </div>
            {contactCount > 0 && (
              <div className="text-destructive font-medium">
                This group contains {contactCount} contact{contactCount !== 1 ? 's' : ''}. 
                You must remove all contacts from the group before deleting it.
              </div>
            )}
            {contactCount === 0 && (
              <div>
                This action cannot be undone.
              </div>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {error && (
          <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
            {error}
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={loading || contactCount > 0}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {loading ? 'Deleting...' : 'Delete Group'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};