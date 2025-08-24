import { ContactService } from './contact.service';
import { NoteService } from './note.service';
import { ReminderService } from './reminder.service';
import { ContactGroupService } from './contact-group.service';
import { CacheService } from '../database/indexeddb/cache.service';

export interface PrivacySettings {
  dataEncryption: boolean;
  autoDeleteOldData: boolean;
  autoDeleteDays: number;
  shareAnalytics: boolean;
  shareUsageData: boolean;
}

export interface DataDeletionOptions {
  deleteContacts: boolean;
  deleteNotes: boolean;
  deleteReminders: boolean;
  deleteGroups: boolean;
  deleteSettings: boolean;
  confirmationText: string;
}

export class PrivacyService {
  private contactService: ContactService;
  private noteService: NoteService;
  private reminderService: ReminderService;
  private groupService: ContactGroupService;
  private cacheService: CacheService;
  private readonly CONFIRMATION_TEXT = 'DELETE ALL DATA';

  constructor() {
    this.contactService = new ContactService();
    this.noteService = new NoteService();
    this.reminderService = new ReminderService();
    this.groupService = new ContactGroupService();
    this.cacheService = new CacheService();
  }

  // Privacy Settings Management
  async getPrivacySettings(): Promise<PrivacySettings> {
    try {
      const settings = localStorage.getItem('privacy-settings');
      if (settings) {
        return JSON.parse(settings);
      }
      
      // Default privacy settings
      return {
        dataEncryption: false,
        autoDeleteOldData: false,
        autoDeleteDays: 365,
        shareAnalytics: false,
        shareUsageData: false,
      };
    } catch (error) {
      console.error('Error getting privacy settings:', error);
      return {
        dataEncryption: false,
        autoDeleteOldData: false,
        autoDeleteDays: 365,
        shareAnalytics: false,
        shareUsageData: false,
      };
    }
  }

  async updatePrivacySettings(settings: Partial<PrivacySettings>): Promise<void> {
    try {
      const currentSettings = await this.getPrivacySettings();
      const updatedSettings = { ...currentSettings, ...settings };
      
      localStorage.setItem('privacy-settings', JSON.stringify(updatedSettings));
      
      // Apply encryption setting if changed
      if (settings.dataEncryption !== undefined) {
        if (settings.dataEncryption) {
          await this.enableDataEncryption();
        } else {
          await this.disableDataEncryption();
        }
      }
      
      // Set up auto-deletion if enabled
      if (settings.autoDeleteOldData !== undefined || settings.autoDeleteDays !== undefined) {
        if (updatedSettings.autoDeleteOldData) {
          await this.scheduleAutoDataDeletion(updatedSettings.autoDeleteDays);
        }
      }
    } catch (error) {
      console.error('Error updating privacy settings:', error);
      throw new Error('Failed to update privacy settings');
    }
  }

  // Data Encryption
  private async enableDataEncryption(): Promise<void> {
    try {
      // Generate encryption key if not exists
      let encryptionKey = localStorage.getItem('encryption-key');
      if (!encryptionKey) {
        encryptionKey = await this.generateEncryptionKey();
        localStorage.setItem('encryption-key', encryptionKey);
      }
      
      // Note: In a real implementation, you would encrypt existing data here
      console.log('Data encryption enabled');
    } catch (error) {
      console.error('Error enabling data encryption:', error);
      throw new Error('Failed to enable data encryption');
    }
  }

  private async disableDataEncryption(): Promise<void> {
    try {
      // Note: In a real implementation, you would decrypt existing data here
      localStorage.removeItem('encryption-key');
      console.log('Data encryption disabled');
    } catch (error) {
      console.error('Error disabling data encryption:', error);
      throw new Error('Failed to disable data encryption');
    }
  }

