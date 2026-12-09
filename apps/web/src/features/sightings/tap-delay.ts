import { useState } from 'react';
import { DOUBLE_TAP_MS } from './single-tap';

// TEMPORARY: lets the tap delay be tried out on a real phone. Open the site with ?tapdelay in
// the URL to show a slider; everyone else gets DOUBLE_TAP_MS. Remove once a value is chosen.

const STORAGE_KEY = 'coyote-tracker:tap-delay-ms';

function storedDelay() {
  const stored = Number(localStorage.getItem(STORAGE_KEY));
  return Number.isFinite(stored) && stored > 0 ? stored : DOUBLE_TAP_MS;
}

/** The tap delay to use, and whether to show the tuner (only with ?tapdelay in the URL). */
export function useTapDelay() {
  const [tuning] = useState(() => new URLSearchParams(window.location.search).has('tapdelay'));
  const [delay, setDelay] = useState(() => (tuning ? storedDelay() : DOUBLE_TAP_MS));

  function change(value: number) {
    setDelay(value);
    localStorage.setItem(STORAGE_KEY, String(value));
  }

  return { delay, tuning, change };
}
