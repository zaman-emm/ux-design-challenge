import { Trash2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { plural, timezoneName } from '../model/format';
import { type ChangeView, type Choice, type Decisions, saveLabel, tally } from '../model/review';
import { ChangeRow } from './ChangeRow';
import { BevelCard, BevelMark } from './parts';

interface Props {
  title: string;
  course: string;
  timezone: string;
  views: ChangeView[];
  all: ChangeView[];
  decisions: Decisions;
  open: Set<string>;
  /** True once some of the batch has been saved and these are the ones held back. */
  leftover: boolean;
  onToggleOpen: (id: string) => void;
  onChoice: (id: string, c: Choice) => void;
  onKeepHunk: (hunkId: string, kept: boolean) => void;
  onPick: (id: string, field: string, value: unknown) => void;
  onSave: () => void;
  onDismiss: () => void;
}

export function ProposalCard(p: Props) {
  const t = tally(p.views, p.decisions);
  const toSave = t.edits + t.deletes;
  const courseCode = p.course.split(':')[0];
  return (
    <BevelCard>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-gradient-to-b from-primary-50/60 to-transparent px-4 py-3">
        <div className="flex items-center gap-3">
          <BevelMark className="h-5 w-5 text-primary-700" />
          <div>
            <h3 className="text-sm font-semibold">
              {p.leftover ? `Still waiting on you` : p.title}
            </h3>
            <p className="text-xs text-muted-foreground">
              {plural(p.views.length, 'change')} to {courseCode} · Open one to see exactly what changes · Dates in{' '}
              {timezoneName(p.timezone)}
            </p>
          </div>
        </div>
        <Tally approved={t.edits + t.deletes} undecided={t.undecided} rejected={t.skipped} />
      </header>

      <div>
        {p.views.map((view) => (
          <ChangeRow
            key={view.id}
            view={view}
            all={p.all}
            decisions={p.decisions}
            timezone={p.timezone}
            open={p.open.has(view.id)}
            onToggleOpen={() => p.onToggleOpen(view.id)}
            onChoice={(c) => p.onChoice(view.id, c)}
            onKeepHunk={p.onKeepHunk}
            onPick={(field, value) => p.onPick(view.id, field, value)}
          />
        ))}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t bg-muted/40 px-4 py-3">
        <div className="min-w-0 text-xs leading-relaxed text-muted-foreground">
          <p>
            <span className="font-medium text-neutral-800">Saving updates {courseCode} here in Bevel.</span> Nothing
            reaches Canvas or students until the course is sent to Canvas.
          </p>
          <p>{afterSaveLine(t)}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={p.onDismiss}
            className="h-8 rounded-md px-3 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            Dismiss all
          </button>
          <button
            type="button"
            disabled={toSave === 0}
            onClick={p.onSave}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-md px-3.5 text-xs font-semibold text-white shadow-sm transition-colors disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:shadow-none',
              t.deletes > 0 ? 'bg-red-600 hover:bg-red-700' : 'bg-primary-700 hover:bg-primary-800',
            )}
          >
            {t.deletes > 0 && <Trash2 className="h-3.5 w-3.5" aria-hidden />}
            {saveLabel(t.edits, t.deletes)}
          </button>
        </div>
      </footer>
    </BevelCard>
  );
}

function afterSaveLine(t: ReturnType<typeof tally>): string {
  const bits: string[] = [];
  if (t.undecided > 0) bits.push(`${plural(t.undecided, 'change')} you haven’t decided on will wait here`);
  if (t.skipped > 0) bits.push(`${plural(t.skipped, 'rejected change')} will be dropped`);
  if (bits.length === 0) return 'Edits can be put back afterwards.';
  const s = bits.join(', and ');
  return `${s.charAt(0).toUpperCase()}${s.slice(1)}.`;
}

function Tally({ approved, undecided, rejected }: { approved: number; undecided: number; rejected: number }) {
  return (
    <p className="flex items-center gap-3 text-xs" aria-live="polite">
      <span className="inline-flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-primary-600" aria-hidden />
        {approved} approved
      </span>
      {undecided > 0 && (
        <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
          <span className="h-2 w-2 rounded-full border-2 border-amber-500" aria-hidden />
          {undecided} not decided
        </span>
      )}
      {rejected > 0 && (
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <span className="h-2 w-2 rounded-full bg-neutral-300" aria-hidden />
          {rejected} rejected
        </span>
      )}
    </p>
  );
}
