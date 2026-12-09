/** How long to wait for a second tap before a tap drops a pin: chosen by feel on a phone. */
export const DOUBLE_TAP_MS = 200;

/**
 * Turns map taps into deliberate single taps. A tap counts only if no second tap, double-tap
 * or zoom follows within DOUBLE_TAP_MS: Google Maps reports the first tap of a double-tap
 * (which zooms) as an ordinary tap.
 */
export function createSingleTap(delay = DOUBLE_TAP_MS) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  return {
    /** Calls `onSingleTap` once no second tap, double-tap or zoom has followed. */
    tap(onSingleTap: () => void) {
      cancel();
      timer = setTimeout(() => {
        timer = undefined;
        onSingleTap();
      }, delay);
    },
    /** A double-tap, a zoom, or the map going away: the pending tap wasn't a single tap. */
    cancel,
  };
}
