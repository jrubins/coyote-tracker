import { roundCoordinate, SIGHTING_WINDOW_DAYS } from '@app/shared';
import { useSuspenseQuery } from '@tanstack/react-query';
import { LocateFixed, PawPrint } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { getCurrentPosition, type Position } from '@/features/sightings/current-position';
import { sightingsQueryOptions, useReportSighting } from '@/features/sightings/queries';
import { ReportControls } from '@/features/sightings/report-controls';
import { SightingsMap } from '@/features/sightings/sightings-map';
import { useTapDelay } from '@/features/sightings/tap-delay';
import { TapDelayTuner } from '@/features/sightings/tap-delay-tuner';
import { env } from '@/lib/env';

/** Floating controls share one look: a frosted card over the map. */
const floating = 'bg-background/85 shadow-lg ring-1 ring-black/5 backdrop-blur-md';

export function MapPage() {
  const { data: sightings } = useSuspenseQuery(sightingsQueryOptions);
  const reportSighting = useReportSighting();
  const [viewer, setViewer] = useState<Position | null>(null);
  // A spot tapped on the map, waiting for "Report a coyote here".
  const [picked, setPicked] = useState<Position | null>(null);
  const tapDelay = useTapDelay();
  const canPick = Boolean(env.googleMaps.apiKey && env.googleMaps.mapId);

  // Centre the map on the viewer when they allow it; otherwise it shows the whole country.
  useEffect(() => {
    getCurrentPosition().then(setViewer, () => {});
  }, []);

  async function report() {
    const position = await getCurrentPosition();
    setViewer(position);
    await reportSighting.mutateAsync(position);
  }

  async function reportPicked() {
    if (!picked) return;
    await reportSighting.mutateAsync(picked);
    setPicked(null);
  }

  const count = sightings.length;
  return (
    <div className="relative h-full">
      <SightingsMap
        sightings={sightings}
        viewer={viewer}
        apiKey={env.googleMaps.apiKey}
        mapId={env.googleMaps.mapId}
        picked={picked}
        tapDelay={tapDelay.delay}
        // Snap to where the sighting will be stored (rounded for privacy), so the pin doesn't
        // move when it's reported.
        onPick={({ latitude, longitude }) =>
          setPicked({ latitude: roundCoordinate(latitude), longitude: roundCoordinate(longitude) })
        }
      />

      <header
        className={`absolute inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-[1000] mx-auto flex max-w-sm items-center gap-3 rounded-2xl px-4 py-3 ${floating}`}
      >
        <span className="bg-brand text-brand-foreground grid size-9 shrink-0 place-items-center rounded-xl">
          <PawPrint className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h1 className="text-base leading-tight font-semibold">Coyote Tracker</h1>
          <p className="text-muted-foreground text-sm leading-tight">
            {count === 0
              ? `No sightings in the last ${SIGHTING_WINDOW_DAYS} days`
              : `${count} ${count === 1 ? 'sighting' : 'sightings'} in the last ${SIGHTING_WINDOW_DAYS} days`}
          </p>
        </div>
      </header>

      {tapDelay.tuning ? (
        <div className="absolute inset-x-3 top-[calc(max(0.75rem,env(safe-area-inset-top))+4.5rem)] z-[1000] mx-auto max-w-sm">
          <TapDelayTuner delay={tapDelay.delay} onChange={tapDelay.change} />
        </div>
      ) : null}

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
          onReport={report}
          picked={picked !== null}
          onReportPicked={reportPicked}
          onCancelPick={() => setPicked(null)}
          canPick={canPick}
        />
      </div>
    </div>
  );
}
