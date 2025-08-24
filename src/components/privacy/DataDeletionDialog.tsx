import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { PrivacyService, type DataDeletionOptions } from '@/services/privacy.service';
import { useToast } from '@/hooks/useToast';

interface DataDeletionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DataDeletionDialog({ open, onOpenChange }: DataDeletionDialogProps) {
  const [deletionOptions, setDeletionOptions] = useState<DataDeletionOptions>({
    deleteContacts: false,
    deleteNotes: false,
    deleteReminders: false,
    deleteGroups: false,
    deleteSettings: false,
    confirmationText: '',
  });
  
  const [isDeleting, setIsDeleting] = useState(false);
  const [step, setStep] = useState<'selection' | 'confirmation'>('selection');
  
  const { toast } = useToast();
  const privacyService = new PrivacyService();
  const requiredConfirmationText = privacyService.getRequiredConfirmationText();

  const handleNext = () => {
    if (!hasSelectedData()) {
      toast({
        title: 'No Data Selected',
        description: 'Please select at least one type of data to delete',
        variant: 'destructive',
      });
      return;
    }
    setStep('confirmation');
  };

  const handleBack = () => {
    setStep('selection');
    setDeletionOptions(prev => ({ ...prev, confirmationText: '' }));
  };

  const handleDelete = async () => {
    if (deletionOptions.confirmationText !== requiredConfirmationText) {
      toast({
        title: 'Invalid Confirmation',
        description: `Please type "${requiredConfirmationText}" to confirm`,
        variant: 'destructive',
      });
      return;
    }

    setIsDeleting(true);
    
    try {
      await privacyService.deleteAllData(deletionOptions);
      
      toast({
        title: 'Data Deleted',
        description: 'Selected data has been permanently deleted',
      });
      
      onOpenChange(false);
      
      // Reload the page to reflect changes
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (error) {
      console.error('Error deleting data:', error);
      toast({
        title: 'Deletion Failed',
        description: error instanceof Error ? error.message : 'Failed to delete data',
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const hasSelectedData = () => {
    return deletionOptions.deleteContacts || 
           deletionOptions.deleteNotes || 
           deletionOptions.deleteReminders || 
           deletionOptions.deleteGroups ||
           deletionOptions.deleteSettings;
  };

  const updateDeletionOption = (key: keyof DataDeletionOptions, value: any) => {
    setDeletionOptions(prev => ({ ...prev, [key]: value }));
  };

  const handleClose = () => {
    setStep('selection');
    setDeletionOptions({
      deleteContacts: false,
      deleteNotes: false,
      deleteReminders: false,
      deleteGroups: false,
      deleteSettings: false,
      confirmationText: '',
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            Delete Data
          </DialogTitle>
          <DialogDescription>
            {step === 'selection' 
              ? 'Select the data you want to permanently delete. This action cannot be undone.'
              : 'Please confirm that you want to permanently delete the selected data.'
            }
          </DialogDescription>
        </DialogHeader>

        {step === 'selection' ? (
          <div className="space-y-4">
            <Card className="p-4 border-destructive/20 bg-destructive/5">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-destructive mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-destructive">
                    Warning: This action is irreversible
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Make sure to export your data first if you want to keep a backup.
                  </p>
                </div>
              </div>
            </Card>

            <div>
              <h3 className="text-sm font-medium mb-3">Select Data to Delete</h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="delete-contacts"
                    checked={deletionOptions.deleteContacts}
                    onCheckedChange={(checked) => 
                      updateDeletionOption('deleteContacts', checked)
                    }
                  />
                  <Label htmlFor="delete-contacts" className="text-sm">
                    All Contacts
                  </Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="delete-notes"
                    checked={deletionOptions.deleteNotes}
                    onCheckedChange={(checked) => 
                      updateDeletionOption('deleteNotes', checked)
                    }
                  />
                  <Label htmlFor="delete-notes" className="text-sm">
                    All Notes
                  </Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="delete-reminders"
                    checked={deletionOptions.deleteReminders}
                    onCheckedChange={(checked) => 
                      updateDeletionOption('deleteReminders', checked)
                    }
                  />
                  <Label htmlFor="delete-reminders" className="text-sm">
                    All Reminders
                  </Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="delete-groups"
                    checked={deletionOptions.deleteGroups}
                    onCheckedChange={(checked) => 
                      updateDeletionOption('deleteGroups', checked)
                    }
                  />
                  <Label htmlFor="delete-groups" className="text-sm">
                    All Groups
                  </Label>
                </div>

                <Separator />
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="delete-settings"
                    checked={deletionOptions.deleteSettings}
                    onCheckedChange={(checked) => 
                      updateDeletionOption('deleteSettings', checked)
                    }
                  />
                  <Label htmlFor="delete-settings" className="text-sm">
                    App Settings & Preferences
                  </Label>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <Card className="p-4 border-destructive bg-destructive/5">
              <h3 className="text-sm font-medium text-destructive mb-2">
                You are about to delete:
              </h3>
              <ul className="text-xs space-y-1">
                {deletionOptions.deleteContacts && <li>• All contacts</li>}
                {deletionOptions.deleteNotes && <li>• All notes</li>}
                {deletionOptions.deleteReminders && <li>• All reminders</li>}
                {deletionOptions.deleteGroups && <li>• All groups</li>}
                {deletionOptions.deleteSettings && <li>• All app settings</li>}
              </ul>
            </Card>

            <div>
              <Label htmlFor="confirmation" className="text-sm font-medium">
                Type "{requiredConfirmationText}" to confirm:
              </Label>
              <Input
                id="confirmation"
                value={deletionOptions.confirmationText}
                onChange={(e) => updateDeletionOption('confirmationText', e.target.value)}
                placeholder={requiredConfirmationText}
                className="mt-2"
                autoComplete="off"
              />
            </div>
          </div>
        )}

        <DialogFooter>
          {step === 'selection' ? (
            <>
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleNext}
                disabled={!hasSelectedData()}
              >
                Continue
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={handleBack} disabled={isDeleting}>
                Back
              </Button>
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={isDeleting || deletionOptions.confirmationText !== requiredConfirmationText}
              >
                {isDeleting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Forever
                  </>
                )}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}