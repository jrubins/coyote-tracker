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

/** A one-tap report: where the reporter is. The API rounds it before storing. */
export const CreateSightingSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});
export type CreateSighting = z.infer<typeof CreateSightingSchema>;
