import { roundCoordinate } from '@app/shared';
import { useSuspenseQuery } from '@tanstack/react-query';
import { LocateFixed } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { getCurrentPosition, type Position } from '@/features/sightings/current-position';
import { movableSighting, useMySightings } from '@/features/sightings/my-sightings';
import {
  sightingsQueryOptions,
  useDeleteSighting,
  useReportSighting,
} from '@/features/sightings/queries';
import { ReportControls } from '@/features/sightings/report-controls';
import { SightingsMap } from '@/features/sightings/sightings-map';
import { env } from '@/lib/env';

/** Floating controls share one look: a frosted card over the map. */
const floating = 'bg-background/85 shadow-lg ring-1 ring-black/5 backdrop-blur-md';

/** Where a sighting at this position will be stored (rounded for privacy). */
const rounded = ({ latitude, longitude }: Position): Position => ({
  latitude: roundCoordinate(latitude),
  longitude: roundCoordinate(longitude),
});

export function MapPage() {
  const { data: sightings } = useSuspenseQuery(sightingsQueryOptions);
  const reportSighting = useReportSighting();
  const deleteSighting = useDeleteSighting();
  const mine = useMySightings();
  const mineIds = useMemo(() => new Set(mine.sightings.map((s) => s.id)), [mine.sightings]);
  const [viewer, setViewer] = useState<Position | null>(null);
  // A spot waiting for "Report a coyote here": tapped on the map, or the viewer's location.
  // Snapped to where the sighting will be stored, so the pin doesn't move when it's reported.
  const [picked, setPicked] = useState<Position | null>(null);
  // Whether confirming will move this browser's recent sighting instead of adding one.
  const [moving, setMoving] = useState(false);
  const canPick = Boolean(env.googleMaps.apiKey && env.googleMaps.mapId);

  // Centre the map on the viewer when they allow it; otherwise it shows Skokie.
  useEffect(() => {
    getCurrentPosition().then(setViewer, () => {});
  }, []);

  function pick(position: Position) {
    setPicked(rounded(position));
    setMoving(movableSighting(mine.sightings, Date.now()) !== undefined);
  }

  async function locate() {
    const position = await getCurrentPosition();
    setViewer(position);
    pick(position);
  }

  async function reportPicked() {
    if (!picked) return;
    // The API decides whether it's recent enough to move; this browser just offers its latest.
    const previous = movableSighting(mine.sightings, Date.now());
    const reported = await reportSighting.mutateAsync({
      ...picked,
      previous: previous ? { id: previous.id, token: previous.token } : undefined,
    });
    mine.remember(reported);
    setPicked(null);
  }

  async function remove(id: number) {
    const sighting = mine.sightings.find((s) => s.id === id);
    if (!sighting) return;
    await deleteSighting.mutateAsync({ id, token: sighting.token });
    mine.forget(id);
  }

  return (
    <div className="relative h-full">
      {/* No visible header: the map is the page. The heading still names it for screen readers. */}
      <h1 className="sr-only">Coyote Tracker</h1>
      <SightingsMap
        sightings={sightings}
        viewer={viewer}
        apiKey={env.googleMaps.apiKey}
        mapId={env.googleMaps.mapId}
        picked={picked}
        onPick={pick}
        mine={mineIds}
        onDelete={remove}
      />

      <Button
        variant="ghost"
        size="icon-lg"
        aria-label="Show my location"
        className={`absolute right-3 bottom-[calc(max(1.5rem,env(safe-area-inset-bottom))+7.75rem)] z-[1000] size-12 rounded-full ${floating} [&_svg:not([class*='size-'])]:size-5`}
        onClick={() => void getCurrentPosition().then(setViewer, () => {})}
      >
        <LocateFixed />
      </Button>

      <div className="absolute inset-x-4 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-[1000] flex justify-center">
        <ReportControls
          onLocate={locate}
          picked={picked !== null}
          moving={moving}
          onReportPicked={reportPicked}
          onCancelPick={() => setPicked(null)}
          canPick={canPick}
        />
      </div>
    </div>
  );
}
