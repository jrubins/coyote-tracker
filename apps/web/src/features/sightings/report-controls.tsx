import { CircleAlert, CircleCheck, LoaderCircle, PawPrint, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

type Status =
  | { state: 'idle' }
  | { state: 'reporting' }
  | { state: 'done' }
  | { state: 'failed'; forPicked: boolean; message: string };

interface ReportControlsProps {
  /** Finds the reporter's location and saves the sighting. Rejects with a readable message. */
  onReport: () => Promise<unknown>;
  /** Whether a spot is picked on the map; the main button then reports that spot. */
  picked: boolean;
  /** Saves a sighting at the picked spot. Rejects with a readable message. */
  onReportPicked: () => Promise<unknown>;
  onCancelPick: () => void;
  /** Whether the map can be tapped (it can't while it's unavailable). Shows a hint. */
  canPick: boolean;
}

const mainButton =
  "bg-brand text-brand-foreground hover:bg-brand/90 focus-visible:ring-brand/40 h-16 min-w-0 flex-1 rounded-full text-lg font-semibold shadow-xl transition-transform active:scale-[0.98] [&_svg:not([class*='size-'])]:size-6";

/**
 * How a sighting gets reported: the one-tap "I see a coyote" button (the reporter's location),
 * or, once a spot is picked on the map, "Report a coyote here". The result is announced to
 * screen readers.
 */
export function ReportControls({
  onReport,
  picked,
  onReportPicked,
  onCancelPick,
  canPick,
}: ReportControlsProps) {
  const [status, setStatus] = useState<Status>({ state: 'idle' });

  async function run(save: () => Promise<unknown>) {
    const forPicked = picked;
    setStatus({ state: 'reporting' });
    try {
      await save();
      setStatus({ state: 'done' });
    } catch (error) {
      setStatus({
        state: 'failed',
        forPicked,
        message: error instanceof Error ? error.message : 'Something went wrong. Try again.',
      });
    }
  }

  const reporting = status.state === 'reporting';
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
            Thanks! Your sighting is on the map.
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
            <Button
              variant="secondary"
              aria-label="Cancel"
              className="bg-background/90 size-16 shrink-0 rounded-full shadow-xl backdrop-blur-md [&_svg:not([class*='size-'])]:size-6"
              disabled={reporting}
              onClick={onCancelPick}
            >
              <X />
            </Button>
            <Button
              className={mainButton}
              disabled={reporting}
              onClick={() => void run(onReportPicked)}
            >
              {reporting ? <Reporting /> : 'Report a coyote here'}
            </Button>
          </>
        ) : (
          <Button className={mainButton} disabled={reporting} onClick={() => void run(onReport)}>
            {reporting ? (
              <Reporting />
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

function Reporting() {
  return (
    <>
      <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden />
      Reporting…
    </>
  );
}
