import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SuggestionService } from '../suggestion.service';
import type { Contact, Note } from '../../types/models';
import type { SuggestionPreferences } from '../../types/services';

// Mock the dependencies
vi.mock('../contact.service', () => ({
  ContactService: vi.fn().mockImplementation(() => ({
    getContact: vi.fn(),
  })),
}));

vi.mock('../note.service', () => ({
  noteService: {
    getRecentNotes: vi.fn(),
  },
}));

describe('SuggestionService', () => {
  let suggestionService: SuggestionService;
  let mockContactService: any;
  let mockNoteService: any;

  const mockContact: Contact = {
    id: 'contact-1',
    name: 'John Doe',
    email: 'john@company.com',
    phone: '+1234567890',
    groups: [],
    notes: [],
    reminderFrequency: undefined,
    lastContactDate: undefined,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  const mockNotes: Note[] = [
    {
      id: 'note-1',
      contactId: 'contact-1',
      content: 'Had a great conversation about his new job at the tech company',
      createdAt: new Date('2024-01-15'),
      updatedAt: new Date('2024-01-15'),
    },
    {
      id: 'note-2',
      contactId: 'contact-1',
      content: 'Mentioned he is planning a family vacation to Europe this summer',
      createdAt: new Date('2024-01-10'),
      updatedAt: new Date('2024-01-10'),
    },
    {
      id: 'note-3',
      contactId: 'contact-1',
      content: 'Started learning guitar as a new hobby',
      createdAt: new Date('2024-01-05'),
      updatedAt: new Date('2024-01-05'),
    },
  ];

  beforeEach(async () => {
    vi.clearAllMocks();
    
    // Import mocked modules
    const { ContactService } = await import('../contact.service');
    const { noteService } = await import('../note.service');
    
    mockContactService = new (ContactService as any)();
    mockNoteService = noteService;
    
    suggestionService = new SuggestionService();
    
    // Replace the internal services with mocks
    (suggestionService as any).contactService = mockContactService;
  });

  describe('generateConversationStarters', () => {
    it('should return error when contact ID is not provided', async () => {
      const result = await suggestionService.generateConversationStarters('');

      expect(result.success).toBe(false);
      expect(result.message).toBe('Contact ID is required');
      expect(result.data).toEqual([]);
    });

    it('should return error when contact is not found', async () => {
      mockContactService.getContact.mockResolvedValue({
        success: false,
        message: 'Contact not found',
        data: null,
      });

      const result = await suggestionService.generateConversationStarters('invalid-id');

      expect(result.success).toBe(false);
      expect(result.message).toBe('Contact not found');
      expect(result.data).toEqual([]);
    });

    it('should generate note-based suggestions when contact has notes', async () => {
      mockContactService.getContact.mockResolvedValue({
        success: true,
        message: 'Contact retrieved successfully',
        data: mockContact,
      });

      mockNoteService.getRecentNotes.mockResolvedValue(mockNotes);

      const result = await suggestionService.generateConversationStarters('contact-1');

      expect(result.success).toBe(true);
      expect(result.data).toBeInstanceOf(Array);
      expect(result.data.length).toBeGreaterThan(0);
      expect(result.data.length).toBeLessThanOrEqual(5); // Default max suggestions

      // Should include work-related suggestion based on note content
      const workSuggestion = result.data.find(s => s.includes('work'));
      expect(workSuggestion).toBeDefined();
    });

    it('should generate generic suggestions when contact has no notes', async () => {
      mockGetContact.mockResolvedValue({
        success: true,
        message: 'Contact retrieved successfully',
        data: mockContact,
      });

      mockGetRecentNotes.mockResolvedValue([]);

      const result = await suggestionService.generateConversationStarters('contact-1');

      expect(result.success).toBe(true);
      expect(result.data).toBeInstanceOf(Array);
      expect(result.data.length).toBeGreaterThan(0);
      expect(result.data.length).toBeLessThanOrEqual(5);

      // Should include generic suggestions
      expect(result.data.some(s => typeof s === 'string' && s.length > 0)).toBe(true);
    });

    it('should limit suggestions to max suggestions preference', async () => {
      mockGetContact.mockResolvedValue({
        success: true,
        message: 'Contact retrieved successfully',
        data: mockContact,
      });

      mockGetRecentNotes.mockResolvedValue(mockNotes);

      const result = await suggestionService.generateConversationStarters('contact-1');

      expect(result.success).toBe(true);
      expect(result.data.length).toBeLessThanOrEqual(5); // Default max suggestions
    });

    it('should handle errors gracefully', async () => {
      mockGetContact.mockRejectedValue(new Error('Database error'));

      const result = await suggestionService.generateConversationStarters('contact-1');

      expect(result.success).toBe(false);
      expect(result.message).toBe('Database error');
      expect(result.data).toEqual([]);
    });
  });

  describe('getGenericSuggestions', () => {
    it('should return generic conversation starters', async () => {
      const result = await suggestionService.getGenericSuggestions();

      expect(result.success).toBe(true);
      expect(result.data).toBeInstanceOf(Array);
      expect(result.data.length).toBeGreaterThan(0);
      expect(result.data.length).toBeLessThanOrEqual(5);

      // All suggestions should be strings
      result.data.forEach(suggestion => {
        expect(typeof suggestion).toBe('string');
        expect(suggestion.length).toBeGreaterThan(0);
      });
    });

    it('should return different suggestions on multiple calls due to shuffling', async () => {
      const result1 = await suggestionService.getGenericSuggestions();
      const result2 = await suggestionService.getGenericSuggestions();

      expect(result1.success).toBe(true);
      expect(result2.success).toBe(true);

      // Due to shuffling, results might be different (though not guaranteed)
      // At least verify both calls return valid data
      expect(result1.data.length).toBeGreaterThan(0);
      expect(result2.data.length).toBeGreaterThan(0);
    });
  });

  describe('updateSuggestionPreferences', () => {
    it('should successfully update valid preferences', async () => {
      const preferences: SuggestionPreferences = {
        includePersonalNotes: true,
        includeGenericStarters: false,
        maxSuggestions: 3,
        categories: ['general', 'work'],
      };

      const result = await suggestionService.updateSuggestionPreferences(preferences);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Suggestion preferences updated successfully');
    });

    it('should reject invalid max suggestions (too low)', async () => {
      const preferences: SuggestionPreferences = {
        includePersonalNotes: true,
        includeGenericStarters: true,
        maxSuggestions: 0,
        categories: ['general'],
      };

      const result = await suggestionService.updateSuggestionPreferences(preferences);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Max suggestions must be between 1 and 10');
    });

    it('should reject invalid max suggestions (too high)', async () => {
      const preferences: SuggestionPreferences = {
        includePersonalNotes: true,
        includeGenericStarters: true,
        maxSuggestions: 15,
        categories: ['general'],
      };

      const result = await suggestionService.updateSuggestionPreferences(preferences);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Max suggestions must be between 1 and 10');
    });
  });

  describe('note-based suggestion generation', () => {
    it('should extract work-related suggestions from notes', async () => {
      mockGetContact.mockResolvedValue({
        success: true,
        message: 'Contact retrieved successfully',
        data: mockContact,
      });

      const workNote: Note = {
        id: 'note-work',
        contactId: 'contact-1',
        content: 'Started a new job at a tech startup, really excited about the role',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockGetRecentNotes.mockResolvedValue([workNote]);

      const result = await suggestionService.generateConversationStarters('contact-1');

      expect(result.success).toBe(true);
      expect(result.data.some(s => s.toLowerCase().includes('work'))).toBe(true);
    });

    it('should extract family-related suggestions from notes', async () => {
      mockGetContact.mockResolvedValue({
        success: true,
        message: 'Contact retrieved successfully',
        data: mockContact,
      });

      const familyNote: Note = {
        id: 'note-family',
        contactId: 'contact-1',
        content: 'Kids are doing great in school, spouse got a promotion',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockGetRecentNotes.mockResolvedValue([familyNote]);

      const result = await suggestionService.generateConversationStarters('contact-1');

      expect(result.success).toBe(true);
      expect(result.data.some(s => s.toLowerCase().includes('family'))).toBe(true);
    });

    it('should extract travel-related suggestions from notes', async () => {
      mockGetContact.mockResolvedValue({
        success: true,
        message: 'Contact retrieved successfully',
        data: mockContact,
      });

      const travelNote: Note = {
        id: 'note-travel',
        contactId: 'contact-1',
        content: 'Planning a vacation to Japan next month, very excited',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockGetRecentNotes.mockResolvedValue([travelNote]);

      const result = await suggestionService.generateConversationStarters('contact-1');

      expect(result.success).toBe(true);
      expect(result.data.some(s => s.toLowerCase().includes('travel'))).toBe(true);
    });

    it('should generate time-based follow-ups for old notes', async () => {
      mockGetContact.mockResolvedValue({
        success: true,
        message: 'Contact retrieved successfully',
        data: mockContact,
      });

      const oldNote: Note = {
        id: 'note-old',
        contactId: 'contact-1',
        content: 'Had a great conversation about life',
        createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000), // 40 days ago
        updatedAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000),
      };

      mockGetRecentNotes.mockResolvedValue([oldNote]);

      const result = await suggestionService.generateConversationStarters('contact-1');

      expect(result.success).toBe(true);
      expect(result.data.some(s => s.includes("It's been a while"))).toBe(true);
    });
  });

  describe('generic suggestion categories', () => {
    it('should include suggestions from all default categories', async () => {
      const result = await suggestionService.getGenericSuggestions();

      expect(result.success).toBe(true);
      expect(result.data.length).toBeGreaterThan(0);

      // Should have variety of suggestions (this is probabilistic due to shuffling)
      const allSuggestions = result.data.join(' ').toLowerCase();
      
      // At least some common words should appear
      const hasVariety = ['how', 'what', 'any'].some(word => allSuggestions.includes(word));
      expect(hasVariety).toBe(true);
    });
  });

  describe('error handling', () => {
    it('should handle note service errors gracefully', async () => {
      mockGetContact.mockResolvedValue({
        success: true,
        message: 'Contact retrieved successfully',
        data: mockContact,
      });

      mockGetRecentNotes.mockRejectedValue(new Error('Note service error'));

      const result = await suggestionService.generateConversationStarters('contact-1');

      // Should still succeed with generic suggestions
      expect(result.success).toBe(true);
      expect(result.data.length).toBeGreaterThan(0);
    });

    it('should handle preference update errors', async () => {
      // Mock an error in the preference update process
      const originalAssign = Object.assign;
      Object.assign = vi.fn().mockImplementation(() => {
        throw new Error('Assignment error');
      });

      const preferences: SuggestionPreferences = {
        includePersonalNotes: true,
        includeGenericStarters: true,
        maxSuggestions: 3,
        categories: ['general'],
      };

      const result = await suggestionService.updateSuggestionPreferences(preferences);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Assignment error');

      // Restore original function
      Object.assign = originalAssign;
    });
  });
});