import type { Sighting } from '@app/shared';
import { AdvancedMarker, APIProvider, Map as GoogleMap, useMap } from '@vis.gl/react-google-maps';
import { cn } from 'cn';
import { MapPin, MapPinOff, PawPrint } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Position } from './current-position';
import { SightingDetails } from './sighting-details';
import { createSingleTap } from './single-tap';
import { timeAgo } from './time-ago';

/** Skokie, IL, for when we don't know where the viewer is: zoomed to show the whole village. */
const DEFAULT_CENTER = { lat: 42.0334, lng: -87.7334 };
const DEFAULT_ZOOM = 13;
const LOCAL_ZOOM = 15;
/** Pins this recent stand out: the coyote may well still be nearby. Older ones are faded. */
const FRESH_MS = 2 * 60 * 60 * 1000;
/** Round markers sit centred on their spot (Google's default anchor is the bottom edge). */
const CENTERED = { anchorLeft: '-50%', anchorTop: '-50%' };

interface SightingsMapProps {
  sightings: Sighting[];
  /** Where the viewer is, once known. Each new value re-centres the map there. */
  viewer: Position | null;
  /** Google Maps browser key. Without one the map shows a placeholder. */
  apiKey: string | undefined;
  /** Google Maps Map ID: required for the custom (Advanced) markers. */
  mapId: string | undefined;
  /** A spot picked by tapping the map, not yet reported. */
  picked?: Position | null;
  /** Called with the tapped spot when the map is tapped. */
  onPick?: (position: Position) => void;
  now?: Date;
  /** IDs of sightings this browser reported: their pins offer Delete. */
  mine?: ReadonlySet<number>;
  /** Deletes one of `mine`. Rejects with a readable message. */
  onDelete?: (id: number) => Promise<unknown>;
}

/**
 * The map of recent sightings. Pins from the last 2 hours are larger; older ones are faded.
 * Tapping a pin shows its details; tapping the map picks a spot to report.
 */
export function SightingsMap({
  sightings,
  viewer,
  apiKey,
  mapId,
  picked,
  onPick,
  now,
  mine,
  onDelete,
}: SightingsMapProps) {
  // Taps wait briefly before picking a spot, so a double-tap to zoom doesn't drop a pin.
  const [taps] = useState(() => createSingleTap());
  useEffect(() => taps.cancel, [taps]);
  // The pin whose details show. Tapping another pin switches straight to it.
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selected = sightings.find((s) => s.id === selectedId);
  const at = now ?? new Date();

  if (!apiKey || !mapId) {
    return (
      <div
        role="img"
        aria-label="Map unavailable"
        className="bg-muted text-foreground flex h-full w-full flex-col items-center justify-center gap-2 text-sm"
      >
        <MapPinOff className="size-6" aria-hidden />
        Map unavailable: no Google Maps key configured
      </div>
    );
  }
  return (
    <div className="relative h-full w-full">
      <APIProvider apiKey={apiKey}>
        <GoogleMap
          mapId={mapId}
          defaultCenter={DEFAULT_CENTER}
          defaultZoom={DEFAULT_ZOOM}
          // A clean map: no Google buttons, and one finger pans on phones.
          disableDefaultUI
          gestureHandling="greedy"
          clickableIcons={false}
          className="h-full w-full"
          onClick={(event) => {
            // With details open, a tap on the map just closes them rather than picking a spot.
            if (selected) {
              setSelectedId(null);
              return;
            }
            const latLng = event.detail.latLng;
            if (latLng) taps.tap(() => onPick?.({ latitude: latLng.lat, longitude: latLng.lng }));
          }}
          onDblclick={taps.cancel}
          onZoomChanged={taps.cancel}
        >
          <Pins
            sightings={sightings}
            now={at}
            selectedId={selected ? selected.id : null}
            onSelect={setSelectedId}
          />
          {viewer ? (
            <>
              <CenterOn position={viewer} />
              <AdvancedMarker
                position={{ lat: viewer.latitude, lng: viewer.longitude }}
                clickable={false}
                zIndex={0}
                {...CENTERED}
              >
                <div className="viewer-dot" />
              </AdvancedMarker>
            </>
          ) : null}
          {picked ? (
            // Anchored at its tip, which marks the picked spot: the icon's tip is 22/24 of the way down.
            <AdvancedMarker
              position={{ lat: picked.latitude, lng: picked.longitude }}
              title="Picked spot"
              clickable={false}
              zIndex={3}
              anchorLeft="-50%"
              anchorTop="-92%"
            >
              <MapPin className="picked-pin" aria-hidden />
            </AdvancedMarker>
          ) : null}
        </GoogleMap>
      </APIProvider>
      {selected ? (
        <div className="absolute inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-[1000] mx-auto max-w-sm">
          <SightingDetails
            key={selected.id}
            age={timeAgo(selected.createdAt, at)}
            onClose={() => setSelectedId(null)}
            onDelete={
              onDelete && mine?.has(selected.id)
                ? async () => {
                    await onDelete(selected.id);
                    setSelectedId(null);
                  }
                : undefined
            }
          />
        </div>
      ) : null}
    </div>
  );
}

function Pins({
  sightings,
  now,
  selectedId,
  onSelect,
}: {
  sightings: Sighting[];
  now: Date;
  selectedId: number | null;
  onSelect: (id: number) => void;
}) {
  return sightings.map((sighting) => {
    const age = timeAgo(sighting.createdAt, now);
    const fresh = now.getTime() - new Date(sighting.createdAt).getTime() < FRESH_MS;
    const selected = sighting.id === selectedId;
    return (
      <AdvancedMarker
        key={sighting.id}
        position={{ lat: sighting.latitude, lng: sighting.longitude }}
        title={`Coyote sighting, ${age}`}
        zIndex={selected ? 3 : fresh ? 2 : 1}
        {...CENTERED}
        onClick={() => onSelect(sighting.id)}
      >
        <div
          className={cn(
            'sighting-pin',
            fresh ? 'size-[34px]' : 'sighting-pin-older size-[26px]',
            selected && 'sighting-pin-selected',
          )}
        >
          <PawPrint strokeWidth={2.25} aria-hidden />
        </div>
      </AdvancedMarker>
    );
  });
}

/** Moves the map to the viewer's location whenever a new one arrives. */
function CenterOn({ position }: { position: Position }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    map.panTo({ lat: position.latitude, lng: position.longitude });
    map.setZoom(Math.max(map.getZoom() ?? 0, LOCAL_ZOOM));
  }, [map, position]);
  return null;
}
