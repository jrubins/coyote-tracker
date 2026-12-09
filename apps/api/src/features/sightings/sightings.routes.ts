import { Router } from 'express';
import { CreateSightingSchema, DeleteSightingSchema, SightingIdParamsSchema } from '@app/shared';
import { validate } from '../../lib/validate.ts';
import type { SightingsService } from './sightings.service.ts';

/**
 * Public routes: no sign-in, so they are mounted before `requireUser`. Moving and deleting
 * need the sighting's token, which only the browser that reported it holds. The token travels
 * in the body, not the URL or a header, so it stays out of request logs.
 */
export function sightingsRouter(sightings: SightingsService): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    res.json(await sightings.listRecent());
  });

  router.post('/', async (req, res) => {
    const input = validate(CreateSightingSchema, req.body);
    const reported = await sightings.report(input);
    res.status(reported.moved ? 200 : 201).json(reported);
  });

  router.delete('/:id', async (req, res) => {
    const { id } = validate(SightingIdParamsSchema, req.params);
    const { token } = validate(DeleteSightingSchema, req.body);
    await sightings.remove(id, token);
    res.status(204).end();
  });

  return router;
}
