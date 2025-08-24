import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Button } from '@/components/ui/button';
import { 
  Search, 
  Users, 
  Bell, 
  Calendar, 
  Shield, 
  Smartphone,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  BookOpen,
  MessageCircle
} from 'lucide-react';

interface HelpArticle {
  id: string;
  title: string;
  category: string;
  content: string;
  tags: string[];
}

const helpArticles: HelpArticle[] = [
  {
    id: 'getting-started',
    title: 'Getting Started with Keep in Touch',
    category: 'Basics',
    content: `
      Welcome to Keep in Touch! Here's how to get started:
      
      1. **Add Your First Contact**: Click the "+" button and enter a name. That's all you need to start!
      2. **Set Reminder Frequency**: Choose how often you want to be reminded to contact this person.
      3. **Enable Notifications**: Allow browser notifications to receive reminders.
      4. **Organize with Groups**: Create groups like "Family", "Friends", or "Work" to organize your contacts.
      
      The app will automatically remind you when it's time to reach out to someone.
    `,
    tags: ['getting started', 'basics', 'first time']
  },
  {
    id: 'adding-contacts',
    title: 'Adding and Managing Contacts',
    category: 'Contacts',
    content: `
      **Adding Contacts:**
      - Only a name is required to create a contact
      - Add additional details like email, phone, and notes later
      - Assign contacts to groups for better organization
      
      **Editing Contacts:**
      - Click on any contact to view and edit their details
      - Add notes to remember important information
      - Update reminder frequencies as needed
      
      **Organizing Contacts:**
      - Create custom groups (Family, Friends, Work, etc.)
      - Assign contacts to multiple groups
      - Filter contacts by group for easy browsing
    `,
    tags: ['contacts', 'adding', 'editing', 'groups']
  },
  {
    id: 'reminders-system',
    title: 'Understanding the Reminder System',
    category: 'Reminders',
    content: `
      **How Reminders Work:**
      - Set custom frequencies for each contact (daily, weekly, monthly, etc.)
      - The app calculates when you should next contact someone
      - Receive browser notifications when it's time to reach out
      
      **Reminder Actions:**
      - **Skip**: Postpone the reminder to the next scheduled time
      - **Reschedule**: Choose a specific date for the next reminder
      - **Mark as Contacted**: Reset the reminder cycle
      
      **Default Frequencies:**
      - Family: Weekly
      - Close Friends: Bi-weekly  
      - Colleagues: Monthly
      - Acquaintances: Quarterly
      
      You can customize these defaults in Settings.
    `,
    tags: ['reminders', 'notifications', 'frequency', 'scheduling']
  },
  {
    id: 'notifications',
    title: 'Setting Up Notifications',
    category: 'Notifications',
    content: `
      **Enabling Notifications:**
      1. Click "Allow" when prompted for notification permission
      2. If you missed the prompt, go to Settings > Notifications
      3. You can also enable notifications in your browser settings
      
      **Notification Types:**
      - Contact reminders: When it's time to reach out to someone
      - System updates: Important app updates or changes
      
      **Troubleshooting:**
      - If notifications aren't working, check your browser settings
      - Make sure the app has permission to send notifications
      - On mobile, add the app to your home screen for better notification delivery
    `,
    tags: ['notifications', 'browser', 'permissions', 'mobile']
  },
  {
    id: 'conversation-starters',
    title: 'Using Conversation Starters',
    category: 'Features',
    content: `
      **Smart Suggestions:**
      - The app provides conversation starter suggestions when you receive reminders
      - Suggestions are based on notes you've added about the contact
      - Generic suggestions are provided for contacts without notes
      
      **Improving Suggestions:**
      - Add notes about your contacts' interests, recent events, or shared experiences
      - The more information you add, the better the suggestions become
      - Update notes after conversations to keep suggestions relevant
      
      **Example Notes:**
      - "Loves hiking, recently started rock climbing"
      - "Has two kids: Emma (8) and Jake (5)"
      - "Working on a new project at work, stressed about deadlines"
    `,
    tags: ['conversation', 'suggestions', 'notes', 'smart features']
  },
  {
    id: 'privacy-security',
    title: 'Privacy and Data Security',
    category: 'Privacy',
    content: `
      **Your Data is Private:**
      - All contact data is stored locally on your device
      - No data is sent to external servers or shared with third parties
      - Your information never leaves your device
      
      **Data Export:**
      - Export your contact data anytime from Settings
      - Data is exported in JSON format for easy backup
      - You can import this data if you switch devices
      
      **Data Deletion:**
      - Delete individual contacts or all data from Settings
      - Clearing browser data will also remove all app data
      - There's no way to recover deleted data, so export first if needed
    `,
    tags: ['privacy', 'security', 'data', 'export', 'deletion']
  },
  {
    id: 'offline-usage',
    title: 'Using the App Offline',
    category: 'Features',
    content: `
      **Offline Functionality:**
      - View and edit contacts without an internet connection
      - Add notes and update contact information offline
      - Changes sync automatically when you're back online
      
      **Installing as PWA:**
      - Install the app on your device for better offline experience
      - Look for the "Install" prompt in your browser
      - On mobile, use "Add to Home Screen" option
      
      **Limitations:**
      - Some features may be limited without internet connection
      - Notifications work best when the app is installed as a PWA
    `,
    tags: ['offline', 'pwa', 'install', 'sync']
  },
  {
    id: 'troubleshooting',
    title: 'Common Issues and Solutions',
    category: 'Support',
    content: `
      **Notifications Not Working:**
      - Check browser notification permissions
      - Ensure the app is allowed to send notifications
      - Try refreshing the page and re-enabling notifications
      
      **App Running Slowly:**
      - Clear browser cache and reload the app
      - Check if you have too many browser tabs open
      - Consider using the installed PWA version for better performance
      
      **Data Not Saving:**
      - Make sure you have enough storage space
      - Check if your browser allows local storage
      - Try using an incognito/private window to test
      
      **Can't Find a Contact:**
      - Use the search function to find contacts by name
      - Check if the contact is in a specific group filter
      - Make sure you haven't accidentally deleted the contact
    `,
    tags: ['troubleshooting', 'issues', 'problems', 'solutions']
  }
];

