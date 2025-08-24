import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { GroupManagement } from '../GroupManagement';
import { ContactGroupService } from '../../../services/contact-group.service';
import type { ContactGroup } from '../../../types/models';

// Mock the service
vi.mock('../../../services/contact-group.service');

// Mock child components
vi.mock('../GroupFormDialog', () => ({
  GroupFormDialog: ({ open, onSave }: any) => (
    <div data-testid="group-form-dialog">
      {open && (
        <button onClick={onSave} data-testid="save-group">
          Save Group
        </button>
      )}
    </div>
  ),
}));

vi.mock('../DeleteGroupDialog', () => ({
  DeleteGroupDialog: ({ open, onDelete }: any) => (
    <div data-testid="delete-group-dialog">
      {open && (
        <button onClick={onDelete} data-testid="confirm-delete">
          Confirm Delete
        </button>
      )}
    </div>
  ),
}));

describe('GroupManagement', () => {
  let mockService: jest.Mocked<ContactGroupService>;

  const mockGroups: ContactGroup[] = [
    {
      id: 'group-1',
      name: 'Work',
      color: '#3B82F6',
      defaultReminderFrequency: null,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
      members: [
        { id: 'member-1', contactId: 'contact-1', groupId: 'group-1', createdAt: new Date() },
        { id: 'member-2', contactId: 'contact-2', groupId: 'group-1', createdAt: new Date() },
      ],
    },
    {
      id: 'group-2',
      name: 'Friends',
      color: '#10B981',
      defaultReminderFrequency: null,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
      members: [
        { id: 'member-3', contactId: 'contact-3', groupId: 'group-2', createdAt: new Date() },
      ],
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();

    mockService = {
      getAllGroups: vi.fn(),
      createGroup: vi.fn(),
      updateGroup: vi.fn(),
      deleteGroup: vi.fn(),
      getGroup: vi.fn(),
      addContactToGroup: vi.fn(),
      removeContactFromGroup: vi.fn(),
      getContactGroups: vi.fn(),
      getGroupsCount: vi.fn(),
    } as any;

    (ContactGroupService as Mock).mockImplementation(() => mockService);
  });

  it('should render loading state initially', () => {
    mockService.getAllGroups.mockImplementation(() => new Promise(() => {})); // Never resolves

    render(<GroupManagement />);

    expect(screen.getByText('Loading groups...')).toBeInTheDocument();
  });

  it('should render groups after loading', async () => {
    mockService.getAllGroups.mockResolvedValue({
      success: true,
      data: mockGroups,
      message: 'Groups retrieved successfully',
    });

    render(<GroupManagement />);

    await waitFor(() => {
      expect(screen.getByText('Work')).toBeInTheDocument();
      expect(screen.getByText('Friends')).toBeInTheDocument();
      expect(screen.getByText('2 contacts')).toBeInTheDocument();
      expect(screen.getByText('1 contacts')).toBeInTheDocument();
    });
  });

  it('should render empty state when no groups exist', async () => {
    mockService.getAllGroups.mockResolvedValue({
      success: true,
      data: [],
      message: 'Groups retrieved successfully',
    });

    render(<GroupManagement />);

    await waitFor(() => {
      expect(screen.getByText('No groups yet')).toBeInTheDocument();
      expect(screen.getByText('Create your first group to organize your contacts')).toBeInTheDocument();
    });
  });

  it('should render error state when loading fails', async () => {
    mockService.getAllGroups.mockResolvedValue({
      success: false,
      data: [],
      message: 'Failed to load groups',
    });

    render(<GroupManagement />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load groups')).toBeInTheDocument();
      expect(screen.getByText('Try Again')).toBeInTheDocument();
    });
  });

  it('should open create dialog when New Group button is clicked', async () => {
    mockService.getAllGroups.mockResolvedValue({
      success: true,
      data: mockGroups,
      message: 'Groups retrieved successfully',
    });

    render(<GroupManagement />);

    await waitFor(() => {
      expect(screen.getByText('Work')).toBeInTheDocument();
    });

    const newGroupButton = screen.getByText('New Group');
    fireEvent.click(newGroupButton);

    expect(screen.getByTestId('group-form-dialog')).toBeInTheDocument();
  });

  it('should handle group selection', async () => {
    const mockOnGroupSelect = vi.fn();
    mockService.getAllGroups.mockResolvedValue({
      success: true,
      data: mockGroups,
      message: 'Groups retrieved successfully',
    });

    render(<GroupManagement onGroupSelect={mockOnGroupSelect} />);

    await waitFor(() => {
      expect(screen.getByText('Work')).toBeInTheDocument();
    });

    const workGroup = screen.getByText('Work').closest('.cursor-pointer');
    fireEvent.click(workGroup!);

    expect(mockOnGroupSelect).toHaveBeenCalledWith(mockGroups[0]);
  });

  it('should deselect group when clicking selected group', async () => {
    const mockOnGroupSelect = vi.fn();
    mockService.getAllGroups.mockResolvedValue({
      success: true,
      data: mockGroups,
      message: 'Groups retrieved successfully',
    });

    render(<GroupManagement onGroupSelect={mockOnGroupSelect} selectedGroupId="group-1" />);

    await waitFor(() => {
      expect(screen.getByText('Work')).toBeInTheDocument();
    });

    const workGroup = screen.getByText('Work').closest('.cursor-pointer');
    fireEvent.click(workGroup!);

    expect(mockOnGroupSelect).toHaveBeenCalledWith(null);
  });

  it('should open edit dialog when edit button is clicked', async () => {
    mockService.getAllGroups.mockResolvedValue({
      success: true,
      data: mockGroups,
      message: 'Groups retrieved successfully',
    });

    render(<GroupManagement />);

    await waitFor(() => {
      expect(screen.getByText('Work')).toBeInTheDocument();
    });

    const editButtons = document.querySelectorAll('svg.lucide-pen');
    fireEvent.click(editButtons[0].closest('button')!);

    expect(screen.getAllByTestId('group-form-dialog')).toHaveLength(2); // One for create, one for edit
  });

  it('should open delete dialog when delete button is clicked', async () => {
    mockService.getAllGroups.mockResolvedValue({
      success: true,
      data: mockGroups,
      message: 'Groups retrieved successfully',
    });

    render(<GroupManagement />);

    await waitFor(() => {
      expect(screen.getByText('Work')).toBeInTheDocument();
    });

    const deleteButtons = document.querySelectorAll('svg.lucide-trash2');
    fireEvent.click(deleteButtons[0].closest('button')!);

    expect(screen.getByTestId('delete-group-dialog')).toBeInTheDocument();
  });

  it('should reload groups after saving', async () => {
    mockService.getAllGroups.mockResolvedValue({
      success: true,
      data: mockGroups,
      message: 'Groups retrieved successfully',
    });

    render(<GroupManagement />);

    await waitFor(() => {
      expect(screen.getByText('Work')).toBeInTheDocument();
    });

    // Reset the mock to track subsequent calls
    mockService.getAllGroups.mockClear();

    const newGroupButton = screen.getByText('New Group');
    fireEvent.click(newGroupButton);

    const saveButton = screen.getByTestId('save-group');
    fireEvent.click(saveButton);

    expect(mockService.getAllGroups).toHaveBeenCalledTimes(1);
  });

  it('should reload groups after deleting', async () => {
    mockService.getAllGroups.mockResolvedValue({
      success: true,
      data: mockGroups,
      message: 'Groups retrieved successfully',
    });

    render(<GroupManagement />);

    await waitFor(() => {
      expect(screen.getByText('Work')).toBeInTheDocument();
    });

    // Reset the mock to track subsequent calls
    mockService.getAllGroups.mockClear();

    const deleteButtons = document.querySelectorAll('svg.lucide-trash2');
    fireEvent.click(deleteButtons[0].closest('button')!);

    const confirmDeleteButton = screen.getByTestId('confirm-delete');
    fireEvent.click(confirmDeleteButton);

    expect(mockService.getAllGroups).toHaveBeenCalledTimes(1);
  });

  it('should display group colors correctly', async () => {
    mockService.getAllGroups.mockResolvedValue({
      success: true,
      data: mockGroups,
      message: 'Groups retrieved successfully',
    });

    render(<GroupManagement />);

    await waitFor(() => {
      expect(screen.getByText('Work')).toBeInTheDocument();
    });

    const colorIndicators = document.querySelectorAll('.w-4.h-4.rounded-full');
    expect(colorIndicators).toHaveLength(2);
    expect(colorIndicators[0]).toHaveStyle('background-color: rgb(59, 130, 246)'); // #3B82F6
    expect(colorIndicators[1]).toHaveStyle('background-color: rgb(16, 185, 129)'); // #10B981
  });
});