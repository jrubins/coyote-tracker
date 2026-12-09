import { createFileRoute } from '@tanstack/react-router';
import { sightingsQueryOptions } from '@/features/sightings/queries';
import { MapPage } from '@/pages/map-page';

export const Route = createFileRoute('/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(sightingsQueryOptions),
  component: MapPage,
});
