import { ReportedSightingSchema, SightingSchema, type CreateSighting } from '@app/shared';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api';

export const sightingsQueryOptions = queryOptions({
  queryKey: ['sightings'],
  queryFn: () => apiRequest('/sightings', SightingSchema.array()),
  // Keep the map fresh while it's open: new sightings appear within a minute.
  refetchInterval: 60_000,
});

/** Reports a sighting, or moves the reporter's recent one (see CreateSighting's `previous`). */
export function useReportSighting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSighting) =>
      apiRequest('/sightings', ReportedSightingSchema, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sightingsQueryOptions.queryKey }),
  });
}

/** Deletes a sighting this browser reported. */
export function useDeleteSighting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, token }: { id: number; token: string }) =>
      apiRequest(`/sightings/${id}`, null, { method: 'DELETE', body: JSON.stringify({ token }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sightingsQueryOptions.queryKey }),
  });
}
