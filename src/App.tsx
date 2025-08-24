import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppShell } from '@/components';
import { AppIntegration } from '@/components/integration/AppIntegration';
import { SkipLink } from '@/components/accessibility/SkipLink';
import { Toaster } from '@/components/ui/toaster';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { HelpCenter } from '@/components/help/HelpCenter';

// Lazy load pages for code splitting
const Dashboard = lazy(() => import('@/pages/Dashboard').then(module => ({ default: module.default })));
const Contacts = lazy(() => import('@/pages/ContactsSimple').then(module => ({ default: module.default })));
const Reminders = lazy(() => import('@/pages/RemindersSimple').then(module => ({ default: module.default })));
const Settings = lazy(() => import('@/pages/SettingsSimple').then(module => ({ default: module.default })));

function App() {
  return (
    <BrowserRouter>
      <AppIntegration>
        <SkipLink href="#main-content">Skip to main content</SkipLink>
        <Routes>
          <Route path="/" element={<AppShell />}>
            <Route index element={
              <Suspense fallback={<LoadingSpinner />}>
                <Dashboard />
              </Suspense>
            } />
            <Route path="contacts" element={
              <Suspense fallback={<LoadingSpinner />}>
                <Contacts />
              </Suspense>
            } />
            <Route path="reminders" element={
              <Suspense fallback={<LoadingSpinner />}>
                <Reminders />
              </Suspense>
            } />
            <Route path="settings" element={
              <Suspense fallback={<LoadingSpinner />}>
                <Settings />
              </Suspense>
            } />
            <Route path="help" element={
              <Suspense fallback={<LoadingSpinner />}>
                <HelpCenter />
              </Suspense>
            } />
          </Route>
        </Routes>
        <Toaster />
      </AppIntegration>
    </BrowserRouter>
  );
}

export default App;
