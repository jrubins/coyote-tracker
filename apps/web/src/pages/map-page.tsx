import { SIGHTING_WINDOW_DAYS } from '@app/shared';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { getCurrentPosition, type Position } from '@/features/sightings/current-position';
import { sightingsQueryOptions, useReportSighting } from '@/features/sightings/queries';
import { ReportButton } from '@/features/sightings/report-button';
import { SightingsMap } from '@/features/sightings/sightings-map';

export function MapPage() {
  const { data: sightings } = useSuspenseQuery(sightingsQueryOptions);
  const reportSighting = useReportSighting();
  const [viewer, setViewer] = useState<Position | null>(null);

  // Centre the map on the viewer when they allow it; otherwise it shows the whole country.
  useEffect(() => {
    getCurrentPosition().then(setViewer, () => {});
  }, []);

  async function report() {
    const position = await getCurrentPosition();
    setViewer(position);
    await reportSighting.mutateAsync(position);
  }

  const count = sightings.length;
  return (
    <div className="relative h-full">
      <h1 className="sr-only">Coyote sightings</h1>
      <SightingsMap sightings={sightings} viewer={viewer} />
      <p className="bg-background absolute top-3 left-1/2 z-[1000] -translate-x-1/2 rounded-full px-3 py-1 text-sm shadow">
        {count === 0
          ? `No sightings in the last ${SIGHTING_WINDOW_DAYS} days`
          : `${count} ${count === 1 ? 'sighting' : 'sightings'} in the last ${SIGHTING_WINDOW_DAYS} days`}
      </p>
      <div className="absolute inset-x-0 bottom-8 z-[1000] flex justify-center">
        <ReportButton onReport={report} />
      </div>
    </div>
  );
}
