import { describe, expect, it } from 'vitest';
import { timeAgo } from './time-ago';

const now = new Date('2026-12-09T12:00:00Z');
const before = (ms: number) => new Date(now.getTime() - ms).toISOString();

describe('timeAgo', () => {
  it('says "just now" within the first minute', () => {
    expect(timeAgo(before(30_000), now)).toBe('just now');
  });

  it('counts minutes, hours and days', () => {
    expect(timeAgo(before(5 * 60_000), now)).toBe('5 min ago');
    expect(timeAgo(before(3 * 3_600_000), now)).toBe('3 hr ago');
    expect(timeAgo(before(26 * 3_600_000), now)).toBe('1 day ago');
    expect(timeAgo(before(3 * 86_400_000), now)).toBe('3 days ago');
  });
});
