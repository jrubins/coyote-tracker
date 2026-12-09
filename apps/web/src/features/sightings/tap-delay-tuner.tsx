import { DOUBLE_TAP_MS } from './single-tap';

/** TEMPORARY: a slider for choosing the tap delay on a real phone (see tap-delay.ts). */
export function TapDelayTuner({
  delay,
  onChange,
}: {
  delay: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="bg-background/90 flex items-center gap-3 rounded-xl px-3 py-2 text-sm shadow-lg ring-1 ring-black/5 backdrop-blur-md">
      <span className="shrink-0 font-medium">Tap delay</span>
      <input
        type="range"
        min={50}
        max={500}
        step={25}
        value={delay}
        onChange={(event) => onChange(Number(event.target.value))}
        className="min-w-0 flex-1"
      />
      <span className="w-14 shrink-0 text-right tabular-nums">{delay} ms</span>
      <button
        type="button"
        onClick={() => onChange(DOUBLE_TAP_MS)}
        className="text-muted-foreground shrink-0 underline"
      >
        Reset
      </button>
    </label>
  );
}
