// Core Models
export * from './models';

// API Types
export * from './api';

// Service Interfaces
export * from './services';

// Form Types
export * from './forms';

// Type Guards and Validation Helpers
export * from './guards';

// Re-export commonly used types for convenience
export type {
  Contact,
  ContactGroup,
  Reminder,
  Note,
  ReminderFrequency,
  ReminderStatus,
} from './models';

export type {
  CreateContactRequest,
  UpdateContactRequest,
  SearchQuery,
  ApiResponse,
  PaginatedResponse,
  ApiError,
} from './api';

export type {
  ContactService,
  ReminderService,
  ContactGroupService,
  NoteService,
  SuggestionService,
  NotificationService,
  StorageService,
} from './services';

export type {
  ContactFormData,
  ContactFormValues,
  FormState,
  UseFormReturn,
  AsyncState,
  MutationState,
} from './forms';
