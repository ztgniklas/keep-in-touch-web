import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { OfflineIndicator } from '../OfflineIndicator';
import { useOffline } from '@/hooks/useOffline';

// Mock the useOffline hook
vi.mock('@/hooks/useOffline');

const mockUseOffline = useOffline as any;

describe('OfflineIndicator', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should not render when online with no pending syncs', () => {
    mockUseOffline.mockReturnValue({
      isOnline: true,
      isOffline: false,
      lastSync: null,
      pendingSyncCount: 0,
      syncNow: vi.fn()
    });

    const { container } = render(<OfflineIndicator />);
    expect(container.firstChild).toBeNull();
  });

  it('should render offline indicator when offline', () => {
    mockUseOffline.mockReturnValue({
      isOnline: false,
      isOffline: true,
      lastSync: null,
      pendingSyncCount: 2,
      syncNow: vi.fn()
    });

    render(<OfflineIndicator />);
    
    expect(screen.getByText("You're offline")).toBeInTheDocument();
    expect(screen.getByText('(2 pending)')).toBeInTheDocument();
  });

  it('should render sync indicator when online with pending syncs', () => {
    mockUseOffline.mockReturnValue({
      isOnline: true,
      isOffline: false,
      lastSync: new Date('2023-01-01T10:00:00Z'),
      pendingSyncCount: 1,
      syncNow: vi.fn()
    });

    render(<OfflineIndicator />);
    
    expect(screen.getByText('Syncing changes...')).toBeInTheDocument();
    expect(screen.getByText('(1 pending)')).toBeInTheDocument();
    expect(screen.getByText(/Last sync:/)).toBeInTheDocument();
  });

  it('should show sync now button when online with pending syncs', () => {
    const mockSyncNow = vi.fn();
    mockUseOffline.mockReturnValue({
      isOnline: true,
      isOffline: false,
      lastSync: null,
      pendingSyncCount: 3,
      syncNow: mockSyncNow
    });

    render(<OfflineIndicator />);
    
    const syncButton = screen.getByText('Sync Now');
    expect(syncButton).toBeInTheDocument();
    
    fireEvent.click(syncButton);
    expect(mockSyncNow).toHaveBeenCalled();
  });

  it('should not show sync button when offline', () => {
    mockUseOffline.mockReturnValue({
      isOnline: false,
      isOffline: true,
      lastSync: null,
      pendingSyncCount: 2,
      syncNow: vi.fn()
    });

    render(<OfflineIndicator />);
    
    expect(screen.queryByText('Sync Now')).not.toBeInTheDocument();
  });

  it('should apply custom className', () => {
    mockUseOffline.mockReturnValue({
      isOnline: false,
      isOffline: true,
      lastSync: null,
      pendingSyncCount: 1,
      syncNow: vi.fn()
    });

    const { container } = render(<OfflineIndicator className="custom-class" />);
    
    expect(container.firstChild).toHaveClass('custom-class');
  });
});