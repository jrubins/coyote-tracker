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

  return (
    <div className="flex flex-col items-center gap-2">
      <p
        role="status"
        className={
          status.state === 'done' || status.state === 'failed'
            ? 'bg-background rounded-md px-3 py-1.5 text-sm shadow'
            : 'sr-only'
        }
      >
        {status.state === 'done'
          ? 'Thanks! Your sighting is on the map.'
          : status.state === 'failed'
            ? status.message
            : ''}
      </p>
      <Button
        size="lg"
        className="h-14 rounded-full px-8 text-base shadow-lg"
        disabled={status.state === 'reporting'}
        onClick={() => void report()}
      >
        {status.state === 'reporting' ? 'Reporting…' : 'I saw a coyote'}
      </Button>
    </div>
  );
}