const categories = ['All', 'Basics', 'Contacts', 'Reminders', 'Notifications', 'Features', 'Privacy', 'Support'];

export function HelpCenter() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [expandedArticles, setExpandedArticles] = useState<Set<string>>(new Set());

  const filteredArticles = helpArticles.filter(article => {
    const matchesSearch = searchQuery === '' || 
      article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesCategory = selectedCategory === 'All' || article.category === selectedCategory;
    
    return matchesSearch && matchesCategory;
  });

  const toggleArticle = (articleId: string) => {
    const newExpanded = new Set(expandedArticles);
    if (newExpanded.has(articleId)) {
      newExpanded.delete(articleId);
    } else {
      newExpanded.add(articleId);
    }
    setExpandedArticles(newExpanded);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Basics': return <BookOpen className="h-4 w-4" />;
      case 'Contacts': return <Users className="h-4 w-4" />;
      case 'Reminders': return <Bell className="h-4 w-4" />;
      case 'Notifications': return <Smartphone className="h-4 w-4" />;
      case 'Features': return <Calendar className="h-4 w-4" />;
      case 'Privacy': return <Shield className="h-4 w-4" />;
      case 'Support': return <HelpCircle className="h-4 w-4" />;
      default: return <MessageCircle className="h-4 w-4" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Help Center</h1>
        <p className="text-muted-foreground">
          Find answers to common questions and learn how to make the most of Keep in Touch
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search help articles..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {categories.map((category) => (
          <Button
            key={category}
            variant={selectedCategory === category ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory(category)}
            className="flex items-center gap-2"
          >
            {category !== 'All' && getCategoryIcon(category)}
            {category}
          </Button>
        ))}
      </div>

      {/* Articles */}
      <div className="space-y-4">
        {filteredArticles.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <HelpCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No articles found</h3>
              <p className="text-muted-foreground">
                Try adjusting your search terms or browse different categories.
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredArticles.map((article) => (
            <Card key={article.id}>
              <Collapsible
                open={expandedArticles.has(article.id)}
                onOpenChange={() => toggleArticle(article.id)}
              >
                <CollapsibleTrigger asChild>
                  <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {getCategoryIcon(article.category)}
                        <div className="text-left">
                          <CardTitle className="text-lg">{article.title}</CardTitle>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="secondary" className="text-xs">
                              {article.category}
                            </Badge>
                            <div className="flex gap-1">
                              {article.tags.slice(0, 2).map((tag) => (
                                <Badge key={tag} variant="outline" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                      {expandedArticles.has(article.id) ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </div>
                  </CardHeader>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CardContent>
                    <div className="prose prose-sm max-w-none dark:prose-invert">
                      {article.content.split('\n').map((paragraph, index) => {
                        if (paragraph.trim() === '') return null;
                        
                        if (paragraph.trim().startsWith('**') && paragraph.trim().endsWith('**')) {
                          return (
                            <h4 key={index} className="font-semibold mt-4 mb-2">
                              {paragraph.replace(/\*\*/g, '')}
                            </h4>
                          );
                        }
                        
                        if (paragraph.trim().startsWith('- ')) {
                          return (
                            <li key={index} className="ml-4">
                              {paragraph.replace(/^- /, '')}
                            </li>
                          );
                        }
                        
                        if (paragraph.match(/^\d+\./)) {
                          return (
                            <li key={index} className="ml-4 list-decimal">
                              {paragraph.replace(/^\d+\.\s*/, '')}
                            </li>
                          );
                        }
                        
                        return (
                          <p key={index} className="mb-2">
                            {paragraph}
                          </p>
                        );
                      })}
                    </div>
                  </CardContent>
                </CollapsibleContent>
              </Collapsible>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}