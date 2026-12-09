import { z } from 'zod';

/** How far back the map looks: older sightings are no longer shown. */
export const SIGHTING_WINDOW_DAYS = 7;

export const SightingSchema = z.object({
  id: z.number().int(),
  latitude: z.number(),
  longitude: z.number(),
  createdAt: z.iso.datetime(),
});
export type Sighting = z.infer<typeof SightingSchema>;

/**
 * Rounds a coordinate to a 0.0005° grid (about 50 m), so a report made from someone's home
 * points at a stretch of the street, not their house. The API stores sightings rounded; the map uses it to
 * show a picked spot where its sighting will actually land.
 */
export function roundCoordinate(value: number): number {
  return Math.round(value * 2000) / 2000;
}

/**
 * A new report within this many minutes of the reporter's last one moves that sighting instead
 * of adding another, so one coyote isn't reported many times by the same person.
 */
export const MOVE_WINDOW_MINUTES = 30;

/**
 * The secret that lets the browser that reported a sighting move or delete it. There are no
 * accounts: the browser keeps it, and the API stores only its hash.
 */
export const SightingTokenSchema = z.string().min(1).max(100);

/** A sighting the browser reported, with the token that lets it move or delete it. */
export const SightingKeySchema = z.object({
  id: z.number().int(),
  token: SightingTokenSchema,
});
export type SightingKey = z.infer<typeof SightingKeySchema>;

/** A report: where the reporter is, or a spot picked on the map. The API rounds it before storing. */
export const CreateSightingSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  /**
   * The reporter's last sighting. If it is under MOVE_WINDOW_MINUTES old, it moves here (and
   * its time becomes now) instead of a new sighting being added.
   */
  previous: SightingKeySchema.optional(),
});
export type CreateSighting = z.infer<typeof CreateSightingSchema>;

/** The answer to a report: the sighting (new or moved) and the token for it. */
export const ReportedSightingSchema = z.object({
  sighting: SightingSchema,
  token: SightingTokenSchema,
  /** True when the reporter's previous sighting was moved rather than a new one added. */
  moved: z.boolean(),
});
export type ReportedSighting = z.infer<typeof ReportedSightingSchema>;

export const SightingIdParamsSchema = z.object({ id: z.coerce.number().int().positive() });

export const DeleteSightingSchema = z.object({ token: SightingTokenSchema });
export type DeleteSighting = z.infer<typeof DeleteSightingSchema>;
