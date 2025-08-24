import { useState, useEffect, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Search,
  X,
  Calendar,
  MessageSquare,
  Filter,
  SortAsc,
  SortDesc
} from 'lucide-react';
import type { Note } from '@/types/models';

interface NotesSearchProps {
  notes: Note[];
  onSearchResults?: (results: Note[]) => void;
  placeholder?: string;
  className?: string;
}

type SortOption = 'newest' | 'oldest' | 'relevance';

export function NotesSearch({
  notes,
  onSearchResults,
  placeholder = "Search notes...",
  className
}: NotesSearchProps) {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [showFilters, setShowFilters] = useState(false);

  const searchResults = useMemo(() => {
    let filtered = notes;

    // Filter by search query
    if (query.trim()) {
      const searchTerm = query.toLowerCase().trim();
      filtered = notes.filter(note =>
        note.content.toLowerCase().includes(searchTerm)
      );
    }

    // Sort results
    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'relevance':
          if (!query.trim()) {
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          }
          // Simple relevance scoring based on query position and frequency
          const getRelevanceScore = (note: Note) => {
            const content = note.content.toLowerCase();
            const searchTerm = query.toLowerCase().trim();
            const firstIndex = content.indexOf(searchTerm);
            const frequency = (content.match(new RegExp(searchTerm, 'g')) || []).length;
            
            // Higher score for earlier appearance and higher frequency
            const positionScore = firstIndex === -1 ? 0 : 1000 - firstIndex;
            const frequencyScore = frequency * 100;
            
            return positionScore + frequencyScore;
          };
          
          return getRelevanceScore(b) - getRelevanceScore(a);
        default:
          return 0;
      }
    });

    return sorted;
  }, [notes, query, sortBy]);

  useEffect(() => {
    if (onSearchResults) {
      onSearchResults(searchResults);
    }
  }, [searchResults, onSearchResults]);

  const clearSearch = () => {
    setQuery('');
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(new Date(date));
  };

  const highlightText = (text: string, highlight: string) => {
    if (!highlight.trim()) return text;
    
    const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
    return parts.map((part, index) => 
      part.toLowerCase() === highlight.toLowerCase() ? 
        <mark key={index} className="bg-yellow-200 dark:bg-yellow-800 px-0.5 rounded">
          {part}
        </mark> : part
    );
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-10 pr-10"
        />
        {query && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearSearch}
            className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Filters and Sort */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className="h-8"
          >
            <Filter className="h-4 w-4 mr-2" />
            Filters
          </Button>
          
          {query && (
            <Badge variant="secondary" className="text-xs">
              {searchResults.length} result{searchResults.length !== 1 ? 's' : ''}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Sort by:</span>
          <Button
            variant={sortBy === 'newest' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setSortBy('newest')}
            className="h-8"
          >
            <SortDesc className="h-4 w-4 mr-1" />
            Newest
          </Button>
          <Button
            variant={sortBy === 'oldest' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setSortBy('oldest')}
            className="h-8"
          >
            <SortAsc className="h-4 w-4 mr-1" />
            Oldest
          </Button>
          {query && (
            <Button
              variant={sortBy === 'relevance' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setSortBy('relevance')}
              className="h-8"
            >
              Relevance
            </Button>
          )}
        </div>
      </div>

      {/* Search Results */}
      {query && (
        <Card className="p-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-medium">Search Results</h3>
              <Badge variant="outline">
                {searchResults.length} of {notes.length} notes
              </Badge>
            </div>

            {searchResults.length > 0 ? (
              <div className="space-y-3">
                {searchResults.slice(0, 5).map((note, index) => (
                  <div key={note.id}>
                    <div className="space-y-2">
                      <p className="text-sm leading-relaxed">
                        {highlightText(
                          note.content.length > 150 
                            ? note.content.substring(0, 150) + '...'
                            : note.content,
                          query
                        )}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        <span>{formatDate(note.createdAt)}</span>
                      </div>
                    </div>
                    {index < Math.min(searchResults.length, 5) - 1 && (
                      <Separator className="mt-3" />
                    )}
                  </div>
                ))}
                
                {searchResults.length > 5 && (
                  <div className="text-center pt-2">
                    <p className="text-sm text-muted-foreground">
                      And {searchResults.length - 5} more results...
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-4">
                <MessageSquare className="h-8 w-8 mx-auto mb-2 text-muted-foreground opacity-50" />
                <p className="text-sm text-muted-foreground">
                  No notes found matching "{query}"
                </p>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}