import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { ConversationSuggestions } from '../ConversationSuggestions';
import { suggestionService } from '../../../services/suggestion.service';

// Mock the suggestion service
vi.mock('../../../services/suggestion.service');

// Mock clipboard API
Object.assign(navigator, {
  clipboard: {
    writeText: vi.fn(),
  },
});

describe('ConversationSuggestions', () => {
  const mockSuggestionService = vi.mocked(suggestionService);
  const mockClipboard = vi.mocked(navigator.clipboard.writeText);

  const defaultProps = {
    contactId: 'contact-1',
    contactName: 'John Doe',
  };

  const mockSuggestions = [
    "How's work going lately?",
    "Any fun travel plans coming up?",
    "What's new with the family?",
    "Read any good books lately?",
    "How are you keeping active these days?",
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    mockClipboard.mockResolvedValue(undefined);
  });

  it('should render loading state initially', async () => {
    mockSuggestionService.generateConversationStarters = vi.fn().mockImplementation(
      () => new Promise(() => {}) // Never resolves to keep loading state
    );

    render(<ConversationSuggestions {...defaultProps} />);

    expect(screen.getByText('Conversation Starters')).toBeInTheDocument();
    expect(screen.getAllByText('', { selector: '.animate-pulse' })).toHaveLength(3);
  });

  it('should render suggestions successfully', async () => {
    mockSuggestionService.generateConversationStarters = vi.fn().mockResolvedValue({
      success: true,
      data: mockSuggestions,
      message: 'Success',
    });

    render(<ConversationSuggestions {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText('Conversation Starters')).toBeInTheDocument();
      expect(screen.getByText('Ideas for reaching out to John Doe')).toBeInTheDocument();
    });

    // Check that suggestions are rendered
    for (const suggestion of mockSuggestions) {
      expect(screen.getByText(suggestion)).toBeInTheDocument();
    }

    // Check suggestion count badge
    expect(screen.getByText('5 suggestions')).toBeInTheDocument();
  });

  it('should handle API error and fallback to generic suggestions', async () => {
    const genericSuggestions = [
      "How have you been lately?",
      "What's new in your world?",
    ];

    mockSuggestionService.generateConversationStarters = vi.fn().mockResolvedValue({
      success: false,
      data: [],
      message: 'Contact not found',
    });

    mockSuggestionService.getGenericSuggestions = vi.fn().mockResolvedValue({
      success: true,
      data: genericSuggestions,
      message: 'Success',
    });

    render(<ConversationSuggestions {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText('Conversation Starters')).toBeInTheDocument();
    });

    // Should show generic suggestions
    for (const suggestion of genericSuggestions) {
      expect(screen.getByText(suggestion)).toBeInTheDocument();
    }

    expect(screen.getByText('2 suggestions')).toBeInTheDocument();
  });

  it('should show error state when both API calls fail', async () => {
    mockSuggestionService.generateConversationStarters = vi.fn().mockResolvedValue({
      success: false,
      data: [],
      message: 'Contact not found',
    });

    mockSuggestionService.getGenericSuggestions = vi.fn().mockResolvedValue({
      success: false,
      data: [],
      message: 'Service unavailable',
    });

    render(<ConversationSuggestions {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText('Unable to load suggestions')).toBeInTheDocument();
      expect(screen.getByText('Try Again')).toBeInTheDocument();
    });
  });

  it('should handle refresh button click', async () => {
    mockSuggestionService.generateConversationStarters = vi.fn()
      .mockResolvedValueOnce({
        success: true,
        data: mockSuggestions.slice(0, 2),
        message: 'Success',
      })
      .mockResolvedValueOnce({
        success: true,
        data: mockSuggestions.slice(2, 4),
        message: 'Success',
      });

    render(<ConversationSuggestions {...defaultProps} />);

    // Wait for initial load
    await waitFor(() => {
      expect(screen.getByText(mockSuggestions[0])).toBeInTheDocument();
    });

    // Click refresh button
    const refreshButton = screen.getByText('Refresh');
    fireEvent.click(refreshButton);

    // Wait for new suggestions
    await waitFor(() => {
      expect(screen.getByText(mockSuggestions[2])).toBeInTheDocument();
    });

    expect(mockSuggestionService.generateConversationStarters).toHaveBeenCalledTimes(2);
  });

  it('should copy suggestion to clipboard', async () => {
    mockSuggestionService.generateConversationStarters = vi.fn().mockResolvedValue({
      success: true,
      data: mockSuggestions,
      message: 'Success',
    });

    render(<ConversationSuggestions {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText(mockSuggestions[0])).toBeInTheDocument();
    });

    // Find the first suggestion container and hover to show copy button
    const suggestionContainer = screen.getByText(mockSuggestions[0]).closest('.group');
    expect(suggestionContainer).toBeInTheDocument();

    // Find and click the copy button
    const copyButton = suggestionContainer?.querySelector('button[title="Copy suggestion"]');
    expect(copyButton).toBeInTheDocument();

    fireEvent.click(copyButton!);

    expect(mockClipboard).toHaveBeenCalledWith(mockSuggestions[0]);

    // Check that the check icon appears briefly (look for the Check component)
    await waitFor(() => {
      const checkIcon = copyButton?.querySelector('svg');
      expect(checkIcon).toBeInTheDocument();
    });
  });

  it('should handle clipboard copy failure gracefully', async () => {
    mockSuggestionService.generateConversationStarters = vi.fn().mockResolvedValue({
      success: true,
      data: mockSuggestions,
      message: 'Success',
    });

    mockClipboard.mockRejectedValue(new Error('Clipboard not available'));

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<ConversationSuggestions {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText(mockSuggestions[0])).toBeInTheDocument();
    });

    const suggestionContainer = screen.getByText(mockSuggestions[0]).closest('.group');
    const copyButton = suggestionContainer?.querySelector('button[title="Copy suggestion"]');

    fireEvent.click(copyButton!);

    // Wait for the async error handling
    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith('Failed to copy suggestion:', expect.any(Error));
    });

    consoleSpy.mockRestore();
  });

  it('should limit suggestions to maxSuggestions prop', async () => {
    mockSuggestionService.generateConversationStarters = vi.fn().mockResolvedValue({
      success: true,
      data: mockSuggestions,
      message: 'Success',
    });

    render(<ConversationSuggestions {...defaultProps} maxSuggestions={3} />);

    await waitFor(() => {
      expect(screen.getByText('3 suggestions')).toBeInTheDocument();
    });

    // Should only show first 3 suggestions
    expect(screen.getByText(mockSuggestions[0])).toBeInTheDocument();
    expect(screen.getByText(mockSuggestions[1])).toBeInTheDocument();
    expect(screen.getByText(mockSuggestions[2])).toBeInTheDocument();
    expect(screen.queryByText(mockSuggestions[3])).not.toBeInTheDocument();
    expect(screen.queryByText(mockSuggestions[4])).not.toBeInTheDocument();
  });

  it('should not render header when showHeader is false', async () => {
    mockSuggestionService.generateConversationStarters = vi.fn().mockResolvedValue({
      success: true,
      data: mockSuggestions,
      message: 'Success',
    });

    render(<ConversationSuggestions {...defaultProps} showHeader={false} />);

    await waitFor(() => {
      expect(screen.getByText(mockSuggestions[0])).toBeInTheDocument();
    });

    expect(screen.queryByText('Conversation Starters')).not.toBeInTheDocument();
    expect(screen.queryByText('Ideas for reaching out to John Doe')).not.toBeInTheDocument();
  });

  it('should not render anything when contactId is empty', async () => {
    const { container } = render(
      <ConversationSuggestions {...defaultProps} contactId="" />
    );

    // Wait a bit to ensure no API calls are made
    await new Promise(resolve => setTimeout(resolve, 100));

    expect(mockSuggestionService.generateConversationStarters).not.toHaveBeenCalled();
    expect(container.firstChild).toBeNull();
  });

  it('should handle network errors gracefully', async () => {
    mockSuggestionService.generateConversationStarters = vi.fn().mockRejectedValue(
      new Error('Network error')
    );

    mockSuggestionService.getGenericSuggestions = vi.fn().mockResolvedValue({
      success: true,
      data: ['Generic suggestion'],
      message: 'Success',
    });

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<ConversationSuggestions {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText('Generic suggestion')).toBeInTheDocument();
    });

    expect(consoleSpy).toHaveBeenCalledWith(
      'Error loading conversation suggestions:',
      expect.any(Error)
    );

    consoleSpy.mockRestore();
  });
});