import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
import { ErrorDisplay, NetworkError, EmptyState } from '../ErrorDisplay';

describe('ErrorDisplay', () => {
  it('renders error message as string', () => {
    render(<ErrorDisplay error="Test error message" />);
    
    expect(screen.getByText('Test error message')).toBeInTheDocument();
    expect(screen.getByText('Error')).toBeInTheDocument();
  });

  it('renders error message from Error object', () => {
    const error = new Error('Test error object');
    render(<ErrorDisplay error={error} />);
    
    expect(screen.getByText('Test error object')).toBeInTheDocument();
  });

  it('renders custom title', () => {
    render(<ErrorDisplay error="Test error" title="Custom Title" />);
    
    expect(screen.getByText('Custom Title')).toBeInTheDocument();
  });

  it('renders retry button when showRetry is true', () => {
    const onRetry = vi.fn();
    render(<ErrorDisplay error="Test error" showRetry onRetry={onRetry} />);
    
    const retryButton = screen.getByText('Retry');
    expect(retryButton).toBeInTheDocument();
    
    fireEvent.click(retryButton);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('does not render retry button when showRetry is false', () => {
    render(<ErrorDisplay error="Test error" showRetry={false} />);
    
    expect(screen.queryByText('Retry')).not.toBeInTheDocument();
  });

  it('renders card variant correctly', () => {
    render(<ErrorDisplay error="Test error" variant="card" />);
    
    expect(screen.getByText('Test error')).toBeInTheDocument();
    expect(screen.getByText('Error')).toBeInTheDocument();
  });

  it('renders inline variant correctly', () => {
    render(<ErrorDisplay error="Test error" variant="inline" />);
    
    expect(screen.getByText('Test error')).toBeInTheDocument();
  });
});

describe('NetworkError', () => {
  it('renders online error message', () => {
    render(<NetworkError isOnline={true} />);
    
    expect(screen.getByText('Connection Problem')).toBeInTheDocument();
    expect(screen.getByText('Unable to connect to the server. Please try again.')).toBeInTheDocument();
  });

  it('renders offline error message', () => {
    render(<NetworkError isOnline={false} />);
    
    expect(screen.getByText('Connection Problem')).toBeInTheDocument();
    expect(screen.getByText('You appear to be offline. Please check your internet connection.')).toBeInTheDocument();
  });

  it('calls onRetry when retry button is clicked', () => {
    const onRetry = vi.fn();
    render(<NetworkError isOnline={true} onRetry={onRetry} />);
    
    const retryButton = screen.getByText('Retry');
    fireEvent.click(retryButton);
    
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('EmptyState', () => {
  it('renders title and description', () => {
    render(
      <EmptyState
        title="No Items"
        description="There are no items to display"
      />
    );
    
    expect(screen.getByText('No Items')).toBeInTheDocument();
    expect(screen.getByText('There are no items to display')).toBeInTheDocument();
  });

  it('renders action button when provided', () => {
    const onClick = vi.fn();
    render(
      <EmptyState
        title="No Items"
        description="There are no items to display"
        action={{ label: 'Add Item', onClick }}
      />
    );
    
    const actionButton = screen.getByText('Add Item');
    expect(actionButton).toBeInTheDocument();
    
    fireEvent.click(actionButton);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders icon when provided', () => {
    const icon = <div data-testid="custom-icon">Icon</div>;
    render(
      <EmptyState
        title="No Items"
        description="There are no items to display"
        icon={icon}
      />
    );
    
    expect(screen.getByTestId('custom-icon')).toBeInTheDocument();
  });
});