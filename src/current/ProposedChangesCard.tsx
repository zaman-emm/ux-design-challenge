import { Check, ChevronRight, Sparkles, X } from 'lucide-react';
import type { ProposedChange } from '@/data/types';
import { cn } from '@/lib/cn';
import { describeChange, TONE_CLASSES, timeAgo } from './describe';

interface Props {
  changes: ProposedChange[];
  timezone: string;
  proposedAt: string;
  included: Set<string>;
  onToggle: (id: string) => void;
  onOpenReview: (focusId?: string) => void;
  onApply: () => void;
  onDismiss: () => void;
}

/** The agent's proposal card in chat: one row per change, decide here or open review. */
export function ProposedChangesCard({
  changes,
  timezone,
  proposedAt,
  included,
  onToggle,
  onOpenReview,
  onApply,
  onDismiss,
}: Props) {
  const skippedCount = changes.length - included.size;

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <header className="flex items-center justify-between gap-3 border-b bg-muted/30 px-3 py-1.5">
        <div className="flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-primary-500/15 text-primary-600">
            <Sparkles className="h-3 w-3" aria-hidden />
          </span>
          <h3 className="text-sm">
            {changes.length} proposed change{changes.length === 1 ? '' : 's'}
          </h3>
        </div>
        <span className="text-xs text-muted-foreground">{timeAgo(proposedAt)}</span>
      </header>

      <div className="divide-y divide-border/60">
        {changes.map((change) => (
          <ChangeRow
            key={change.id}
            change={change}
            timezone={timezone}
            included={included.has(change.id)}
            onToggle={() => onToggle(change.id)}
            onOpen={() => onOpenReview(change.id)}
          />
        ))}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t bg-muted/20 px-3 py-1.5">
        <p className="text-xs text-muted-foreground">
          {skippedCount > 0
            ? `${skippedCount} skipped · nothing is saved until you apply`
            : 'Nothing is saved until you apply'}
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onDismiss}
            className="inline-flex h-7 items-center rounded-md px-2.5 text-xs text-muted-foreground hover:bg-muted hover:text-red-600"
          >
            <X className="mr-1 h-3.5 w-3.5" aria-hidden />
            Dismiss
          </button>
          <button
            type="button"
            onClick={onApply}
            disabled={included.size === 0}
            className="inline-flex h-7 items-center rounded-md px-2.5 text-xs hover:bg-muted disabled:opacity-50"
          >
            <Check className="mr-1 h-3.5 w-3.5" aria-hidden />
            Apply {included.size}
          </button>
          <button
            type="button"
            onClick={() => onOpenReview()}
            className="inline-flex h-7 items-center rounded-md bg-primary-700 px-2.5 text-xs text-white hover:bg-primary-800"
          >
            Review change{changes.length === 1 ? '' : 's'}
          </button>
        </div>
      </footer>
    </div>
  );
}

function ChangeRow({
  change,
  timezone,
  included,
  onToggle,
  onOpen,
}: {
  change: ProposedChange;
  timezone: string;
  included: boolean;
  onToggle: () => void;
  onOpen: () => void;
}) {
  const d = describeChange(change, timezone);
  const tone = TONE_CLASSES[d.tone];

  return (
    <div className={cn('transition-opacity', !included && 'opacity-55')}>
      <div className="flex items-start gap-2 px-3 py-2">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Review ${d.title}`}
          className="flex min-w-0 flex-1 items-start gap-2 text-left"
        >
          <span
            className={cn(
              'mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md',
              tone.tile,
            )}
          >
            <d.Icon className="h-3.5 w-3.5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline gap-2">
              <span
                className={cn(
                  'min-w-0 flex-1 truncate text-sm font-medium',
                  !included && 'line-through decoration-muted-foreground/50',
                )}
                title={d.title}
              >
                {d.title}
                <ChevronRight
                  className="ml-0.5 inline h-3 w-3 -translate-y-px text-muted-foreground"
                  aria-hidden
                />
              </span>
              {d.facts.length > 0 && (
                <span
                  className={cn(
                    'flex-shrink-0 whitespace-nowrap text-[11px] tabular-nums',
                    d.destructive ? 'text-red-600' : 'text-muted-foreground',
                  )}
                  title={d.facts.join(' · ')}
                >
                  {d.facts.join(' · ')}
                </span>
              )}
            </span>
            <span className="mt-0.5 flex min-w-0 items-baseline gap-1.5">
              <span
                className={cn(
                  'flex-shrink-0 text-[10px] font-semibold uppercase tracking-wide',
                  tone.badge,
                  !included && 'line-through',
                )}
              >
                {d.badge}
              </span>
              {d.context && (
                <span className="min-w-0 truncate text-xs text-muted-foreground">· {d.context}</span>
              )}
            </span>
          </span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={included}
          aria-label={included ? `Included. Click to skip ${d.title}.` : `Skipped. Click to include ${d.title}.`}
          onClick={onToggle}
          className={cn(
            'mt-1 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded border transition-colors',
            included
              ? 'border-blue-500 bg-blue-500 text-white'
              : 'border-muted-foreground/40 bg-background hover:border-muted-foreground',
          )}
        >
          {included && <Check className="h-3 w-3" strokeWidth={3} aria-hidden />}
        </button>
      </div>
    </div>
  );
}
