import { render, screen } from '@testing-library/react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppShell } from '../AppShell';

// Simple test components
const TestDashboard = () => <div>Dashboard Page</div>;
const TestContacts = () => <div>Contacts Page</div>;
const TestReminders = () => <div>Reminders Page</div>;
const TestSettings = () => <div>Settings Page</div>;

const renderWithRouter = (initialRoute = '/') => {
  window.history.pushState({}, 'Test page', initialRoute);
  
  return render(
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppShell />}>
          <Route index element={<TestDashboard />} />
          <Route path="contacts" element={<TestContacts />} />
          <Route path="reminders" element={<TestReminders />} />
          <Route path="settings" element={<TestSettings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

describe('AppShell', () => {
  it('renders navigation elements', () => {
    renderWithRouter();
    
    // Check for app title (appears in both desktop and mobile navigation)
    expect(screen.getAllByText('Keep in Touch')).toHaveLength(2);
    
    // Check for navigation items (should appear in both desktop and mobile)
    expect(screen.getAllByText('Dashboard')).toHaveLength(2);
    expect(screen.getAllByText('Contacts')).toHaveLength(2);
    expect(screen.getAllByText('Reminders')).toHaveLength(2);
    expect(screen.getAllByText('Settings')).toHaveLength(2);
  });

  it('renders the dashboard page by default', () => {
    renderWithRouter();
    expect(screen.getAllByText('Dashboard Page')).toHaveLength(2); // Desktop and mobile layouts
  });

  it('has proper responsive layout structure', () => {
    const { container } = renderWithRouter();
    
    // Check for responsive classes
    const desktopLayout = container.querySelector('.hidden.md\\:flex');
    const mobileLayout = container.querySelector('.md\\:hidden');
    
    expect(desktopLayout).toBeInTheDocument();
    expect(mobileLayout).toBeInTheDocument();
  });
});