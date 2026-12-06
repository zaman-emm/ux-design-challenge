import { Trash2 } from 'lucide-react';
import type { ModuleDeletion } from '@/data/types';

/** A structural change has nothing to edit: the whole change is the sentence. */
export function StructuralPane({ change }: { change: ModuleDeletion }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-10 text-center">
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Trash2 className="h-4 w-4" aria-hidden />
      </span>
      <p className="text-base font-medium">{change.summary}</p>
      <p className="text-xs text-muted-foreground">
        This changes how the course is organised. There is nothing to edit here. Include it or skip it.
      </p>
    </div>
  );
}