  private async generateEncryptionKey(): Promise<string> {
    // Simple key generation for demo purposes
    // In production, use proper cryptographic key generation
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  async encryptData(data: string): Promise<string> {
    try {
      const settings = await this.getPrivacySettings();
      if (!settings.dataEncryption) {
        return data;
      }

      const encryptionKey = localStorage.getItem('encryption-key');
      if (!encryptionKey) {
        throw new Error('Encryption key not found');
      }

      // Simple encryption for demo purposes
      // In production, use proper encryption algorithms like AES
      const encoded = btoa(data);
      return `encrypted:${encoded}`;
    } catch (error) {
      console.error('Error encrypting data:', error);
      return data; // Return original data if encryption fails
    }
  }

  async decryptData(encryptedData: string): Promise<string> {
    try {
      if (!encryptedData.startsWith('encrypted:')) {
        return encryptedData; // Data is not encrypted
      }

      const settings = await this.getPrivacySettings();
      if (!settings.dataEncryption) {
        return encryptedData;
      }

      const encryptionKey = localStorage.getItem('encryption-key');
      if (!encryptionKey) {
        throw new Error('Encryption key not found');
      }

      // Simple decryption for demo purposes
      const encoded = encryptedData.replace('encrypted:', '');
      return atob(encoded);
    } catch (error) {
      console.error('Error decrypting data:', error);
      return encryptedData; // Return original data if decryption fails
    }
  }

  // Data Deletion
  async deleteAllData(options: DataDeletionOptions): Promise<void> {
    // Verify confirmation text
    if (options.confirmationText !== this.CONFIRMATION_TEXT) {
      throw new Error('Invalid confirmation text');
    }

    try {
      const deletionPromises: Promise<any>[] = [];

      if (options.deleteContacts) {
        deletionPromises.push(this.deleteAllContacts());
      }

      if (options.deleteNotes) {
        deletionPromises.push(this.deleteAllNotes());
      }

      if (options.deleteReminders) {
        deletionPromises.push(this.deleteAllReminders());
      }

      if (options.deleteGroups) {
        deletionPromises.push(this.deleteAllGroups());
      }

      if (options.deleteSettings) {
        deletionPromises.push(this.deleteAllSettings());
      }

      await Promise.all(deletionPromises);

      // Clear cache
      await this.cacheService.clearCache();

      console.log('All selected data has been deleted');
    } catch (error) {
      console.error('Error deleting data:', error);
      throw new Error('Failed to delete data');
    }
  }

  private async deleteAllContacts(): Promise<void> {
    const response = await this.contactService.getAllContacts();
    if (response.success) {
      const deletePromises = response.data.map(contact => 
        this.contactService.deleteContact(contact.id)
      );
      await Promise.all(deletePromises);
    }
  }

  private async deleteAllNotes(): Promise<void> {
    const response = await this.noteService.getAllNotes();
    if (response.success) {
      const deletePromises = response.data.map(note => 
        this.noteService.deleteNote(note.id)
      );
      await Promise.all(deletePromises);
    }
  }

  private async deleteAllReminders(): Promise<void> {
    const response = await this.reminderService.getAllReminders();
    if (response.success) {
      const deletePromises = response.data.map(reminder => 
        this.reminderService.deleteReminder(reminder.id)
      );
      await Promise.all(deletePromises);
    }
  }

  private async deleteAllGroups(): Promise<void> {
    const response = await this.groupService.getAllGroups();
    if (response.success) {
      const deletePromises = response.data.map(group => 
        this.groupService.deleteGroup(group.id)
      );
      await Promise.all(deletePromises);
    }
  }

  private async deleteAllSettings(): Promise<void> {
    // Clear all localStorage settings
    const keysToRemove = [
      'privacy-settings',
      'encryption-key',
      'notification-settings',
      'reminder-settings',
      'accessibility-settings',
      'app-preferences'
    ];

    keysToRemove.forEach(key => {
      localStorage.removeItem(key);
    });
  }

  // Auto Data Deletion
  private async scheduleAutoDataDeletion(days: number): Promise<void> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);

      // Delete old notes
      const notesResponse = await this.noteService.getAllNotes();
      if (notesResponse.success) {
        const oldNotes = notesResponse.data.filter(note => 
          new Date(note.createdAt) < cutoffDate
        );
        
        for (const note of oldNotes) {
          await this.noteService.deleteNote(note.id);
        }
      }

