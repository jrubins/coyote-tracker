import {
  MOVE_WINDOW_MINUTES,
  SIGHTING_WINDOW_DAYS,
  SightingKeySchema,
  type ReportedSighting,
  type SightingKey,
} from '@app/shared';
import { useState } from 'react';

/** A sighting this browser reported, with the token that lets it move or delete it. */
export interface MySighting extends SightingKey {
  /** When it was reported (or last moved), as the API recorded it. */
  reportedAt: string;
}

const STORAGE_KEY = 'coyote-tracker:my-sightings';
const DAY_MS = 24 * 60 * 60 * 1000;

function isMySighting(value: unknown): value is MySighting {
  return (
    SightingKeySchema.safeParse(value).success &&
    typeof (value as { reportedAt?: unknown }).reportedAt === 'string'
  );
}

/** This browser's sightings that are still on the map. Unreadable storage counts as none. */
function load(now: number): MySighting[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(stored)) return [];
    return stored
      .filter(isMySighting)
      .filter((s) => now - Date.parse(s.reportedAt) < SIGHTING_WINDOW_DAYS * DAY_MS);
  } catch {
    return [];
  }
}

function save(sightings: MySighting[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sightings));
  } catch {
    // Storage full or blocked (some private modes): the sighting is still reported, it just
    // can't be moved or deleted from this browser later.
  }
}

/** The most recent sighting, if it can still be moved by a new report. */
export function movableSighting(sightings: MySighting[], now: number): MySighting | undefined {
  const latest = sightings.reduce<MySighting | undefined>(
    (newest, s) => (!newest || s.reportedAt > newest.reportedAt ? s : newest),
    undefined,
  );
  return latest && now - Date.parse(latest.reportedAt) < MOVE_WINDOW_MINUTES * 60 * 1000
    ? latest
    : undefined;
}

/**
 * The sightings this browser reported, kept in localStorage. There are no accounts, so this is
 * the only record of who reported what: another browser, or cleared site data, starts fresh.
 */
export function useMySightings() {
  const [sightings, setSightings] = useState(() => load(Date.now()));

  function update(next: (current: MySighting[]) => MySighting[]) {
    setSightings((current) => {
      const updated = next(current);
      save(updated);
      return updated;
    });
  }

  return {
    sightings,
    /** Remembers a reported (or moved) sighting. */
    remember({ sighting, token }: ReportedSighting) {
      update((current) => [
        ...current.filter((s) => s.id !== sighting.id),
        { id: sighting.id, token, reportedAt: sighting.createdAt },
      ]);
    },
    forget(id: number) {
      update((current) => current.filter((s) => s.id !== id));
    },
  };
}
