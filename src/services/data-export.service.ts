import { ContactService } from './contact.service';
import { NoteService } from './note.service';
import { ReminderService } from './reminder.service';
import { ContactGroupService } from './contact-group.service';
import type { Contact, Note, Reminder, ContactGroup } from '../types/models';

export interface ExportData {
  contacts: Contact[];
  notes: Note[];
  reminders: Reminder[];
  groups: ContactGroup[];
  exportDate: string;
  version: string;
}

export interface ExportOptions {
  includeContacts: boolean;
  includeNotes: boolean;
  includeReminders: boolean;
  includeGroups: boolean;
  format: 'json' | 'csv';
  dateRange?: {
    start: Date;
    end: Date;
  };
}

export class DataExportService {
  private contactService: ContactService;
  private noteService: NoteService;
  private reminderService: ReminderService;
  private groupService: ContactGroupService;

  constructor() {
    this.contactService = new ContactService();
    this.noteService = new NoteService();
    this.reminderService = new ReminderService();
    this.groupService = new ContactGroupService();
  }

  async exportData(options: ExportOptions): Promise<string> {
    try {
      const exportData: ExportData = {
        contacts: [],
        notes: [],
        reminders: [],
        groups: [],
        exportDate: new Date().toISOString(),
        version: '1.0.0',
      };

      // Export contacts
      if (options.includeContacts) {
        const contactsResponse = await this.contactService.getAllContacts();
        if (contactsResponse.success) {
          exportData.contacts = contactsResponse.data;
        }
      }

      // Export notes
      if (options.includeNotes) {
        const notesResponse = await this.noteService.getAllNotes();
        if (notesResponse.success) {
          let notes = notesResponse.data;
          
          // Apply date range filter if specified
          if (options.dateRange) {
            notes = notes.filter(note => {
              const noteDate = new Date(note.createdAt);
              return noteDate >= options.dateRange!.start && noteDate <= options.dateRange!.end;
            });
          }
          
          exportData.notes = notes;
        }
      }

      // Export reminders
      if (options.includeReminders) {
        const remindersResponse = await this.reminderService.getAllReminders();
        if (remindersResponse.success) {
          let reminders = remindersResponse.data;
          
          // Apply date range filter if specified
          if (options.dateRange) {
            reminders = reminders.filter(reminder => {
              const reminderDate = new Date(reminder.createdAt);
              return reminderDate >= options.dateRange!.start && reminderDate <= options.dateRange!.end;
            });
          }
          
          exportData.reminders = reminders;
        }
      }

      // Export groups
      if (options.includeGroups) {
        const groupsResponse = await this.groupService.getAllGroups();
        if (groupsResponse.success) {
          exportData.groups = groupsResponse.data;
        }
      }

      // Format the data based on the requested format
      if (options.format === 'csv') {
        return this.formatAsCSV(exportData, options);
      } else {
        return JSON.stringify(exportData, null, 2);
      }
    } catch (error) {
      console.error('Error exporting data:', error);
      throw new Error('Failed to export data');
    }
  }

  private formatAsCSV(data: ExportData, options: ExportOptions): string {
    const csvSections: string[] = [];

    if (options.includeContacts && data.contacts.length > 0) {
      csvSections.push('CONTACTS');
      csvSections.push('Name,Email,Phone,Groups,Last Contact Date,Created At');
      
      data.contacts.forEach(contact => {
        const groups = contact.groups.map(g => g.name).join(';');
        const lastContact = contact.lastContactDate ? new Date(contact.lastContactDate).toISOString() : '';
        const createdAt = new Date(contact.createdAt).toISOString();
        
        csvSections.push(`"${contact.name}","${contact.email || ''}","${contact.phone || ''}","${groups}","${lastContact}","${createdAt}"`);
      });
      csvSections.push('');
    }

    if (options.includeNotes && data.notes.length > 0) {
      csvSections.push('NOTES');
      csvSections.push('Contact ID,Content,Created At');
      
      data.notes.forEach(note => {
        const content = note.content.replace(/"/g, '""'); // Escape quotes
        const createdAt = new Date(note.createdAt).toISOString();
        
        csvSections.push(`"${note.contactId}","${content}","${createdAt}"`);
      });
      csvSections.push('');
    }

    if (options.includeReminders && data.reminders.length > 0) {
      csvSections.push('REMINDERS');
      csvSections.push('Contact ID,Scheduled Date,Frequency,Status,Created At');
      
      data.reminders.forEach(reminder => {
        const scheduledDate = new Date(reminder.scheduledDate).toISOString();
        const createdAt = new Date(reminder.createdAt).toISOString();
        
        csvSections.push(`"${reminder.contactId}","${scheduledDate}","${reminder.frequency}","${reminder.status}","${createdAt}"`);
      });
      csvSections.push('');
    }

    if (options.includeGroups && data.groups.length > 0) {
      csvSections.push('GROUPS');
      csvSections.push('Name,Color,Default Reminder Frequency,Contact Count,Created At');
      
      data.groups.forEach(group => {
        const createdAt = new Date(group.createdAt).toISOString();
        
        csvSections.push(`"${group.name}","${group.color}","${group.defaultReminderFrequency || ''}","${group.contactCount}","${createdAt}"`);
      });
    }

    return csvSections.join('\n');
  }

  async downloadExport(options: ExportOptions, filename?: string): Promise<void> {
    try {
      const data = await this.exportData(options);
      const extension = options.format === 'csv' ? 'csv' : 'json';
      const defaultFilename = `keep-in-touch-export-${new Date().toISOString().split('T')[0]}.${extension}`;
      
      const blob = new Blob([data], { 
        type: options.format === 'csv' ? 'text/csv' : 'application/json' 
      });
      
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename || defaultFilename;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading export:', error);
      throw new Error('Failed to download export');
    }
  }

  async getExportPreview(options: ExportOptions): Promise<{
    contactCount: number;
    noteCount: number;
    reminderCount: number;
    groupCount: number;
    estimatedSize: string;
  }> {
    try {
      let contactCount = 0;
      let noteCount = 0;
      let reminderCount = 0;
      let groupCount = 0;

      if (options.includeContacts) {
        const response = await this.contactService.getContactsCount();
        if (response.success) {
          contactCount = response.data;
        }
      }

      if (options.includeNotes) {
        const response = await this.noteService.getNotesCount();
        if (response.success) {
          noteCount = response.data;
        }
      }

      if (options.includeReminders) {
        const response = await this.reminderService.getRemindersCount();
        if (response.success) {
          reminderCount = response.data;
        }
      }

      if (options.includeGroups) {
        const response = await this.groupService.getGroupsCount();
        if (response.success) {
          groupCount = response.data;
        }
      }

      // Rough estimation of file size (in KB)
      const estimatedSizeKB = Math.ceil(
        (contactCount * 0.5) + // ~0.5KB per contact
        (noteCount * 0.3) +    // ~0.3KB per note
        (reminderCount * 0.2) + // ~0.2KB per reminder
        (groupCount * 0.1)      // ~0.1KB per group
      );

      const estimatedSize = estimatedSizeKB < 1024 
        ? `${estimatedSizeKB} KB`
        : `${(estimatedSizeKB / 1024).toFixed(1)} MB`;

      return {
        contactCount,
        noteCount,
        reminderCount,
        groupCount,
        estimatedSize,
      };
    } catch (error) {
      console.error('Error getting export preview:', error);
      return {
        contactCount: 0,
        noteCount: 0,
        reminderCount: 0,
        groupCount: 0,
        estimatedSize: '0 KB',
      };
    }
  }
}