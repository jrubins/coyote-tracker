import { CircleAlert, CircleCheck, LoaderCircle, PawPrint } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

type Status =
  | { state: 'idle' }
  | { state: 'reporting' }
  | { state: 'done' }
  | { state: 'failed'; message: string };

interface ReportButtonProps {
  /** Finds the reporter's location and saves the sighting. Rejects with a readable message. */
  onReport: () => Promise<unknown>;
}

/** The one-tap "I saw a coyote" button, with its result announced to screen readers. */
export function ReportButton({ onReport }: ReportButtonProps) {
  const [status, setStatus] = useState<Status>({ state: 'idle' });

  async function report() {
    setStatus({ state: 'reporting' });
    try {
      await onReport();
      setStatus({ state: 'done' });
    } catch (error) {
      setStatus({
        state: 'failed',
        message: error instanceof Error ? error.message : 'Something went wrong. Try again.',
      });
    }
  }

  const shown = status.state === 'done' || status.state === 'failed';
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <p
        role="status"
        className={
          shown
            ? 'bg-background/90 flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium shadow-lg backdrop-blur-md'
            : 'sr-only'
        }
      >
        {status.state === 'done' ? (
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
      <Button
        className="bg-brand text-brand-foreground hover:bg-brand/90 focus-visible:ring-brand/40 h-16 w-full max-w-sm rounded-full text-lg font-semibold shadow-xl transition-transform active:scale-[0.98] [&_svg:not([class*='size-'])]:size-6"
        disabled={status.state === 'reporting'}
        onClick={() => void report()}
      >
        {status.state === 'reporting' ? (
          <>
            <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden />
            Reporting…
          </>
        ) : (
          <>
            <PawPrint aria-hidden />I saw a coyote
          </>
        )}
      </Button>
    </div>
  );
}
