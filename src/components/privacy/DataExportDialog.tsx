import { useState, useEffect } from 'react';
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { CalendarIcon, Download, FileText, Database } from 'lucide-react';
import { DataExportService, type ExportOptions } from '@/services/data-export.service';
import { useToast } from '@/hooks/useToast';

interface DataExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DataExportDialog({ open, onOpenChange }: DataExportDialogProps) {
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    includeContacts: true,
    includeNotes: true,
    includeReminders: true,
    includeGroups: true,
    format: 'json',
  });
  
  const [customFilename, setCustomFilename] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [preview, setPreview] = useState<{
    contactCount: number;
    noteCount: number;
    reminderCount: number;
    groupCount: number;
    estimatedSize: string;
  } | null>(null);
  
  const { toast } = useToast();
  const exportService = new DataExportService();

  useEffect(() => {
    if (open) {
      loadPreview();
    }
  }, [open, exportOptions]);

  const loadPreview = async () => {
    try {
      const previewData = await exportService.getExportPreview(exportOptions);
      setPreview(previewData);
    } catch (error) {
      console.error('Error loading export preview:', error);
      toast({
        title: 'Error',
        description: 'Failed to load export preview',
        variant: 'destructive',
      });
    }
  };

  const handleExport = async () => {
    if (!hasSelectedData()) {
      toast({
        title: 'No Data Selected',
        description: 'Please select at least one type of data to export',
        variant: 'destructive',
      });
      return;
    }

    setIsExporting(true);
    
    try {
      const filename = customFilename.trim() || undefined;
      await exportService.downloadExport(exportOptions, filename);
      
      toast({
        title: 'Export Successful',
        description: 'Your data has been exported successfully',
      });
      
      onOpenChange(false);
    } catch (error) {
      console.error('Error exporting data:', error);
      toast({
        title: 'Export Failed',
        description: 'Failed to export data. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const hasSelectedData = () => {
    return exportOptions.includeContacts || 
           exportOptions.includeNotes || 
           exportOptions.includeReminders || 
           exportOptions.includeGroups;
  };

  const updateExportOption = (key: keyof ExportOptions, value: any) => {
    setExportOptions(prev => ({ ...prev, [key]: value }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            Export Your Data
          </DialogTitle>
          <DialogDescription>
            Export your contacts, notes, reminders, and groups to a file. 
            You can choose the format and what data to include.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Data Selection */}
          <div>
            <h3 className="text-sm font-medium mb-3">Select Data to Export</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="contacts"
                  checked={exportOptions.includeContacts}
                  onCheckedChange={(checked) => 
                    updateExportOption('includeContacts', checked)
                  }
                />
                <Label htmlFor="contacts" className="text-sm">
                  Contacts {preview && `(${preview.contactCount})`}
                </Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="notes"
                  checked={exportOptions.includeNotes}
                  onCheckedChange={(checked) => 
                    updateExportOption('includeNotes', checked)
                  }
                />
                <Label htmlFor="notes" className="text-sm">
                  Notes {preview && `(${preview.noteCount})`}
                </Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="reminders"
                  checked={exportOptions.includeReminders}
                  onCheckedChange={(checked) => 
                    updateExportOption('includeReminders', checked)
                  }
                />
                <Label htmlFor="reminders" className="text-sm">
                  Reminders {preview && `(${preview.reminderCount})`}
                </Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="groups"
                  checked={exportOptions.includeGroups}
                  onCheckedChange={(checked) => 
                    updateExportOption('includeGroups', checked)
                  }
                />
                <Label htmlFor="groups" className="text-sm">
                  Groups {preview && `(${preview.groupCount})`}
                </Label>
              </div>
            </div>
          </div>

          <Separator />

          {/* Format Selection */}
          <div>
            <h3 className="text-sm font-medium mb-3">Export Format</h3>
            <RadioGroup
              value={exportOptions.format}
              onValueChange={(value) => updateExportOption('format', value as 'json' | 'csv')}
              className="grid grid-cols-2 gap-4"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="json" id="json" />
                <Label htmlFor="json" className="flex items-center gap-2 text-sm">
                  <Database className="h-4 w-4" />
                  JSON (Structured)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="csv" id="csv" />
                <Label htmlFor="csv" className="flex items-center gap-2 text-sm">
                  <FileText className="h-4 w-4" />
                  CSV (Spreadsheet)
                </Label>
              </div>
            </RadioGroup>
          </div>

          <Separator />

          {/* Custom Filename */}
          <div>
            <Label htmlFor="filename" className="text-sm font-medium">
              Custom Filename (Optional)
            </Label>
            <Input
              id="filename"
              placeholder={`keep-in-touch-export-${new Date().toISOString().split('T')[0]}`}
              value={customFilename}
              onChange={(e) => setCustomFilename(e.target.value)}
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Leave empty to use default filename with current date
            </p>
          </div>

          {/* Export Preview */}
          {preview && (
            <Card className="p-4">
              <h3 className="text-sm font-medium mb-2">Export Preview</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Estimated Size:</span>
                  <span className="ml-2 font-medium">{preview.estimatedSize}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Format:</span>
                  <span className="ml-2 font-medium uppercase">{exportOptions.format}</span>
                </div>
              </div>
              
              {hasSelectedData() && (
                <div className="mt-3 pt-3 border-t">
                  <p className="text-xs text-muted-foreground">
                    This export will include{' '}
                    {[
                      exportOptions.includeContacts && `${preview.contactCount} contacts`,
                      exportOptions.includeNotes && `${preview.noteCount} notes`,
                      exportOptions.includeReminders && `${preview.reminderCount} reminders`,
                      exportOptions.includeGroups && `${preview.groupCount} groups`,
                    ].filter(Boolean).join(', ')}.
                  </p>
                </div>
              )}
            </Card>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isExporting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleExport}
            disabled={isExporting || !hasSelectedData()}
          >
            {isExporting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Export Data
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}