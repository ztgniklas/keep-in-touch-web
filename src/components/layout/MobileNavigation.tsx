import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { 
  Home, 
  Users, 
  Bell, 
  Settings,
  Heart,
  Menu,
  HelpCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';

const navigationItems = [
  {
    name: 'Dashboard',
    href: '/',
    icon: Home,
  },
  {
    name: 'Contacts',
    href: '/contacts',
    icon: Users,
  },
  {
    name: 'Reminders',
    href: '/reminders',
    icon: Bell,
  },
  {
    name: 'Settings',
    href: '/settings',
    icon: Settings,
  },
];

const sidebarItems = [
  ...navigationItems,
  {
    name: 'Help',
    href: '/help',
    icon: HelpCircle,
  },
];

export function MobileNavigation() {
  return (
    <>
      {/* Top Header */}
      <header 
        className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"
        role="banner"
      >
        <div className="container flex h-14 items-center">
          <Sheet>
            <SheetTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                className="mr-2"
                aria-label="Open navigation menu"
                aria-expanded="false"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64" role="dialog" aria-label="Navigation menu">
              <div className="flex flex-col h-full">
                {/* App Header */}
                <div className="py-6">
                  <div className="flex items-center gap-2">
                    <Heart className="h-6 w-6 text-primary" aria-hidden="true" />
                    <h1 className="text-lg font-semibold">Keep in Touch</h1>
                  </div>
                </div>

                <Separator />

                {/* Navigation Items */}
                <nav className="flex-1 py-4" role="navigation" aria-label="Main navigation">
                  <ul className="space-y-2" role="list">
                    {sidebarItems.map((item) => (
                      <li key={item.name} role="listitem">
                        <NavLink
                          to={item.href}
                          className={({ isActive }) =>
                            cn(
                              'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                              'hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground',
                              'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
                              isActive
                                ? 'bg-accent text-accent-foreground'
                                : 'text-muted-foreground'
                            )
                          }
                          aria-current="page"
                        >
                          <item.icon className="h-4 w-4" aria-hidden="true" />
                          {item.name}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </nav>
              </div>
            </SheetContent>
          </Sheet>

          <div className="flex items-center gap-2">
            <Heart className="h-6 w-6 text-primary" aria-hidden="true" />
            <h1 className="text-lg font-semibold">Keep in Touch</h1>
          </div>
        </div>
      </header>

      {/* Bottom Navigation */}
      <nav 
        className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t"
        role="navigation"
        aria-label="Bottom navigation"
      >
        <div className="grid grid-cols-4 h-16" role="tablist">
          {navigationItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors',
                  'hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground',
                  'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-inset',
                  'min-h-[44px] min-w-[44px]', // Ensure touch target size
                  isActive
                    ? 'text-primary bg-accent/50'
                    : 'text-muted-foreground'
                )
              }
              role="tab"
              aria-current="page"
              aria-label={`Navigate to ${item.name}`}
            >
              <item.icon className="h-4 w-4" aria-hidden="true" />
              <span className="text-xs">{item.name}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </>
  );
}