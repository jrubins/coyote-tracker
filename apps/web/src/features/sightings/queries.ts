import { SightingSchema, type CreateSighting } from '@app/shared';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api';

export const sightingsQueryOptions = queryOptions({
  queryKey: ['sightings'],
  queryFn: () => apiRequest('/sightings', SightingSchema.array()),
  // Keep the map fresh while it's open: new sightings appear within a minute.
  refetchInterval: 60_000,
});

export function useReportSighting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSighting) =>
      apiRequest('/sightings', SightingSchema, { method: 'POST', body: JSON.stringify(input) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sightingsQueryOptions.queryKey }),
  });
}
