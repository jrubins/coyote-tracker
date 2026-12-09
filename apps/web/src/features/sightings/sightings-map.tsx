import type { Sighting } from '@app/shared';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  useMap,
} from '@vis.gl/react-google-maps';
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
const DAY_MS = 24 * 60 * 60 * 1000;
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
 * The map of recent sightings. Pins from the last 24 hours pulse; older ones are faded.
 * Tapping the map picks a spot to report.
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
          const latLng = event.detail.latLng;
          if (latLng) taps.tap(() => onPick?.({ latitude: latLng.lat, longitude: latLng.lng }));
        }}
        onDblclick={taps.cancel}
        onZoomChanged={taps.cancel}
      >
        <Pins sightings={sightings} now={now ?? new Date()} mine={mine} onDelete={onDelete} />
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
  );
}

function Pins({
  sightings,
  now,
  mine,
  onDelete,
}: {
  sightings: Sighting[];
  now: Date;
  mine?: ReadonlySet<number>;
  onDelete?: (id: number) => Promise<unknown>;
}) {
  const [openId, setOpenId] = useState<number | null>(null);
  const open = sightings.find((s) => s.id === openId);
  return (
    <>
      {sightings.map((sighting) => {
        const age = timeAgo(sighting.createdAt, now);
        const fresh = now.getTime() - new Date(sighting.createdAt).getTime() < DAY_MS;
        return (
          <AdvancedMarker
            key={sighting.id}
            position={{ lat: sighting.latitude, lng: sighting.longitude }}
            title={`Coyote sighting, ${age}`}
            zIndex={fresh ? 2 : 1}
            {...CENTERED}
            onClick={() => setOpenId(sighting.id)}
          >
            <div
              className={cn(
                'sighting-pin',
                fresh ? 'sighting-pin-fresh size-[34px]' : 'sighting-pin-older size-[26px]',
              )}
            >
              <PawPrint strokeWidth={2.25} aria-hidden />
            </div>
          </AdvancedMarker>
        );
      })}
      {open ? (
        <InfoWindow
          position={{ lat: open.latitude, lng: open.longitude }}
          pixelOffset={[0, -20]}
          headerDisabled
          onClose={() => setOpenId(null)}
        >
          <SightingDetails
            key={open.id}
            age={timeAgo(open.createdAt, now)}
            onDelete={
              onDelete && mine?.has(open.id)
                ? async () => {
                    await onDelete(open.id);
                    setOpenId(null);
                  }
                : undefined
            }
          />
        </InfoWindow>
      ) : null}
    </>
  );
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
