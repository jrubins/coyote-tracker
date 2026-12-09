import type { Sighting } from '@app/shared';
import { divIcon, type LatLngExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import type { Position } from './current-position';
import { timeAgo } from './time-ago';

/** Continental US, for when we don't know where the viewer is. */
const DEFAULT_CENTER: LatLngExpression = [39.5, -98.35];
const DEFAULT_ZOOM = 4;
const LOCAL_ZOOM = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

const freshPin = divIcon({ className: 'sighting-pin', iconSize: [22, 22] });
const olderPin = divIcon({ className: 'sighting-pin sighting-pin-older', iconSize: [18, 18] });

interface SightingsMapProps {
  sightings: Sighting[];
  /** Where the viewer is, once known: the map centres there and marks it. */
  viewer: Position | null;
  /** Map tiles. Defaults to OpenStreetMap; stories and tests pass their own. */
  tileUrl?: string;
  now?: Date;
}

/** The map of recent sightings. Pins from the last 24 hours stand out; older ones are faded. */
export function SightingsMap({
  sightings,
  viewer,
  tileUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  now = new Date(),
}: SightingsMapProps) {
  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={DEFAULT_ZOOM}
      className="h-full w-full"
      aria-label="Map of recent coyote sightings"
    >
      <TileLayer
        url={tileUrl}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      {viewer ? (
        <>
          <CenterOn position={viewer} />
          <CircleMarker
            center={[viewer.latitude, viewer.longitude]}
            radius={7}
            interactive={false}
            pathOptions={{ className: 'viewer-dot' }}
          />
        </>
      ) : null}
      {sightings.map((sighting) => {
        const age = timeAgo(sighting.createdAt, now);
        const fresh = now.getTime() - new Date(sighting.createdAt).getTime() < DAY_MS;
        return (
          <Marker
            key={sighting.id}
            position={[sighting.latitude, sighting.longitude]}
            icon={fresh ? freshPin : olderPin}
            title={`Coyote sighting, ${age}`}
          >
            <Popup>Coyote seen {age}</Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}

/** Moves the map to the viewer's location when it becomes known. */
function CenterOn({ position }: { position: Position }) {
  const map = useMap();
  const { latitude, longitude } = position;
  useEffect(() => {
    map.setView([latitude, longitude], LOCAL_ZOOM);
  }, [map, latitude, longitude]);
  return null;
}
