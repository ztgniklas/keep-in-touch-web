import { useState, useEffect, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { LoadingOverlay, LoadingState } from '@/components/ui/loading';
import { ErrorDisplay, EmptyState } from '@/components/error';
import { 
  Search, 
  Filter, 
  Users, 
  ChevronLeft, 
  ChevronRight,
  X,
  SortAsc,
  SortDesc
} from 'lucide-react';
import { ContactCard } from './ContactCard';
import { GroupFilter } from '@/components/groups/GroupFilter';
import { createMockContact } from '@/types/adapters';
import { useAsyncOperation } from '@/hooks/useErrorHandling';
import type { Contact, ContactGroup } from '@/types/models';
import type { SearchQuery } from '@/types/api';

interface ContactListProps {
  onContactEdit?: (contact: Contact) => void;
  onContactView?: (contact: Contact) => void;
  className?: string;
}

interface FilterState {
  searchQuery: string;
  selectedGroups: string[];
  sortBy: 'name' | 'lastContactDate' | 'createdAt';
  sortOrder: 'asc' | 'desc';
}

const ITEMS_PER_PAGE = 12;

export function ContactList({ onContactEdit, onContactView, className }: ContactListProps) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalContacts, setTotalContacts] = useState(0);
  const [availableGroups, setAvailableGroups] = useState<ContactGroup[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  
  const [filters, setFilters] = useState<FilterState>({
    searchQuery: '',
    selectedGroups: [],
    sortBy: 'name',
    sortOrder: 'asc'
  });

  // Error handling hook
  const {
    isLoading,
    error,
    execute: executeWithErrorHandling,
    showSuccessToast,
  } = useAsyncOperation({
    showToast: true,
    toastTitle: 'Contacts',
  });

  // Mock data for demonstration - TODO: Replace with actual service calls
  const mockContacts: Contact[] = [
    createMockContact({
      id: '1',
      name: 'Alice Johnson',
      email: 'alice@example.com',
      phone: '+1234567890',
      groups: [{
        id: 'group1',
        name: 'Work',
        color: '#3b82f6',
        contactCount: 5,
        createdAt: new Date(),
        updatedAt: new Date()
      }],
      notes: [{
        id: 'note1',
        contactId: '1',
        content: 'Met at the conference',
        createdAt: new Date(),
        updatedAt: new Date()
      }],
      lastContactDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 days ago
    }),
    createMockContact({
      id: '2',
      name: 'Bob Smith',
      email: 'bob@example.com',
      groups: [{
        id: 'group2',
        name: 'Friends',
        color: '#10b981',
        contactCount: 3,
        createdAt: new Date(),
        updatedAt: new Date()
      }],
      lastContactDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) // 2 days ago
    }),
    createMockContact({
      id: '3',
      name: 'Carol Davis',
      email: 'carol@example.com',
      phone: '+0987654321',
      groups: [{
        id: 'group1',
        name: 'Work',
        color: '#3b82f6',
        contactCount: 5,
        createdAt: new Date(),
        updatedAt: new Date()
      }],
      notes: [{
        id: 'note2',
        contactId: '3',
        content: 'Discussed project collaboration',
        createdAt: new Date(),
        updatedAt: new Date()
      }]
    })
  ];

  const mockGroups: ContactGroup[] = [
    {
      id: 'group1',
      name: 'Work',
      color: '#3b82f6',
      contactCount: 2,
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: 'group2',
      name: 'Friends',
      color: '#10b981',
      contactCount: 1,
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ];

  // Debounced search query
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(filters.searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [filters.searchQuery]);

  // Load contacts when filters change
  useEffect(() => {
    loadContacts();
  }, [debouncedSearchQuery, filters.selectedGroups, filters.sortBy, filters.sortOrder, currentPage]);

  // Load available groups on mount
  useEffect(() => {
    setAvailableGroups(mockGroups);
  }, []);

  const loadContacts = async () => {
    await executeWithErrorHandling(
      async () => {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 500));

        // Filter contacts based on search and filters
        let filteredContacts = [...mockContacts];

        // Apply search filter
        if (debouncedSearchQuery) {
          filteredContacts = filteredContacts.filter(contact =>
            contact.name.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
            contact.email?.toLowerCase().includes(debouncedSearchQuery.toLowerCase())
          );
        }

        // Apply group filter
        if (filters.selectedGroups.length > 0) {
          filteredContacts = filteredContacts.filter(contact =>
            contact.groups.some(group => filters.selectedGroups.includes(group.id))
          );
        }

        // Apply sorting
        filteredContacts.sort((a, b) => {
          let aValue: any, bValue: any;
          
          switch (filters.sortBy) {
            case 'name':
              aValue = a.name;
              bValue = b.name;
              break;
            case 'lastContactDate':
              aValue = a.lastContactDate || new Date(0);
              bValue = b.lastContactDate || new Date(0);
              break;
            case 'createdAt':
              aValue = a.createdAt;
              bValue = b.createdAt;
              break;
            default:
              aValue = a.name;
              bValue = b.name;
          }

          if (filters.sortOrder === 'desc') {
            return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
          } else {
            return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
          }
        });

        // Apply pagination
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        const endIndex = startIndex + ITEMS_PER_PAGE;
        const paginatedContacts = filteredContacts.slice(startIndex, endIndex);

        setContacts(paginatedContacts);
        setTotalContacts(filteredContacts.length);
      },
      { operation: 'loadContacts' },
      { toastTitle: 'Loading Contacts' }
    );
  };

  const handleSearchChange = (value: string) => {
    setFilters(prev => ({ ...prev, searchQuery: value }));
    setCurrentPage(1); // Reset to first page when searching
  };

  const handleGroupToggle = (groupId: string) => {
    setFilters(prev => ({
      ...prev,
      selectedGroups: prev.selectedGroups.includes(groupId)
        ? prev.selectedGroups.filter(id => id !== groupId)
        : [...prev.selectedGroups, groupId]
    }));
    setCurrentPage(1);
  };

  const handleSortChange = (sortBy: FilterState['sortBy']) => {
    setFilters(prev => ({
      ...prev,
      sortBy,
      sortOrder: prev.sortBy === sortBy && prev.sortOrder === 'asc' ? 'desc' : 'asc'
    }));
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setFilters({
      searchQuery: '',
      selectedGroups: [],
      sortBy: 'name',
      sortOrder: 'asc'
    });
    setCurrentPage(1);
  };

  const totalPages = Math.ceil(totalContacts / ITEMS_PER_PAGE);
  const hasFilters = filters.searchQuery || filters.selectedGroups.length > 0;

  if (isLoading && contacts.length === 0) {
    return <LoadingState message="Loading contacts..." className={className} />;
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Search and Filters */}
      <Card className="p-4">
        <div className="space-y-4">
          {/* Search Bar */}
          <div className="flex items-center gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search contacts by name..."
                value={filters.searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-10"
              />
            </div>
            <GroupFilter
              selectedGroupIds={filters.selectedGroups}
              onSelectionChange={(groupIds) => {
                setFilters(prev => ({ ...prev, selectedGroups: groupIds }));
                setCurrentPage(1);
              }}
            />
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className={showFilters ? 'bg-muted' : ''}
            >
              <Filter className="h-4 w-4 mr-2" />
              More
            </Button>
          </div>

          {/* Expanded Filters */}
          {showFilters && (
            <div className="space-y-4 pt-4 border-t">
              {/* Group Filters */}
              {availableGroups.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium mb-2">Filter by Groups</h4>
                  <div className="flex flex-wrap gap-2">
                    {availableGroups.map((group) => (
                      <Badge
                        key={group.id}
                        variant={filters.selectedGroups.includes(group.id) ? "default" : "outline"}
                        className="cursor-pointer"
                        style={filters.selectedGroups.includes(group.id) ? 
                          { backgroundColor: group.color, borderColor: group.color } : 
                          { borderColor: group.color, color: group.color }
                        }
                        onClick={() => handleGroupToggle(group.id)}
                      >
                        {group.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Sort Options */}
              <div>
                <h4 className="text-sm font-medium mb-2">Sort by</h4>
                <div className="flex gap-2">
                  {[
                    { key: 'name' as const, label: 'Name' },
                    { key: 'lastContactDate' as const, label: 'Last Contact' },
                    { key: 'createdAt' as const, label: 'Date Added' }
                  ].map(({ key, label }) => (
                    <Button
                      key={key}
                      variant={filters.sortBy === key ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleSortChange(key)}
                      className="flex items-center gap-1"
                    >
                      {label}
                      {filters.sortBy === key && (
                        filters.sortOrder === 'asc' ? 
                          <SortAsc className="h-3 w-3" /> : 
                          <SortDesc className="h-3 w-3" />
                      )}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Clear Filters */}
              {hasFilters && (
                <div className="flex justify-end">
                  <Button variant="ghost" size="sm" onClick={clearFilters}>
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </Card>

      {/* Results Summary */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {totalContacts === 0 ? 'No contacts found' : 
           `Showing ${((currentPage - 1) * ITEMS_PER_PAGE) + 1}-${Math.min(currentPage * ITEMS_PER_PAGE, totalContacts)} of ${totalContacts} contacts`}
        </p>
        
        {/* Pagination Info */}
        {totalPages > 1 && (
          <p className="text-sm text-muted-foreground">
            Page {currentPage} of {totalPages}
          </p>
        )}
      </div>

      {/* Error State */}
      {error && (
        <ErrorDisplay
          error={error}
          title="Failed to Load Contacts"
          variant="card"
          showRetry
          onRetry={loadContacts}
        />
      )}

      {/* Empty State */}
      {!isLoading && !error && contacts.length === 0 && (
        <EmptyState
          title={hasFilters ? 'No contacts match your search' : 'No contacts yet'}
          description={hasFilters ? 
            'Try adjusting your search terms or filters to find what you\'re looking for.' :
            'Start building your network by adding your first contact. You only need a name to get started!'
          }
          icon={<Users className="h-6 w-6 text-muted-foreground" />}
          action={hasFilters ? {
            label: 'Clear Filters',
            onClick: clearFilters
          } : undefined}
        />
      )}

      {/* Contacts Grid */}
      {contacts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {contacts.map((contact) => (
            <ContactCard
              key={contact.id}
              contact={contact}
              onEdit={onContactEdit}
              onView={onContactView}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>
          
          <div className="flex items-center gap-1">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum;
              if (totalPages <= 5) {
                pageNum = i + 1;
              } else if (currentPage <= 3) {
                pageNum = i + 1;
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + i;
              } else {
                pageNum = currentPage - 2 + i;
              }
              
              return (
                <Button
                  key={pageNum}
                  variant={currentPage === pageNum ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentPage(pageNum)}
                  className="w-8 h-8 p-0"
                >
                  {pageNum}
                </Button>
              );
            })}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Loading Overlay for existing contacts */}
      <LoadingOverlay isLoading={isLoading && contacts.length > 0}>
        <div />
      </LoadingOverlay>
    </div>
  );
}