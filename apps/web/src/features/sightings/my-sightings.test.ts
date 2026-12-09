import { describe, expect, it } from 'vitest';
import { movableSighting, type MySighting } from './my-sightings';

const now = Date.parse('2026-12-09T12:00:00Z');
const minutesAgo = (minutes: number) => new Date(now - minutes * 60_000).toISOString();
const sighting = (id: number, minutes: number): MySighting => ({
  id,
  token: `token-${id}`,
  reportedAt: minutesAgo(minutes),
});

describe('movableSighting', () => {
  it('is the latest sighting while it is under 30 minutes old', () => {
    expect(movableSighting([sighting(1, 50), sighting(2, 10)], now)?.id).toBe(2);
  });

  it('is nothing once the latest sighting is 30 minutes old', () => {
    expect(movableSighting([sighting(1, 30)], now)).toBeUndefined();
  });

  it('is nothing without sightings', () => {
    expect(movableSighting([], now)).toBeUndefined();
  });
});
