import { ContactService } from '../services/contact.service';
import type {
  CreateContactRequest,
  UpdateContactRequest,
  SearchQuery,
  ApiResponse,
  PaginatedResponse,
} from '../types/api';
import type { Contact } from '../../generated/prisma';

/**
 * Contact API endpoints for client-side operations
 * This provides a clean API interface for the frontend components
 */
export class ContactAPI {
  private contactService: ContactService;

  constructor() {
    this.contactService = new ContactService();
  }

  /**
   * Create a new contact
   */
  async createContact(contactData: CreateContactRequest): Promise<ApiResponse<Contact>> {
    return this.contactService.createContact(contactData);
  }

  /**
   * Update an existing contact
   */
  async updateContact(id: string, updates: UpdateContactRequest): Promise<ApiResponse<Contact>> {
    return this.contactService.updateContact(id, updates);
  }

  /**
   * Delete a contact
   */
  async deleteContact(id: string): Promise<ApiResponse<void>> {
    return this.contactService.deleteContact(id);
  }

  /**
   * Get a contact by ID
   */
  async getContact(id: string): Promise<ApiResponse<Contact>> {
    return this.contactService.getContact(id);
  }

  /**
   * Search contacts with pagination
   */
  async searchContacts(query: SearchQuery): Promise<PaginatedResponse<Contact>> {
    return this.contactService.searchContacts(query);
  }

  /**
   * Get contacts by group ID
   */
  async getContactsByGroup(groupId: string): Promise<ApiResponse<Contact[]>> {
    return this.contactService.getContactsByGroup(groupId);
  }

  /**
   * Get all contacts
   */
  async getAllContacts(): Promise<ApiResponse<Contact[]>> {
    return this.contactService.getAllContacts();
  }

  /**
   * Update last contact date
   */
  async updateLastContactDate(id: string, date?: Date): Promise<ApiResponse<Contact>> {
    return this.contactService.updateLastContactDate(id, date);
  }

  /**
   * Get total contacts count
   */
  async getContactsCount(): Promise<ApiResponse<number>> {
    return this.contactService.getContactsCount();
  }
}

// Export a singleton instance for use throughout the application
export const contactAPI = new ContactAPI();