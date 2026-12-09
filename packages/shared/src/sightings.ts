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

/** A report: where the reporter is, or a spot picked on the map. The API rounds it before storing. */
export const CreateSightingSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});
export type CreateSighting = z.infer<typeof CreateSightingSchema>;
