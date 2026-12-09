import { PawPrint, X } from 'lucide-react';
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
      className="bg-background/90 flex items-center gap-3 rounded-2xl px-4 py-3 shadow-lg ring-1 ring-black/5 backdrop-blur-md"
    >
      <span className="bg-brand text-brand-foreground grid size-9 shrink-0 place-items-center rounded-xl">
        <PawPrint className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-base leading-tight font-semibold">Coyote seen {age}</p>
        {onDelete ? (
          <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
            You reported this
            <span aria-hidden>·</span>
            {/* A quiet text action: deleting is rare, so it shouldn't be the loudest thing here.
                Padding widens the tap target without changing the look. */}
            <button
              type="button"
              disabled={deleting}
              onClick={() => void remove()}
              className="text-destructive -mx-1 rounded px-1 py-1 font-medium hover:underline disabled:opacity-60"
            >
              {deleting ? 'Deleting…' : 'Delete'}
            </button>
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        ) : null}
      </div>
      <Button variant="ghost" size="icon" aria-label="Close" className="-mr-2" onClick={onClose}>
        <X />
      </Button>
    </section>
  );
}
