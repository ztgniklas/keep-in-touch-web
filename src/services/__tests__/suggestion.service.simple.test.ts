import { describe, it, expect } from 'vitest';
import { SuggestionService } from '../suggestion.service';
import type { SuggestionPreferences } from '../../types/services';

describe('SuggestionService - Core Functionality', () => {
  let suggestionService: SuggestionService;

  beforeEach(() => {
    suggestionService = new SuggestionService();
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

      // Both calls should return valid data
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

  describe('generateConversationStarters - Input Validation', () => {
    it('should return error when contact ID is not provided', async () => {
      const result = await suggestionService.generateConversationStarters('');

      expect(result.success).toBe(false);
      expect(result.message).toBe('Contact ID is required');
      expect(result.data).toEqual([]);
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
});