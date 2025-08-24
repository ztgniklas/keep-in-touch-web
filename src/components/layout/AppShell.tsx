import { Outlet } from 'react-router-dom';
import { Navigation } from './Navigation';
import { MobileNavigation } from './MobileNavigation';

export function AppShell() {
  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Navigation */}
      <div className="hidden md:flex">
        <Navigation />
        <main 
          id="main-content" 
          className="flex-1 ml-64"
          role="main"
          aria-label="Main content"
        >
          <div className="container mx-auto px-4 py-6">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Layout */}
      <div className="md:hidden">
        <MobileNavigation />
        <main 
          id="main-content" 
          className="pb-16"
          role="main"
          aria-label="Main content"
        >
          <div className="container mx-auto px-4 py-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}