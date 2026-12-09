import { describe, expect, it } from 'vitest';
import { roundCoordinate } from './sightings.ts';

describe('roundCoordinate', () => {
  it('rounds to three decimal places', () => {
    expect(roundCoordinate(1.23456)).toBe(1.235);
    expect(roundCoordinate(-0.0004)).toBe(-0);
  });
});
