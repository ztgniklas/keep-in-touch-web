import { ReminderFrequency } from './models';
import type { Contact, ContactGroup, Reminder, Note } from './models';
import type {
  CreateContactRequest,
  UpdateContactRequest,
  CreateContactGroupRequest,
  UpdateContactGroupRequest,
  CreateReminderRequest,
  UpdateReminderRequest,
  CreateNoteRequest,
  UpdateNoteRequest,
  SearchQuery,
  ReminderQuery,
  ApiResponse,
  PaginatedResponse,
} from './api';

// Contact Service Interface
export interface ContactService {
  createContact(contact: CreateContactRequest): Promise<ApiResponse<Contact>>;
  updateContact(
    id: string,
    updates: UpdateContactRequest
  ): Promise<ApiResponse<Contact>>;
  deleteContact(id: string): Promise<ApiResponse<void>>;
  getContact(id: string): Promise<ApiResponse<Contact>>;
  searchContacts(query: SearchQuery): Promise<PaginatedResponse<Contact>>;
  getContactsByGroup(groupId: string): Promise<ApiResponse<Contact[]>>;
  getAllContacts(): Promise<ApiResponse<Contact[]>>;
}

// Contact Group Service Interface
export interface ContactGroupService {
  createGroup(
    group: CreateContactGroupRequest
  ): Promise<ApiResponse<ContactGroup>>;
  updateGroup(
    id: string,
    updates: UpdateContactGroupRequest
  ): Promise<ApiResponse<ContactGroup>>;
  deleteGroup(id: string): Promise<ApiResponse<void>>;
  getGroup(id: string): Promise<ApiResponse<ContactGroup>>;
  getAllGroups(): Promise<ApiResponse<ContactGroup[]>>;
  addContactToGroup(
    contactId: string,
    groupId: string
  ): Promise<ApiResponse<void>>;
  removeContactFromGroup(
    contactId: string,
    groupId: string
  ): Promise<ApiResponse<void>>;
}

// Reminder Service Interface
export interface ReminderService {
  createReminder(
    reminder: CreateReminderRequest
  ): Promise<ApiResponse<Reminder>>;
  updateReminder(
    id: string,
    updates: UpdateReminderRequest
  ): Promise<ApiResponse<Reminder>>;
  deleteReminder(id: string): Promise<ApiResponse<void>>;
  getReminder(id: string): Promise<ApiResponse<Reminder>>;
  getActiveReminders(): Promise<ApiResponse<Reminder[]>>;
  getReminders(query: ReminderQuery): Promise<PaginatedResponse<Reminder>>;
  scheduleReminder(
    contactId: string,
    frequency: ReminderFrequency
  ): Promise<ApiResponse<Reminder>>;
  skipReminder(reminderId: string): Promise<ApiResponse<Reminder>>;
  rescheduleReminder(
    reminderId: string,
    newDate: Date
  ): Promise<ApiResponse<Reminder>>;
  completeReminder(reminderId: string): Promise<ApiResponse<Reminder>>;
}

// Note Service Interface
export interface NoteService {
  createNote(note: CreateNoteRequest): Promise<ApiResponse<Note>>;
  updateNote(
    id: string,
    updates: UpdateNoteRequest
  ): Promise<ApiResponse<Note>>;
  deleteNote(id: string): Promise<ApiResponse<void>>;
  getNote(id: string): Promise<ApiResponse<Note>>;
  getNotesByContact(contactId: string): Promise<ApiResponse<Note[]>>;
  searchNotes(query: string, contactId?: string): Promise<ApiResponse<Note[]>>;
}

// Suggestion Service Interface
export interface SuggestionService {
  generateConversationStarters(
    contactId: string
  ): Promise<ApiResponse<string[]>>;
  getGenericSuggestions(): Promise<ApiResponse<string[]>>;
  updateSuggestionPreferences(
    preferences: SuggestionPreferences
  ): Promise<ApiResponse<void>>;
}

// Notification Service Interface
export interface NotificationService {
  requestPermission(): Promise<boolean>;
  scheduleNotification(
    reminderId: string,
    scheduledDate: Date,
    message: string
  ): Promise<void>;
  cancelNotification(reminderId: string): Promise<void>;
  showNotification(
    title: string,
    message: string,
    data?: unknown
  ): Promise<void>;
}

// Data Sync Service Interface
export interface DataSyncService {
  syncData(): Promise<ApiResponse<void>>;
  getLastSyncTime(): Promise<Date | null>;
  queueOfflineOperation(operation: OfflineOperation): Promise<void>;
  processOfflineQueue(): Promise<ApiResponse<void>>;
}

// Supporting Types
export interface SuggestionPreferences {
  includePersonalNotes: boolean;
  includeGenericStarters: boolean;
  maxSuggestions: number;
  categories: string[];
}

export interface OfflineOperation {
  id: string;
  type: 'create' | 'update' | 'delete';
  entity: 'contact' | 'group' | 'reminder' | 'note';
  data: unknown;
  timestamp: Date;
}

// Storage Service Interface
export interface StorageService {
  // Generic storage operations
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
  clear(): Promise<void>;

  // Specific entity operations
  getContacts(): Promise<Contact[]>;
  saveContact(contact: Contact): Promise<void>;
  removeContact(id: string): Promise<void>;

  getGroups(): Promise<ContactGroup[]>;
  saveGroup(group: ContactGroup): Promise<void>;
  removeGroup(id: string): Promise<void>;

  getReminders(): Promise<Reminder[]>;
  saveReminder(reminder: Reminder): Promise<void>;
  removeReminder(id: string): Promise<void>;

  getNotes(): Promise<Note[]>;
  saveNote(note: Note): Promise<void>;
  removeNote(id: string): Promise<void>;
}
