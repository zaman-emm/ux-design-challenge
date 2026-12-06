import { Check } from 'lucide-react';
import type { ProposedChange } from '@/data/types';
import { cn } from '@/lib/cn';
import { describeChange, TONE_CLASSES } from '../describe';
import { BodyView } from './BodyView';
import { StructuralPane } from './StructuralPane';
import { TypedDetails } from './TypedDetails';

interface Props {
  change: ProposedChange;
  timezone: string;
  included: boolean;
  onToggle: () => void;
  onEdited: () => void;
}

/** The right side of review: one change, with a pane shaped by its kind. */
export function MainPane({ change, timezone, included, onToggle, onEdited }: Props) {
  const d = describeChange(change, timezone);
  const tone = TONE_CLASSES[d.tone];

  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <div className="flex items-start justify-between gap-4 border-b px-5 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                tone.chip,
              )}
            >
              <d.Icon className="h-3 w-3" aria-hidden />
              {d.badge}
            </span>
            <h2 className="truncate text-base font-medium" title={d.title}>
              {d.title}
            </h2>
          </div>
          {d.context && <div className="mt-0.5 truncate text-xs text-muted-foreground">{d.context}</div>}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={included}
          onClick={onToggle}
          className={cn(
            'inline-flex h-8 items-center gap-2 rounded-md border px-2.5 text-sm transition-colors',
            included
              ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              : 'border-border bg-background text-muted-foreground hover:bg-muted',
          )}
        >
          <span
            className={cn(
              'flex h-4 w-4 items-center justify-center rounded border',
              included ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-muted-foreground/50',
            )}
          >
            {included && <Check className="h-3 w-3" strokeWidth={3} />}
          </span>
          Include this change
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {change.kind === 'update_page' && (
          <BodyView current={change.currentHtml} proposed={change.proposedHtml} onEdited={onEdited} />
        )}
        {(change.kind === 'update_assignment' || change.kind === 'update_discussion') && (
          <>
            <TypedDetails change={change} timezone={timezone} />
            <BodyView current={change.currentBodyHtml} proposed={change.proposedBodyHtml} onEdited={onEdited} />
          </>
        )}
        {change.kind === 'delete_module' && <StructuralPane change={change} />}
      </div>
    </section>
  );
}
