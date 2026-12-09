import {
  ApiErrorSchema,
  ReportedSightingSchema,
  SightingSchema,
  type CreateSighting,
  type ReportedSighting,
  type Sighting,
} from '@app/shared';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createSightingsService } from '../src/features/sightings/sightings.service.ts';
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

async function reportFull(input: CreateSighting, status = 201): Promise<ReportedSighting> {
  const res = await request(app).post('/sightings').send(input).expect(status);
  return ReportedSightingSchema.parse(res.body);
}

async function report(spot: { latitude: number; longitude: number }): Promise<Sighting> {
  return (await reportFull(spot)).sighting;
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

  it('rounds the location to about 50 m', async () => {
    const sighting = await report({ latitude: 34.0522349, longitude: -118.2436849 });

    expect(sighting.latitude).toBe(34.052);
    expect(sighting.longitude).toBe(-118.2435);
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

  it("moves the reporter's last sighting when they report again soon after", async () => {
    const first = await reportFull(randomSpot());
    const spot = randomSpot();

    const second = await reportFull(
      { ...spot, previous: { id: first.sighting.id, token: first.token } },
      200,
    );

    expect(second.moved).toBe(true);
    expect(second.token).toBe(first.token);
    expect(second.sighting.id).toBe(first.sighting.id);
    expect(second.sighting.latitude).toBe(Math.round(spot.latitude * 2000) / 2000);
    const ids = (await listSightings()).map((s) => s.id);
    expect(ids.filter((id) => id === first.sighting.id)).toHaveLength(1);
  });

  it('adds a new sighting once the last one is over 30 minutes old', async () => {
    const service = createSightingsService(db);
    const first = await service.report(randomSpot());
    const later = new Date(Date.now() + 31 * 60 * 1000);

    const second = await service.report(
      { ...randomSpot(), previous: { id: first.sighting.id, token: first.token } },
      later,
    );

    expect(second.moved).toBe(false);
    expect(second.sighting.id).not.toBe(first.sighting.id);
    expect(second.token).not.toBe(first.token);
  });

  it('adds a new sighting when the previous token is wrong', async () => {
    const first = await reportFull(randomSpot());

    const second = await reportFull({
      ...randomSpot(),
      previous: { id: first.sighting.id, token: 'not-the-token' },
    });

    expect(second.moved).toBe(false);
    expect(second.sighting.id).not.toBe(first.sighting.id);
    expect((await listSightings()).map((s) => s.id)).toContain(first.sighting.id);
  });

  it('deletes a sighting with its token', async () => {
    const { sighting, token } = await reportFull(randomSpot());

    await request(app).delete(`/sightings/${sighting.id}`).send({ token }).expect(204);

    expect((await listSightings()).map((s) => s.id)).not.toContain(sighting.id);
  });

  it('refuses to delete a sighting without its token', async () => {
    const { sighting } = await reportFull(randomSpot());

    const res = await request(app)
      .delete(`/sightings/${sighting.id}`)
      .send({ token: 'not-the-token' })
      .expect(404);
    expect(ApiErrorSchema.parse(res.body).error.code).toBe('not_found');
    await request(app).delete(`/sightings/${sighting.id}`).send({}).expect(400);

    expect((await listSightings()).map((s) => s.id)).toContain(sighting.id);
  });

  it('never returns token hashes in the list', async () => {
    const { sighting } = await reportFull(randomSpot());

    const res = await request(app).get('/sightings').expect(200);
    const listed = (res.body as Record<string, unknown>[]).find((s) => s.id === sighting.id);
    expect(Object.keys(listed ?? {}).sort()).toEqual(['createdAt', 'id', 'latitude', 'longitude']);
  });
});
