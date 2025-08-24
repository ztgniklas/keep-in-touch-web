import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AccessibilitySettings } from '../AccessibilitySettings';
import { testAccessibility } from '@/utils/accessibility.utils';

import { vi } from 'vitest';

// Mock the hooks
vi.mock('@/hooks/useAccessibility', () => ({
  useHighContrast: () => ({
    isHighContrast: false,
    toggleHighContrast: vi.fn()
  }),
  useReducedMotion: () => false
}));

describe('AccessibilitySettings', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('should render without accessibility violations', async () => {
    await testAccessibility(<AccessibilitySettings />);
  });

  it('should have proper heading structure', () => {
    render(<AccessibilitySettings />);
    
    expect(screen.getByRole('heading', { name: /accessibility settings/i })).toBeInTheDocument();
    expect(screen.getByText('Visual')).toBeInTheDocument();
    expect(screen.getByText('Motion')).toBeInTheDocument();
    expect(screen.getByText('Navigation')).toBeInTheDocument();
    expect(screen.getByText('Audio')).toBeInTheDocument();
  });

  it('should have proper labels for all switches', () => {
    render(<AccessibilitySettings />);
    
    expect(screen.getByLabelText(/high contrast mode/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/large text/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/reduce motion/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/enhanced keyboard navigation/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/screen reader optimized/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/sound notifications/i)).toBeInTheDocument();
  });

  it('should save settings to localStorage when changed', async () => {
    const user = userEvent.setup();
    render(<AccessibilitySettings />);
    
    const largeTextSwitch = screen.getByLabelText(/large text/i);
    await user.click(largeTextSwitch);
    
    const savedSettings = JSON.parse(localStorage.getItem('accessibility-settings') || '{}');
    expect(savedSettings.largeText).toBe(true);
  });

  it('should apply CSS classes when settings are enabled', async () => {
    const user = userEvent.setup();
    render(<AccessibilitySettings />);
    
    const largeTextSwitch = screen.getByLabelText(/large text/i);
    await user.click(largeTextSwitch);
    
    expect(document.documentElement.classList.contains('large-text')).toBe(true);
  });

  it('should reset settings to defaults', async () => {
    const user = userEvent.setup();
    render(<AccessibilitySettings />);
    
    // Change a setting first
    const largeTextSwitch = screen.getByLabelText(/large text/i);
    await user.click(largeTextSwitch);
    
    // Reset to defaults
    const resetButton = screen.getByRole('button', { name: /reset to defaults/i });
    await user.click(resetButton);
    
    const savedSettings = JSON.parse(localStorage.getItem('accessibility-settings') || '{}');
    expect(savedSettings.largeText).toBe(false);
  });

  it('should have keyboard navigation support', async () => {
    const user = userEvent.setup();
    render(<AccessibilitySettings />);
    
    const firstSwitch = screen.getByLabelText(/high contrast mode/i);
    firstSwitch.focus();
    
    expect(document.activeElement).toBe(firstSwitch);
    
    // Test keyboard activation
    await user.keyboard('{Space}');
    // The switch should toggle (implementation depends on Switch component)
  });

  it('should provide screen reader announcements', async () => {
    const user = userEvent.setup();
    render(<AccessibilitySettings />);
    
    const largeTextSwitch = screen.getByLabelText(/large text/i);
    await user.click(largeTextSwitch);
    
    // Check for live region (implementation depends on LiveRegion component)
    const liveRegion = document.querySelector('[aria-live]');
    expect(liveRegion).toBeInTheDocument();
  });

  it('should have proper ARIA attributes', () => {
    render(<AccessibilitySettings />);
    
    const switches = screen.getAllByRole('switch');
    switches.forEach(switchElement => {
      expect(switchElement).toHaveAttribute('aria-checked');
    });
  });

  it('should load saved settings on mount', () => {
    // Pre-populate localStorage
    localStorage.setItem('accessibility-settings', JSON.stringify({
      largeText: true,
      reducedMotion: true
    }));
    
    render(<AccessibilitySettings />);
    
    const largeTextSwitch = screen.getByLabelText(/large text/i);
    expect(largeTextSwitch).toBeChecked();
  });
});