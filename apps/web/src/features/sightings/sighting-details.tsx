import { LoaderCircle, PawPrint, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

interface SightingDetailsProps {
  /** How long ago it was seen, e.g. "5 minutes ago". */
  age: string;
  onClose: () => void;
  /** Deletes the sighting; given only for one this browser reported. Rejects with a readable message. */
  onDelete?: () => Promise<unknown>;
}

/**
 * The card a tapped pin shows: when the coyote was seen, and Delete on the reporter's own
 * sightings. It floats over the top of the map, so another pin is one tap away.
 */
export function SightingDetails({ age, onClose, onDelete }: SightingDetailsProps) {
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
    <section
      aria-label="Sighting details"
      className="bg-background/90 flex items-start gap-3 rounded-2xl px-4 py-3 shadow-lg ring-1 ring-black/5 backdrop-blur-md"
    >
      <span className="bg-brand text-brand-foreground grid size-9 shrink-0 place-items-center rounded-xl">
        <PawPrint className="size-5" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
        <div>
          <p className="text-base leading-tight font-semibold">Coyote seen {age}</p>
          {onDelete ? <p className="text-muted-foreground text-sm">You reported this</p> : null}
        </div>
        {onDelete ? (
          <>
            <Button
              variant="destructive"
              size="sm"
              disabled={deleting}
              onClick={() => void remove()}
            >
              {deleting ? (
                <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden />
              ) : (
                <Trash2 aria-hidden />
              )}
              Delete
            </Button>
            {error ? (
              <p role="alert" className="text-destructive text-sm">
                {error}
              </p>
            ) : null}
          </>
        ) : null}
      </div>
      <Button variant="ghost" size="icon" aria-label="Close" className="-mr-2" onClick={onClose}>
        <X />
      </Button>
    </section>
  );
}
