import { createHash, randomBytes } from 'node:crypto';
import * as Sentry from '@sentry/node';
import type { Db } from '@app/db';
import {
  MOVE_WINDOW_MINUTES,
  roundCoordinate,
  SIGHTING_WINDOW_DAYS,
  type CreateSighting,
  type ReportedSighting,
  type Sighting,
} from '@app/shared';
import { notFound } from '../../lib/http-error.ts';

type SightingRow = { id: number; latitude: number; longitude: number; createdAt: Date };

const toSighting = (row: SightingRow): Sighting => ({
  id: row.id,
  latitude: row.latitude,
  longitude: row.longitude,
  createdAt: row.createdAt.toISOString(),
});

const MAX_SIGHTINGS = 1000;

/** Only the hash is stored, so the database alone can't be used to move or delete sightings. */
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

/**
 * Coyote sightings. Unlike most features these are public: anyone can report one and
 * everyone sees all of them, so there is no user ID. Instead each report hands the reporter's
 * browser a random token, which lets that browser move or delete the sighting.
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

    /**
     * Reports a sighting. If `previous` is the reporter's own sighting from the last
     * MOVE_WINDOW_MINUTES, that one moves here instead, and its time becomes now.
     */
    async report(input: CreateSighting, now: Date = new Date()): Promise<ReportedSighting> {
      const latitude = roundCoordinate(input.latitude);
      const longitude = roundCoordinate(input.longitude);

      if (input.previous) {
        const { id, token } = input.previous;
        const since = new Date(now.getTime() - MOVE_WINDOW_MINUTES * 60 * 1000);
        const moved = await db.orm.public.Sighting.where({ id, tokenHash: hashToken(token) })
          .where((s) => s.createdAt.gte(since))
          .update({ latitude, longitude, createdAt: now });
        if (moved) {
          Sentry.metrics.count('sightings.moved', 1);
          return { sighting: toSighting(moved), token, moved: true };
        }
      }

      const token = randomBytes(32).toString('base64url');
      const row = await db.orm.public.Sighting.create({
        latitude,
        longitude,
        tokenHash: hashToken(token),
      });
      Sentry.metrics.count('sightings.created', 1);
      return { sighting: toSighting(row), token, moved: false };
    },

    /** Deletes a sighting, given the token its reporter's browser holds. */
    async remove(id: number, token: string): Promise<void> {
      const deleted = await db.orm.public.Sighting.where({
        id,
        tokenHash: hashToken(token),
      }).delete();
      if (!deleted) throw notFound(`Sighting ${id} not found`);
      Sentry.metrics.count('sightings.deleted', 1);
    },
  };
}

export type SightingsService = ReturnType<typeof createSightingsService>;
