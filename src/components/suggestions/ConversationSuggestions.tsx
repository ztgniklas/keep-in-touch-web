import React, { useState, useEffect } from 'react';
import { MessageCircle, RefreshCw, Lightbulb, Copy, Check } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Skeleton } from '../ui/skeleton';
import { suggestionService } from '../../services/suggestion.service';

interface ConversationSuggestionsProps {
  contactId: string;
  contactName: string;
  className?: string;
  showHeader?: boolean;
  maxSuggestions?: number;
}

export const ConversationSuggestions: React.FC<ConversationSuggestionsProps> = ({
  contactId,
  contactName,
  className = '',
  showHeader = true,
  maxSuggestions = 5,
}) => {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const loadSuggestions = async () => {
    if (!contactId) return;

    setLoading(true);
    setError(null);

    try {
      const response = await suggestionService.generateConversationStarters(contactId);
      
      if (response.success) {
        setSuggestions(response.data.slice(0, maxSuggestions));
      } else {
        setError(response.message || 'Failed to load suggestions');
        // Fallback to generic suggestions
        const genericResponse = await suggestionService.getGenericSuggestions();
        if (genericResponse.success) {
          setSuggestions(genericResponse.data.slice(0, maxSuggestions));
        }
      }
    } catch (err) {
      console.error('Error loading conversation suggestions:', err);
      setError('Failed to load suggestions');
      
      // Try to load generic suggestions as fallback
      try {
        const genericResponse = await suggestionService.getGenericSuggestions();
        if (genericResponse.success) {
          setSuggestions(genericResponse.data.slice(0, maxSuggestions));
        }
      } catch (fallbackErr) {
        console.error('Error loading generic suggestions:', fallbackErr);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopySuggestion = async (suggestion: string, index: number) => {
    try {
      await navigator.clipboard.writeText(suggestion);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch (err) {
      console.error('Failed to copy suggestion:', err);
    }
  };

  const handleRefresh = () => {
    loadSuggestions();
  };

  useEffect(() => {
    loadSuggestions();
  }, [contactId]);

  if (loading && suggestions.length === 0) {
    return (
      <Card className={className}>
        {showHeader && (
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2 text-lg">
              <MessageCircle className="w-5 h-5 text-blue-600" />
              <span>Conversation Starters</span>
            </CardTitle>
          </CardHeader>
        )}
        <CardContent className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-12 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  if (error && suggestions.length === 0) {
    return (
      <Card className={className}>
        {showHeader && (
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2 text-lg">
              <MessageCircle className="w-5 h-5 text-blue-600" />
              <span>Conversation Starters</span>
            </CardTitle>
          </CardHeader>
        )}
        <CardContent>
          <div className="text-center py-4">
            <div className="text-gray-500 mb-2">Unable to load suggestions</div>
            <Button onClick={handleRefresh} variant="outline" size="sm">
              <RefreshCw className="w-4 h-4 mr-2" />
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (suggestions.length === 0) {
    return null;
  }

  return (
    <Card className={className}>
      {showHeader && (
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-2 text-lg">
              <MessageCircle className="w-5 h-5 text-blue-600" />
              <span>Conversation Starters</span>
            </CardTitle>
            <Button
              onClick={handleRefresh}
              variant="ghost"
              size="sm"
              disabled={loading}
              className="flex items-center space-x-1"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </Button>
          </div>
          <p className="text-sm text-gray-600 mt-1">
            Ideas for reaching out to {contactName}
          </p>
        </CardHeader>
      )}
      
      <CardContent className="space-y-2">
        {suggestions.map((suggestion, index) => (
          <div
            key={index}
            className="group flex items-start space-x-3 p-3 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-all duration-200"
          >
            <div className="flex-shrink-0 mt-0.5">
              <Lightbulb className="w-4 h-4 text-yellow-500" />
            </div>
            
            <div className="flex-1 min-w-0">
              <p className="text-sm text-gray-800 leading-relaxed">
                {suggestion}
              </p>
            </div>
            
            <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              <Button
                onClick={() => handleCopySuggestion(suggestion, index)}
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                title="Copy suggestion"
              >
                {copiedIndex === index ? (
                  <Check className="w-4 h-4 text-green-600" />
                ) : (
                  <Copy className="w-4 h-4 text-gray-500" />
                )}
              </Button>
            </div>
          </div>
        ))}
        
        {suggestions.length > 0 && (
          <div className="pt-2 border-t">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <div className="flex items-center space-x-1">
                <Badge variant="outline" className="text-xs">
                  {suggestions.length} suggestion{suggestions.length !== 1 ? 's' : ''}
                </Badge>
              </div>
              <div>
                Click to copy any suggestion
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};