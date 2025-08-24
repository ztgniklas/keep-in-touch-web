// Service exports
export { ContactService } from './contact.service';
export { ContactGroupService } from './contact-group.service';
export { NoteService } from './note.service';
export { ReminderService } from './reminder.service';

// Service types
export type {
  CreateContactRequest,
  UpdateContactRequest,
  ContactSearchOptions,
} from './contact.service';

export type {
  CreateContactGroupRequest,
  UpdateContactGroupRequest,
  ContactGroupSearchOptions,
} from './contact-group.service';

export type {
  CreateNoteRequest,
  UpdateNoteRequest,
  NoteSearchOptions,
} from './note.service';

export type {
  CreateReminderRequest,
  UpdateReminderRequest,
  ReminderSchedulingOptions,
} from './reminder.service';