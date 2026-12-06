import { Check, Pencil, SkipForward } from 'lucide-react';
import type { ProposedChange } from '@/data/types';
import { cn } from '@/lib/cn';
import { describeChange, TONE_CLASSES } from '../describe';

interface Props {
  changes: ProposedChange[];
  timezone: string;
  activeId: string;
  included: Set<string>;
  edited: Set<string>;
  onSelect: (id: string) => void;
}

/** Left rail: every change in the batch, with its keep/skip state. */
export function ChangeList({ changes, timezone, activeId, included, edited, onSelect }: Props) {
  return (
    <nav aria-label="Changes to review" className="flex h-full w-72 flex-shrink-0 flex-col border-r bg-muted/20">
      <div className="border-b px-3 py-2">
        <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Changes · {changes.length}
        </h2>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        <div className="flex flex-col gap-1">
          {changes.map((change) => {
            const d = describeChange(change, timezone);
            const tone = TONE_CLASSES[d.tone];
            const active = change.id === activeId;
            const skipped = !included.has(change.id);
            return (
              <button
                key={change.id}
                type="button"
                onClick={() => onSelect(change.id)}
                aria-current={active ? 'true' : undefined}
                className={cn(
                  'flex w-full items-start gap-2 rounded-md border px-2.5 py-2 text-left transition-colors',
                  active ? 'border-foreground/20 bg-muted' : 'border-transparent hover:border-border hover:bg-muted/50',
                  skipped && !active && 'opacity-60',
                )}
              >
                <span className={cn('mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded', tone.tile)}>
                  <d.Icon className="h-3.5 w-3.5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <div className={cn('text-[10px] font-semibold uppercase tracking-wide', tone.badge)}>{d.badge}</div>
                  <div
                    className={cn('truncate text-sm font-medium', skipped && 'line-through decoration-muted-foreground/50')}
                    title={d.title}
                  >
                    {d.title}
                  </div>
                  {d.context && <div className="mt-0.5 truncate text-xs text-muted-foreground">{d.context}</div>}
                  <div className="mt-1.5">
                    <StateBadge skipped={skipped} edited={edited.has(change.id)} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

function StateBadge({ skipped, edited }: { skipped: boolean; edited: boolean }) {
  if (skipped) {
    return (
      <span className="inline-flex h-5 items-center gap-1 rounded-md border bg-muted px-1.5 text-[10px] text-muted-foreground">
        <SkipForward className="h-3 w-3" />
        Skipped
      </span>
    );
  }
  return (
    <span className="inline-flex h-5 items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-1.5 text-[10px] text-emerald-700">
      {edited ? <Pencil className="h-3 w-3" /> : <Check className="h-3 w-3" />}
      {edited ? 'Keep (edited)' : 'Keep'}
    </span>
  );
}
