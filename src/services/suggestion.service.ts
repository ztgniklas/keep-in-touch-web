import { v4 as uuidv4 } from 'uuid';
import type { Contact, Note } from '../types/models';
import type { ApiResponse } from '../types/api';
import type { SuggestionService as ISuggestionService, SuggestionPreferences } from '../types/services';
import { ContactService } from './contact.service';
import { noteService } from './note.service';

export interface ConversationStarter {
  id: string;
  text: string;
  category: string;
  isGeneric: boolean;
}

export class SuggestionService implements ISuggestionService {
  private contactService: ContactService;
  private genericStarters: ConversationStarter[];
  private defaultPreferences: SuggestionPreferences;

  constructor() {
    this.contactService = new ContactService();
    this.defaultPreferences = {
      includePersonalNotes: true,
      includeGenericStarters: true,
      maxSuggestions: 5,
      categories: ['general', 'work', 'family', 'hobbies', 'current_events'],
    };
    this.genericStarters = this.initializeGenericStarters();
  }

  async generateConversationStarters(contactId: string): Promise<ApiResponse<string[]>> {
    try {
      if (!contactId) {
        return {
          success: false,
          message: 'Contact ID is required',
          data: [],
        };
      }

      // Get contact information
      const contactResponse = await this.contactService.getContact(contactId);
      if (!contactResponse.success || !contactResponse.data) {
        return {
          success: false,
          message: 'Contact not found',
          data: [],
        };
      }

      const contact = contactResponse.data;
      const suggestions: string[] = [];

      // Get user preferences (for now using defaults)
      const preferences = this.defaultPreferences;

      // Generate note-based suggestions if enabled
      if (preferences.includePersonalNotes) {
        const noteBasedSuggestions = await this.generateNoteBasedSuggestions(contactId);
        suggestions.push(...noteBasedSuggestions);
      }

      // Add generic suggestions if enabled and we need more
      if (preferences.includeGenericStarters && suggestions.length < preferences.maxSuggestions) {
        const genericSuggestions = this.getGenericSuggestionsForContact(contact, preferences);
        suggestions.push(...genericSuggestions);
      }

      // Limit to max suggestions and shuffle for variety
      const finalSuggestions = this.shuffleArray(suggestions)
        .slice(0, preferences.maxSuggestions);

      return {
        success: true,
        message: 'Conversation starters generated successfully',
        data: finalSuggestions,
      };
    } catch (error) {
      console.error('Error generating conversation starters:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to generate conversation starters',
        data: [],
      };
    }
  }

  async getGenericSuggestions(): Promise<ApiResponse<string[]>> {
    try {
      const suggestions = this.genericStarters
        .filter(starter => this.defaultPreferences.categories.includes(starter.category))
        .map(starter => starter.text);

      const shuffledSuggestions = this.shuffleArray(suggestions)
        .slice(0, this.defaultPreferences.maxSuggestions);

      return {
        success: true,
        message: 'Generic suggestions retrieved successfully',
        data: shuffledSuggestions,
      };
    } catch (error) {
      console.error('Error getting generic suggestions:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to get generic suggestions',
        data: [],
      };
    }
  }

  async updateSuggestionPreferences(preferences: SuggestionPreferences): Promise<ApiResponse<void>> {
    try {
      // Validate preferences
      if (preferences.maxSuggestions < 1 || preferences.maxSuggestions > 10) {
        return {
          success: false,
          message: 'Max suggestions must be between 1 and 10',
          data: undefined,
        };
      }

      // In a real implementation, this would save to storage
      // For now, we'll just validate the input
      Object.assign(this.defaultPreferences, preferences);

      return {
        success: true,
        message: 'Suggestion preferences updated successfully',
        data: undefined,
      };
    } catch (error) {
      console.error('Error updating suggestion preferences:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to update preferences',
        data: undefined,
      };
    }
  }

  private async generateNoteBasedSuggestions(contactId: string): Promise<string[]> {
    try {
      // Get recent notes for the contact
      const recentNotes = await noteService.getRecentNotes(contactId, 90); // Last 90 days
      
      if (recentNotes.length === 0) {
        return [];
      }

      const suggestions: string[] = [];

      // Analyze notes for conversation starters
      for (const note of recentNotes.slice(0, 5)) { // Limit to 5 most recent notes
        const noteSuggestions = this.extractSuggestionsFromNote(note);
        suggestions.push(...noteSuggestions);
      }

      // Remove duplicates and return
      return [...new Set(suggestions)];
    } catch (error) {
      console.error('Error generating note-based suggestions:', error);
      return [];
    }
  }

