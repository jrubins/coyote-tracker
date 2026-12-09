import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSingleTap, DOUBLE_TAP_MS } from './single-tap';

describe('createSingleTap', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('reports a single tap once no second tap follows', () => {
    const onSingleTap = vi.fn<(where: string) => void>();
    const taps = createSingleTap();

    taps.tap(() => onSingleTap('here'));
    vi.advanceTimersByTime(DOUBLE_TAP_MS - 1);
    expect(onSingleTap).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onSingleTap).toHaveBeenCalledExactlyOnceWith('here');
  });

  it('ignores a double-tap', () => {
    const onSingleTap = vi.fn<(where: string) => void>();
    const taps = createSingleTap();

    taps.tap(() => onSingleTap('first'));
    taps.tap(() => onSingleTap('second'));
    taps.cancel();
    vi.advanceTimersByTime(DOUBLE_TAP_MS * 2);
    expect(onSingleTap).not.toHaveBeenCalled();
  });

  it('keeps only the last of two taps in a row', () => {
    const onSingleTap = vi.fn<(where: string) => void>();
    const taps = createSingleTap();

    taps.tap(() => onSingleTap('first'));
    vi.advanceTimersByTime(DOUBLE_TAP_MS - 50);
    taps.tap(() => onSingleTap('second'));
    vi.advanceTimersByTime(DOUBLE_TAP_MS);
    expect(onSingleTap).toHaveBeenCalledExactlyOnceWith('second');
  });
});
