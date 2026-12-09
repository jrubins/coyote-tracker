import { describe, expect, it } from 'vitest';
import { roundCoordinate } from './sightings.ts';

describe('roundCoordinate', () => {
  it('rounds to the nearest 0.0005 degrees (about 50 m)', () => {
    expect(roundCoordinate(1.23456)).toBe(1.2345);
    expect(roundCoordinate(1.23476)).toBe(1.235);
    expect(roundCoordinate(0.00026)).toBe(0.0005);
    expect(roundCoordinate(-0.0002)).toBe(-0);
  });
});
