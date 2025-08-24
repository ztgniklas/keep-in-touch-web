import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  User, 
  Mail, 
  Phone, 
  Calendar, 
  MessageSquare,
  Edit,
  MoreVertical 
} from 'lucide-react';
import type { Contact } from '@/types/models';

interface ContactCardProps {
  contact: Contact;
  onEdit?: (contact: Contact) => void;
  onView?: (contact: Contact) => void;
  className?: string;
}

export function ContactCard({ contact, onEdit, onView, className }: ContactCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const formatLastContact = (date?: Date) => {
    if (!date) return 'Never';
    
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.ceil(diffDays / 30)} months ago`;
    return `${Math.ceil(diffDays / 365)} years ago`;
  };

  const handleCardClick = () => {
    if (onView) {
      onView(contact);
    } else {
      setIsExpanded(!isExpanded);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleCardClick();
    }
  };

  return (
    <Card 
      className={`transition-all duration-200 hover:shadow-md focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 ${className}`}
      role="article"
      aria-labelledby={`contact-${contact.id}-name`}
    >
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <User className="h-4 w-4 text-muted-foreground flex-shrink-0" aria-hidden="true" />
              <h3 
                id={`contact-${contact.id}-name`}
                className="font-semibold text-lg truncate cursor-pointer hover:text-primary focus:text-primary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded"
                onClick={handleCardClick}
                onKeyDown={handleKeyDown}
                tabIndex={0}
                role="button"
                aria-expanded={isExpanded}
                aria-describedby={`contact-${contact.id}-details`}
              >
                {contact.name}
              </h3>
            </div>
            
            {/* Contact Info */}
            <div className="space-y-1" id={`contact-${contact.id}-details`}>
              {contact.email && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Mail className="h-3 w-3" aria-hidden="true" />
                  <span className="truncate" aria-label={`Email: ${contact.email}`}>{contact.email}</span>
                </div>
              )}
              {contact.phone && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Phone className="h-3 w-3" aria-hidden="true" />
                  <span aria-label={`Phone: ${contact.phone}`}>{contact.phone}</span>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 ml-4" role="group" aria-label={`Actions for ${contact.name}`}>
            {onEdit && (
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(contact);
                }}
                aria-label={`Edit contact ${contact.name}`}
                className="min-h-[44px] min-w-[44px]"
              >
                <Edit className="h-4 w-4" aria-hidden="true" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                // TODO: Add more actions menu
              }}
              aria-label={`More actions for ${contact.name}`}
              aria-haspopup="menu"
              className="min-h-[44px] min-w-[44px]"
            >
              <MoreVertical className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* Groups */}
        {contact.groups && contact.groups.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3" role="list" aria-label="Contact groups">
            {contact.groups.map((group) => (
              <Badge 
                key={group.id} 
                variant="secondary" 
                className="text-xs"
                style={{ backgroundColor: `${group.color}20`, color: group.color }}
                role="listitem"
                aria-label={`Group: ${group.name}`}
              >
                {group.name}
              </Badge>
            ))}
          </div>
        )}

        {/* Last Contact & Notes Summary */}
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Calendar className="h-3 w-3" aria-hidden="true" />
            <span aria-label={`Last contacted: ${formatLastContact(contact.lastContactDate)}`}>
              Last contact: {formatLastContact(contact.lastContactDate)}
            </span>
          </div>
          
          {contact.notes && contact.notes.length > 0 && (
            <div className="flex items-center gap-1">
              <MessageSquare className="h-3 w-3" aria-hidden="true" />
              <span aria-label={`${contact.notes.length} note${contact.notes.length !== 1 ? 's' : ''} available`}>
                {contact.notes.length} note{contact.notes.length !== 1 ? 's' : ''}
              </span>
            </div>
          )}
        </div>

        {/* Expanded Content */}
        {isExpanded && contact.notes && contact.notes.length > 0 && (
          <div className="mt-4 pt-4 border-t">
            <h4 className="font-medium text-sm mb-2">Recent Notes</h4>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {contact.notes
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                .slice(0, 3)
                .map((note) => (
                  <div key={note.id} className="text-sm">
                    <p className="text-muted-foreground line-clamp-2">{note.content}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(note.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              {contact.notes.length > 3 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs h-auto p-1"
                  onClick={handleCardClick}
                >
                  View all {contact.notes.length} notes
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="flex gap-2 mt-4">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={(e) => {
              e.stopPropagation();
              handleCardClick();
            }}
          >
            View Details
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              // TODO: Add quick contact action
            }}
          >
            Contact
          </Button>
        </div>
      </div>
    </Card>
  );
}