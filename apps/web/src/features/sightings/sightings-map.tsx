import type { Sighting } from '@app/shared';
import { divIcon, type LatLngExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import type { Position } from './current-position';
import { timeAgo } from './time-ago';

/** Continental US, for when we don't know where the viewer is. */
const DEFAULT_CENTER: LatLngExpression = [39.5, -98.35];
const DEFAULT_ZOOM = 4;
const LOCAL_ZOOM = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

/** CARTO's Voyager basemap: a clean, muted street map that lets the pins stand out. */
const BASEMAP_URL = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
const BASEMAP_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

/** Lucide's paw-print icon, inlined because Leaflet markers are plain HTML. */
const PAW_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/>' +
  '<path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/></svg>';

const freshPin = divIcon({
  className: 'sighting-pin sighting-pin-fresh',
  html: PAW_SVG,
  iconSize: [34, 34],
});
const olderPin = divIcon({
  className: 'sighting-pin sighting-pin-older',
  html: PAW_SVG,
  iconSize: [26, 26],
});
const viewerDot = divIcon({ className: 'viewer-dot', iconSize: [18, 18] });

interface SightingsMapProps {
  sightings: Sighting[];
  /** Where the viewer is, once known. Each new value re-centres the map there. */
  viewer: Position | null;
  /** Map tiles. Defaults to CARTO Voyager; stories and tests pass their own. */
  tileUrl?: string;
  now?: Date;
}

/** The map of recent sightings. Pins from the last 24 hours pulse; older ones are faded. */
export function SightingsMap({
  sightings,
  viewer,
  tileUrl = BASEMAP_URL,
  now = new Date(),
}: SightingsMapProps) {
  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={DEFAULT_ZOOM}
      // Pinch and scroll zoom; the +/- buttons are left out to keep the map clean.
      zoomControl={false}
      className="h-full w-full"
      aria-label="Map of recent coyote sightings"
    >
      <TileLayer url={tileUrl} attribution={BASEMAP_ATTRIBUTION} subdomains="abcd" />
      {viewer ? (
        <>
          <CenterOn position={viewer} />
          <Marker
            position={[viewer.latitude, viewer.longitude]}
            icon={viewerDot}
            interactive={false}
            keyboard={false}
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
            zIndexOffset={fresh ? 1000 : 0}
          >
            <Popup closeButton={false}>Coyote seen {age}</Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}

/** Moves the map to the viewer's location whenever a new one arrives. */
function CenterOn({ position }: { position: Position }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo([position.latitude, position.longitude], Math.max(map.getZoom(), LOCAL_ZOOM), {
      duration: 0.8,
    });
  }, [map, position]);
  return null;
}
