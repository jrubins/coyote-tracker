import { ApiErrorSchema, SightingSchema, type Sighting } from '@app/shared';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { roundCoordinate } from '../src/features/sightings/sightings.service.ts';
import { createTestApp } from './helpers.ts';

const { app, db } = createTestApp();

afterAll(async () => {
  await db.close();
});

/**
 * Sightings are public, so tests can't isolate them by user. Each test reports from its own
 * random spot and asserts only on the rows it created.
 */
function randomSpot() {
  return { latitude: Math.random() * 120 - 60, longitude: Math.random() * 340 - 170 };
}

async function report(spot: { latitude: number; longitude: number }): Promise<Sighting> {
  const res = await request(app).post('/sightings').send(spot).expect(201);
  return SightingSchema.parse(res.body);
}

async function listSightings(): Promise<Sighting[]> {
  const res = await request(app).get('/sightings').expect(200);
  return SightingSchema.array().parse(res.body);
}

describe('sightings API', () => {
  it('reports a sighting without signing in, and lists it', async () => {
    const sighting = await report(randomSpot());

    expect(await listSightings()).toContainEqual(sighting);
  });

  it('rounds the location to about 100 m', async () => {
    const sighting = await report({ latitude: 34.0522349, longitude: -118.2436849 });

    expect(sighting.latitude).toBe(34.052);
    expect(sighting.longitude).toBe(-118.244);
  });

  it('lists newest sightings first', async () => {
    const first = await report(randomSpot());
    const second = await report(randomSpot());

    const ids = (await listSightings()).map((s) => s.id);
    expect(ids.indexOf(second.id)).toBeLessThan(ids.indexOf(first.id));
  });

  it('rejects coordinates outside the globe', async () => {
    const res = await request(app)
      .post('/sightings')
      .send({ latitude: 91, longitude: 0 })
      .expect(400);
    expect(ApiErrorSchema.parse(res.body).error.code).toBe('validation_error');
  });

  it('rejects a report without a location', async () => {
    const res = await request(app).post('/sightings').send({}).expect(400);
    expect(ApiErrorSchema.parse(res.body).error.code).toBe('validation_error');
  });
});

describe('roundCoordinate', () => {
  it('rounds to three decimal places', () => {
    expect(roundCoordinate(1.23456)).toBe(1.235);
    expect(roundCoordinate(-0.0004)).toBe(-0);
  });
});
