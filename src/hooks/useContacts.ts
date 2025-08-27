import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { contactAPI } from '@/api';
import type { CreateContactRequest, UpdateContactRequest, SearchQuery } from '@/types/api';

export const contactKeys = {
  all: ['contacts'] as const,
  lists: () => [...contactKeys.all, 'list'] as const,
  list: (filters: SearchQuery) => [...contactKeys.lists(), filters] as const,
  details: () => [...contactKeys.all, 'detail'] as const,
  detail: (id: string) => [...contactKeys.details(), id] as const,
  count: () => [...contactKeys.all, 'count'] as const,
};

export function useContacts(searchQuery: SearchQuery) {
  return useQuery({
    queryKey: contactKeys.list(searchQuery),
    queryFn: () => contactAPI.searchContacts(searchQuery),
  });
}

export function useContactsCount() {
  return useQuery({
    queryKey: contactKeys.count(),
    queryFn: () => contactAPI.getContactsCount(),
  });
}

export function useContact(id: string) {
  return useQuery({
    queryKey: contactKeys.detail(id),
    queryFn: () => contactAPI.getContact(id),
    enabled: !!id,
  });
}

export function useCreateContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (contactData: CreateContactRequest) => contactAPI.createContact(contactData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contactKeys.all });
    },
  });
}

export function useUpdateContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: UpdateContactRequest }) =>
      contactAPI.updateContact(id, updates),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: contactKeys.lists() });
      queryClient.invalidateQueries({ queryKey: contactKeys.detail(variables.id) });
    },
  });
}

export function useDeleteContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => contactAPI.deleteContact(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contactKeys.all });
    },
  });
}
