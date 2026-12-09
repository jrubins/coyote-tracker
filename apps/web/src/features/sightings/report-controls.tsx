import { CircleAlert, CircleCheck, LoaderCircle, PawPrint, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

type Status =
  | { state: 'idle' }
  | { state: 'locating' }
  | { state: 'reporting' }
  | { state: 'done'; moved: boolean }
  | { state: 'failed'; forPicked: boolean; message: string };

interface ReportControlsProps {
  /**
   * Finds the reporter's location and picks it, ready to confirm. Rejects with a readable
   * message.
   */
  onLocate: () => Promise<unknown>;
  /** Whether a spot is picked (tapped on the map, or the reporter's location), awaiting confirmation. */
  picked: boolean;
  /** Whether confirming moves the reporter's recent sighting rather than adding one. */
  moving: boolean;
  /** Saves a sighting at the picked spot. Rejects with a readable message. */
  onReportPicked: () => Promise<unknown>;
  onCancelPick: () => void;
  /** Whether the map can be tapped (it can't while it's unavailable). Shows a hint. */
  canPick: boolean;
}

const mainButton =
  "bg-brand text-brand-foreground hover:bg-brand/90 focus-visible:ring-brand/40 h-16 min-w-0 flex-1 rounded-full text-lg font-semibold shadow-xl transition-transform active:scale-[0.98] [&_svg:not([class*='size-'])]:size-6";

const readable = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Try again.';

/**
 * How a sighting gets reported. "I see a coyote" picks the reporter's location, or they tap
 * the map; either way the spot shows on the map and "Report a coyote here" confirms it, so a
 * stray tap reports nothing. A report soon after the last one moves it instead ("Move my
 * sighting here"). The result is announced to screen readers.
 */
export function ReportControls({
  onLocate,
  picked,
  moving,
  onReportPicked,
  onCancelPick,
  canPick,
}: ReportControlsProps) {
  const [status, setStatus] = useState<Status>({ state: 'idle' });

  async function locate() {
    setStatus({ state: 'locating' });
    try {
      await onLocate();
      setStatus({ state: 'idle' });
    } catch (error) {
      setStatus({ state: 'failed', forPicked: false, message: readable(error) });
    }
  }

  async function report() {
    const moved = moving;
    setStatus({ state: 'reporting' });
    try {
      await onReportPicked();
      setStatus({ state: 'done', moved });
    } catch (error) {
      setStatus({ state: 'failed', forPicked: true, message: readable(error) });
    }
  }

  const reporting = status.state === 'reporting';
  const locating = status.state === 'locating';
  // "Thanks!" hides while a new spot is picked (a reported spot is cleared, so it shows after
  // either kind of report). An error shows only in the mode it happened in.
  const shown =
    (status.state === 'done' && !picked) ||
    (status.state === 'failed' && status.forPicked === picked);
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-3">
      <p
        role="status"
        className={
          shown
            ? 'bg-background/90 flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium shadow-lg backdrop-blur-md'
            : 'sr-only'
        }
      >
        {!shown ? null : status.state === 'done' ? (
          <>
            <CircleCheck className="text-brand size-4" aria-hidden />
            {status.moved
              ? 'Thanks! Your sighting moved here.'
              : 'Thanks! Your sighting is on the map.'}
          </>
        ) : status.state === 'failed' ? (
          <>
            <CircleAlert className="text-destructive size-4" aria-hidden />
            {status.message}
          </>
        ) : null}
      </p>
      <div className="flex w-full items-center gap-3">
        {picked ? (
          <>
            {/* Keys stop React reusing one button as another, which would animate between them. */}
            <Button
              key="cancel"
              variant="secondary"
              aria-label="Cancel"
              className="bg-background/90 size-16 shrink-0 rounded-full shadow-xl backdrop-blur-md [&_svg:not([class*='size-'])]:size-6"
              disabled={reporting}
              onClick={onCancelPick}
            >
              <X />
            </Button>
            <Button
              key="confirm"
              className={mainButton}
              disabled={reporting}
              onClick={() => void report()}
            >
              {reporting ? (
                <Busy label="Reporting…" />
              ) : moving ? (
                <span className="flex flex-col items-start leading-tight">
                  Move my sighting here
                  <span className="text-xs font-medium">You reported one in the last 30 min</span>
                </span>
              ) : (
                'Report a coyote here'
              )}
            </Button>
          </>
        ) : (
          <Button
            key="locate"
            className={mainButton}
            disabled={locating}
            onClick={() => void locate()}
          >
            {locating ? (
              <Busy label="Finding you…" />
            ) : (
              <>
                <PawPrint aria-hidden />
                {/* Says where the report goes, so people who saw one earlier tap the map instead. */}
                <span className="flex flex-col items-start leading-tight">
                  I see a coyote
                  <span className="text-xs font-medium">Pins it at your location</span>
                </span>
              </>
            )}
          </Button>
        )}
      </div>
      {canPick && !picked ? (
        <p className="bg-background/85 rounded-full px-3 py-1 text-xs font-medium shadow-md backdrop-blur-md">
          or tap the map where you saw it
        </p>
      ) : null}
    </div>
  );
}

function Busy({ label }: { label: string }) {
  return (
    <>
      <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden />
      {label}
    </>
  );
}