      // Delete old completed reminders
      const remindersResponse = await this.reminderService.getAllReminders();
      if (remindersResponse.success) {
        const oldReminders = remindersResponse.data.filter(reminder => 
          reminder.completedAt && new Date(reminder.completedAt) < cutoffDate
        );
        
        for (const reminder of oldReminders) {
          await this.reminderService.deleteReminder(reminder.id);
        }
      }

      console.log(`Auto-deleted data older than ${days} days`);
    } catch (error) {
      console.error('Error in auto data deletion:', error);
    }
  }

  // Data Usage Analytics
  async getDataUsageStats(): Promise<{
    totalContacts: number;
    totalNotes: number;
    totalReminders: number;
    totalGroups: number;
    storageUsed: string;
    lastExport?: Date;
    lastBackup?: Date;
  }> {
    try {
      const [contactsResponse, notesResponse, remindersResponse, groupsResponse] = await Promise.all([
        this.contactService.getContactsCount(),
        this.noteService.getNotesCount(),
        this.reminderService.getRemindersCount(),
        this.groupService.getGroupsCount(),
      ]);

      // Estimate storage usage
      const totalItems = 
        (contactsResponse.success ? contactsResponse.data : 0) +
        (notesResponse.success ? notesResponse.data : 0) +
        (remindersResponse.success ? remindersResponse.data : 0) +
        (groupsResponse.success ? groupsResponse.data : 0);

      const estimatedStorageKB = Math.ceil(totalItems * 0.5); // Rough estimate
      const storageUsed = estimatedStorageKB < 1024 
        ? `${estimatedStorageKB} KB`
        : `${(estimatedStorageKB / 1024).toFixed(1)} MB`;

      return {
        totalContacts: contactsResponse.success ? contactsResponse.data : 0,
        totalNotes: notesResponse.success ? notesResponse.data : 0,
        totalReminders: remindersResponse.success ? remindersResponse.data : 0,
        totalGroups: groupsResponse.success ? groupsResponse.data : 0,
        storageUsed,
        lastExport: this.getLastExportDate(),
        lastBackup: this.getLastBackupDate(),
      };
    } catch (error) {
      console.error('Error getting data usage stats:', error);
      return {
        totalContacts: 0,
        totalNotes: 0,
        totalReminders: 0,
        totalGroups: 0,
        storageUsed: '0 KB',
      };
    }
  }

  private getLastExportDate(): Date | undefined {
    const lastExport = localStorage.getItem('last-export-date');
    return lastExport ? new Date(lastExport) : undefined;
  }

  private getLastBackupDate(): Date | undefined {
    const lastBackup = localStorage.getItem('last-backup-date');
    return lastBackup ? new Date(lastBackup) : undefined;
  }

  async recordExport(): Promise<void> {
    localStorage.setItem('last-export-date', new Date().toISOString());
  }

  async recordBackup(): Promise<void> {
    localStorage.setItem('last-backup-date', new Date().toISOString());
  }

  // Utility Methods
  getRequiredConfirmationText(): string {
    return this.CONFIRMATION_TEXT;
  }

  async validateDataIntegrity(): Promise<boolean> {
    try {
      // Basic data integrity checks
      const [contactsResponse, notesResponse, remindersResponse] = await Promise.all([
        this.contactService.getAllContacts(),
        this.noteService.getAllNotes(),
        this.reminderService.getAllReminders(),
      ]);

      if (!contactsResponse.success || !notesResponse.success || !remindersResponse.success) {
        return false;
      }

      // Check for orphaned notes (notes without valid contacts)
      const contactIds = new Set(contactsResponse.data.map(c => c.id));
      const orphanedNotes = notesResponse.data.filter(note => !contactIds.has(note.contactId));
      
      // Check for orphaned reminders
      const orphanedReminders = remindersResponse.data.filter(reminder => !contactIds.has(reminder.contactId));

      if (orphanedNotes.length > 0 || orphanedReminders.length > 0) {
        console.warn(`Found ${orphanedNotes.length} orphaned notes and ${orphanedReminders.length} orphaned reminders`);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error validating data integrity:', error);
      return false;
    }
  }
}