  private extractSuggestionsFromNote(note: Note): string[] {
    const suggestions: string[] = [];
    const content = note.content.toLowerCase();

    // Look for keywords and generate follow-up questions
    const keywordPatterns = [
      { keywords: ['work', 'job', 'career', 'office'], suggestion: "How's work going lately?" },
      { keywords: ['family', 'kids', 'children', 'spouse'], suggestion: "How's the family doing?" },
      { keywords: ['travel', 'trip', 'vacation', 'holiday'], suggestion: "Any fun travel plans coming up?" },
      { keywords: ['hobby', 'project', 'learning', 'course'], suggestion: "How's that project you mentioned going?" },
      { keywords: ['health', 'exercise', 'gym', 'running'], suggestion: "How are you keeping active these days?" },
      { keywords: ['book', 'reading', 'movie', 'show'], suggestion: "Read or watched anything good lately?" },
      { keywords: ['restaurant', 'cooking', 'recipe', 'food'], suggestion: "Discovered any great restaurants or recipes recently?" },
      { keywords: ['house', 'home', 'apartment', 'moving'], suggestion: "How are things with the house?" },
      { keywords: ['pet', 'dog', 'cat', 'animal'], suggestion: "How's your pet doing?" },
      { keywords: ['birthday', 'anniversary', 'celebration'], suggestion: "Any special occasions coming up?" },
    ];

    for (const pattern of keywordPatterns) {
      if (pattern.keywords.some(keyword => content.includes(keyword))) {
        suggestions.push(pattern.suggestion);
      }
    }

    // Generate time-based follow-ups
    const daysSinceNote = Math.floor((Date.now() - note.createdAt.getTime()) / (1000 * 60 * 60 * 24));
    if (daysSinceNote > 30) {
      suggestions.push("It's been a while! What's new with you?");
    }

    return suggestions;
  }

  private getGenericSuggestionsForContact(contact: Contact, preferences: SuggestionPreferences): string[] {
    const suggestions: string[] = [];
    
    // Filter generic starters by preferred categories
    const filteredStarters = this.genericStarters.filter(starter => 
      preferences.categories.includes(starter.category)
    );

    // Add some variety based on contact information
    if (contact.email && contact.email.includes('@')) {
      const domain = contact.email.split('@')[1];
      if (domain.includes('company') || domain.includes('corp') || domain.includes('.com')) {
        // Prioritize work-related suggestions
        const workSuggestions = filteredStarters.filter(s => s.category === 'work');
        suggestions.push(...workSuggestions.map(s => s.text));
      }
    }

    // Add general suggestions
    const generalSuggestions = filteredStarters
      .filter(s => s.category === 'general')
      .map(s => s.text);
    suggestions.push(...generalSuggestions);

    return suggestions;
  }

  private initializeGenericStarters(): ConversationStarter[] {
    return [
      // General conversation starters
      { id: uuidv4(), text: "How have you been lately?", category: 'general', isGeneric: true },
      { id: uuidv4(), text: "What's new in your world?", category: 'general', isGeneric: true },
      { id: uuidv4(), text: "Hope you're doing well! What's keeping you busy?", category: 'general', isGeneric: true },
      { id: uuidv4(), text: "It's been too long! How are things?", category: 'general', isGeneric: true },
      { id: uuidv4(), text: "What's the highlight of your week so far?", category: 'general', isGeneric: true },
      { id: uuidv4(), text: "How are you spending your free time these days?", category: 'general', isGeneric: true },

      // Work-related starters
      { id: uuidv4(), text: "How's work treating you?", category: 'work', isGeneric: true },
      { id: uuidv4(), text: "Any exciting projects at work lately?", category: 'work', isGeneric: true },
      { id: uuidv4(), text: "How's the work-life balance going?", category: 'work', isGeneric: true },
      { id: uuidv4(), text: "Any interesting challenges at work recently?", category: 'work', isGeneric: true },

      // Family-related starters
      { id: uuidv4(), text: "How's everyone in the family?", category: 'family', isGeneric: true },
      { id: uuidv4(), text: "What's new with the family?", category: 'family', isGeneric: true },
      { id: uuidv4(), text: "Hope the family is doing well!", category: 'family', isGeneric: true },

      // Hobbies and interests
      { id: uuidv4(), text: "What are you passionate about these days?", category: 'hobbies', isGeneric: true },
      { id: uuidv4(), text: "Any new hobbies or interests lately?", category: 'hobbies', isGeneric: true },
      { id: uuidv4(), text: "What's been bringing you joy recently?", category: 'hobbies', isGeneric: true },
      { id: uuidv4(), text: "Read any good books or watched great shows lately?", category: 'hobbies', isGeneric: true },

      // Current events and seasonal
      { id: uuidv4(), text: "How are you enjoying this season?", category: 'current_events', isGeneric: true },
      { id: uuidv4(), text: "Any fun plans for the weekend?", category: 'current_events', isGeneric: true },
      { id: uuidv4(), text: "What are you looking forward to this month?", category: 'current_events', isGeneric: true },
      { id: uuidv4(), text: "Any travel plans coming up?", category: 'current_events', isGeneric: true },
    ];
  }

  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
}

// Create singleton instance
export const suggestionService = new SuggestionService();