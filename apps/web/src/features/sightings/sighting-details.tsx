import { LoaderCircle, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

interface SightingDetailsProps {
  /** How long ago it was seen, e.g. "5 minutes ago". */
  age: string;
  /** Deletes the sighting; given only for one this browser reported. Rejects with a readable message. */
  onDelete?: () => Promise<unknown>;
}

/** What a tapped pin shows: when the coyote was seen, and Delete on the reporter's own sightings. */
export function SightingDetails({ age, onDelete }: SightingDetailsProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    if (!onDelete) return;
    setDeleting(true);
    setError(null);
    try {
      await onDelete();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't delete it. Try again.");
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <p className="text-sm font-medium">Coyote seen {age}</p>
      {onDelete ? (
        <>
          <p className="text-muted-foreground text-xs">You reported this</p>
          <Button variant="destructive" size="sm" disabled={deleting} onClick={() => void remove()}>
            {deleting ? (
              <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden />
            ) : (
              <Trash2 aria-hidden />
            )}
            Delete
          </Button>
          {error ? (
            <p role="alert" className="text-destructive text-xs">
              {error}
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
