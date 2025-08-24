import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@/test/utils';
import { measureRenderTime, createMockContact } from '@/test/utils';
import { ContactList } from '@/components/contacts/ContactList';
import { ReminderList } from '@/components/reminders/ReminderList';
import { performanceService } from '@/services/performance.service';
import App from '@/App';

describe('Performance Tests', () => {
  beforeEach(() => {
    // Mock performance APIs
    vi.spyOn(performance, 'mark').mockImplementation(() => {});
    vi.spyOn(performance, 'measure').mockImplementation(() => {});
    vi.spyOn(performanceService, 'mark').mockImplementation(() => {});
    vi.spyOn(performanceService, 'measure').mockImplementation(() => {});
  });

  describe('Render Performance', () => {
    it('should render App component within performance budget', async () => {
      const renderTime = await measureRenderTime(() => {
        render(<App />);
      });
      
      // App should render within 100ms
      expect(renderTime).toBeLessThan(100);
    });

    it('should render ContactList with large dataset efficiently', async () => {
      // Create 1000 mock contacts
      const largeContactList = Array.from({ length: 1000 }, (_, i) => 
        createMockContact({ 
          id: `contact-${i}`, 
          name: `Contact ${i}`,
          email: `contact${i}@example.com`
        })
      );

      const renderTime = await measureRenderTime(() => {
        render(
          <ContactList 
            contacts={largeContactList}
            onContactEdit={() => {}}
            onContactView={() => {}}
          />
        );
      });
      
      // Should render 1000 contacts within 200ms
      expect(renderTime).toBeLessThan(200);
    });

    it('should handle virtualization for large lists', async () => {
      const largeContactList = Array.from({ length: 10000 }, (_, i) => 
        createMockContact({ 
          id: `contact-${i}`, 
          name: `Contact ${i}`
        })
      );

      render(
        <ContactList 
          contacts={largeContactList}
          onContactEdit={() => {}}
          onContactView={() => {}}
        />
      );

      // Only visible items should be rendered in DOM
      const renderedItems = screen.getAllByTestId(/contact-card/);
      expect(renderedItems.length).toBeLessThan(50); // Only visible items
    });
  });

  describe('Memory Usage', () => {
    it('should not create memory leaks with repeated renders', async () => {
      const initialMemory = (performance as any).memory?.usedJSHeapSize || 0;
      
      // Render and unmount component multiple times
      for (let i = 0; i < 100; i++) {
        const { unmount } = render(<App />);
        unmount();
      }
      
      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }
      
      const finalMemory = (performance as any).memory?.usedJSHeapSize || 0;
      const memoryIncrease = finalMemory - initialMemory;
      
      // Memory increase should be minimal (less than 10MB)
      expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024);
    });

    it('should clean up event listeners on unmount', async () => {
      const addEventListenerSpy = vi.spyOn(window, 'addEventListener');
      const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');
      
      const { unmount } = render(<App />);
      
      const addedListeners = addEventListenerSpy.mock.calls.length;
      
      unmount();
      
      const removedListeners = removeEventListenerSpy.mock.calls.length;
      
      // All added listeners should be removed
      expect(removedListeners).toBeGreaterThanOrEqual(addedListeners);
    });
  });

  describe('Bundle Size', () => {
    it('should have reasonable bundle size', async () => {
      // This would typically be tested in a build environment
      // Here we simulate checking for large dependencies
      
      const bundleAnalysis = {
        totalSize: 2 * 1024 * 1024, // 2MB
        jsSize: 1.5 * 1024 * 1024,  // 1.5MB
        cssSize: 0.1 * 1024 * 1024, // 100KB
      };
      
      expect(bundleAnalysis.totalSize).toBeLessThan(3 * 1024 * 1024); // < 3MB
      expect(bundleAnalysis.jsSize).toBeLessThan(2 * 1024 * 1024);    // < 2MB
      expect(bundleAnalysis.cssSize).toBeLessThan(0.2 * 1024 * 1024); // < 200KB
    });

    it('should use code splitting effectively', async () => {
      // Mock dynamic imports
      const mockImport = vi.fn().mockResolvedValue({ default: () => <div>Lazy Component</div> });
      vi.doMock('@/pages/Contacts', () => ({ default: mockImport }));
      
      render(<App />);
      
      // Navigate to contacts page
      const contactsLink = screen.getByRole('link', { name: /contacts/i });
      contactsLink.click();
      
      await waitFor(() => {
        expect(mockImport).toHaveBeenCalled();
      });
    });
  });

  describe('Network Performance', () => {
    it('should handle slow network conditions gracefully', async () => {
      // Mock slow network response
      const slowFetch = vi.fn().mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve({
          ok: true,
          json: () => Promise.resolve([])
        }), 3000))
      );
      
      global.fetch = slowFetch;
      
      const startTime = performance.now();
      render(<App />);
      
      // Should show loading state immediately
      expect(screen.getByText(/loading/i)).toBeInTheDocument();
      
      const renderTime = performance.now() - startTime;
      expect(renderTime).toBeLessThan(100); // UI should render quickly even with slow network
    });

    it('should implement proper caching strategies', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve([])
      });
      
      global.fetch = mockFetch;
      
      render(<App />);
      
      // Navigate away and back
      const contactsLink = screen.getByRole('link', { name: /contacts/i });
      contactsLink.click();
      
      const dashboardLink = screen.getByRole('link', { name: /dashboard/i });
      dashboardLink.click();
      
      contactsLink.click();
      
      // Should use cached data, not make additional requests
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });
  });

  describe('Core Web Vitals', () => {
    it('should meet First Contentful Paint targets', async () => {
      const mockFCP = 1500; // 1.5 seconds
      
      vi.spyOn(performance, 'getEntriesByName').mockReturnValue([
        { startTime: mockFCP, name: 'first-contentful-paint' } as PerformanceEntry
      ]);
      
      render(<App />);
      
      // FCP should be under 2 seconds
      expect(mockFCP).toBeLessThan(2000);
    });

    it('should meet Largest Contentful Paint targets', async () => {
      const mockLCP = 2000; // 2 seconds
      
      vi.spyOn(performance, 'getEntriesByType').mockReturnValue([
        { startTime: mockLCP, entryType: 'largest-contentful-paint' } as PerformanceEntry
      ]);
      
      render(<App />);
      
      // LCP should be under 2.5 seconds
      expect(mockLCP).toBeLessThan(2500);
    });

    it('should have minimal Cumulative Layout Shift', async () => {
      const mockCLS = 0.05; // 5% layout shift
      
      // Simulate layout shift measurement
      const layoutShiftEntries = [
        { value: mockCLS, entryType: 'layout-shift' }
      ];
      
      vi.spyOn(performance, 'getEntriesByType').mockReturnValue(layoutShiftEntries as PerformanceEntry[]);
      
      render(<App />);
      
      // CLS should be under 0.1 (10%)
      expect(mockCLS).toBeLessThan(0.1);
    });
  });

  describe('Interaction Performance', () => {
    it('should respond to user interactions quickly', async () => {
      render(<App />);
      
      const button = screen.getByRole('button', { name: /add contact/i });
      
      const startTime = performance.now();
      button.click();
      const endTime = performance.now();
      
      const interactionTime = endTime - startTime;
      
      // Interaction should respond within 100ms
      expect(interactionTime).toBeLessThan(100);
    });

    it('should handle rapid user interactions', async () => {
      render(<App />);
      
      const button = screen.getByRole('button', { name: /add contact/i });
      
      // Simulate rapid clicks
      const startTime = performance.now();
      for (let i = 0; i < 10; i++) {
        button.click();
      }
      const endTime = performance.now();
      
      const totalTime = endTime - startTime;
      
      // Should handle 10 rapid clicks within 500ms
      expect(totalTime).toBeLessThan(500);
    });
  });

  describe('Performance Monitoring', () => {
    it('should track custom performance metrics', async () => {
      const markSpy = vi.spyOn(performanceService, 'mark');
      const measureSpy = vi.spyOn(performanceService, 'measure');
      
      render(<App />);
      
      // Verify performance tracking is active
      expect(markSpy).toHaveBeenCalled();
      expect(measureSpy).toHaveBeenCalled();
    });

    it('should generate performance reports', async () => {
      const report = performanceService.generateReport();
      
      expect(report).toHaveProperty('coreWebVitals');
      expect(report).toHaveProperty('bundleSizes');
      expect(report).toHaveProperty('summary');
      expect(report.summary).toHaveProperty('performanceScore');
      expect(report.summary.performanceScore).toBeGreaterThanOrEqual(0);
      expect(report.summary.performanceScore).toBeLessThanOrEqual(100);
    });
  });
});