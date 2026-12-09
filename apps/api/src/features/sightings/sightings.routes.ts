import { Router } from 'express';
import { CreateSightingSchema } from '@app/shared';
import { validate } from '../../lib/validate.ts';
import type { SightingsService } from './sightings.service.ts';

/** Public routes: no sign-in, so they are mounted before `requireUser`. */
export function sightingsRouter(sightings: SightingsService): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    res.json(await sightings.listRecent());
  });

  router.post('/', async (req, res) => {
    const input = validate(CreateSightingSchema, req.body);
    res.status(201).json(await sightings.create(input));
  });

  return router;
}
