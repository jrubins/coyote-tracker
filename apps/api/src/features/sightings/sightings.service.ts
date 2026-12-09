import * as Sentry from '@sentry/node';
import type { Db } from '@app/db';
import { SIGHTING_WINDOW_DAYS, type CreateSighting, type Sighting } from '@app/shared';

type SightingRow = { id: number; latitude: number; longitude: number; createdAt: Date };

const toSighting = (row: SightingRow): Sighting => ({
  id: row.id,
  latitude: row.latitude,
  longitude: row.longitude,
  createdAt: row.createdAt.toISOString(),
});

/**
 * Rounds a coordinate to 3 decimal places (about 100 m), so a report made from someone's
 * home never pins their exact address.
 */
export function roundCoordinate(value: number): number {
  return Math.round(value * 1000) / 1000;
}

const MAX_SIGHTINGS = 1000;

/**
 * Coyote sightings. Unlike most features these are public: anyone can report one and
 * everyone sees all of them, so there is no user ID.
 */
export function createSightingsService(db: Db) {
  return {
    /** Sightings from the last SIGHTING_WINDOW_DAYS days, newest first. */
    async listRecent(now: Date = new Date()): Promise<Sighting[]> {
      const since = new Date(now.getTime() - SIGHTING_WINDOW_DAYS * 24 * 60 * 60 * 1000);
      const rows = await db.orm.public.Sighting.where((s) => s.createdAt.gte(since))
        .orderBy([(s) => s.createdAt.desc(), (s) => s.id.desc()])
        .limit(MAX_SIGHTINGS)
        .all();
      return rows.map(toSighting);
    },

    async create(input: CreateSighting): Promise<Sighting> {
      const row = await db.orm.public.Sighting.create({
        latitude: roundCoordinate(input.latitude),
        longitude: roundCoordinate(input.longitude),
      });
      Sentry.metrics.count('sightings.created', 1);
      return toSighting(row);
    },
  };
}

export type SightingsService = ReturnType<typeof createSightingsService>;
