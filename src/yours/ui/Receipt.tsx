import { CheckCircle2, CircleSlash, RotateCcw, Trash2, Undo2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { type ChangeView, type Decisions, beforeAfterText, summarize } from '../model/review';
import { BevelCard, CopyButton } from './parts';

export type Outcome = 'saved' | 'rejected' | 'putBack';

interface Props {
  course: string;
  timezone: string;
  views: ChangeView[];
  outcomes: Record<string, Outcome>;
  decisions: Decisions;
  savedAt: Date;
  onPutBack: (id: string) => void;
  onSaveAgain: (id: string) => void;
  onStartOver: () => void;
}

/** What the card becomes once the person saves: a record of what they decided. */
export function Receipt(p: Props) {
  const done = p.views.filter((v) => p.outcomes[v.id]);
  const time = p.savedAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const courseCode = p.course.split(':')[0];
  const record = [
    `${p.course}: changes saved in Bevel at ${time}`,
    ...done.map((v) => `\n[${label(p.outcomes[v.id], v)}]\n${beforeAfterText(v, p.decisions, p.timezone)}`),
  ].join('\n');

  return (
    <BevelCard tone="done">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden />
          <div>
            <h3 className="text-sm font-semibold">Saved to {courseCode} in Bevel · {time}</h3>
            <p className="text-xs text-muted-foreground">Not in Canvas yet. Students see these once the course is sent to Canvas.</p>
          </div>
        </div>
        <CopyButton text={record} label="Copy a record of these changes" />
      </header>
      <ul>
        {done.map((v) => {
          const o = p.outcomes[v.id];
          return (
            <li key={v.id} className="flex items-start gap-3 border-t px-4 py-2.5 first:border-t-0">
              <OutcomeIcon outcome={o} view={v} />
              <div className="min-w-0 flex-1">
                <p className={cn('text-sm font-medium', o !== 'saved' && 'text-muted-foreground')}>
                  {v.type === 'delete' ? `Module “${v.title}”` : v.title}
                  <span className="ml-2 text-xs font-normal text-muted-foreground">{label(o, v)}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {o === 'saved'
                    ? v.type === 'delete'
                      ? `Deleted with the ${v.change.items.length} items in it. This can’t be undone from Bevel.`
                      : summarize(v, p.decisions, p.timezone)
                    : o === 'putBack'
                      ? 'Back to how it was before.'
                      : v.type === 'delete'
                        ? 'Kept. Nothing was deleted.'
                        : 'Nothing changed.'}
                </p>
              </div>
              {o === 'saved' && v.type !== 'delete' && (
                <button type="button" onClick={() => p.onPutBack(v.id)} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                  <Undo2 className="h-3.5 w-3.5" aria-hidden />
                  Put back
                </button>
              )}
              {o === 'putBack' && (
                <button type="button" onClick={() => p.onSaveAgain(v.id)} className="inline-flex items-center gap-1 text-xs text-primary-700 hover:text-primary-900">
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                  Save it again
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <footer className="border-t bg-muted/30 px-4 py-2 text-right">
        <button type="button" onClick={p.onStartOver} className="text-xs text-muted-foreground hover:text-foreground">
          Reset the demo
        </button>
      </footer>
    </BevelCard>
  );
}

function label(o: Outcome, v: ChangeView): string {
  if (o === 'saved') return v.type === 'delete' ? 'Deleted' : 'Saved';
  if (o === 'putBack') return 'Put back';
  return v.type === 'delete' ? 'Kept' : 'Rejected';
}

function OutcomeIcon({ outcome, view }: { outcome: Outcome; view: ChangeView }) {
  const cls = 'mt-0.5 h-4 w-4 flex-shrink-0';
  if (outcome === 'saved' && view.type === 'delete') return <Trash2 className={cn(cls, 'text-red-500')} aria-hidden />;
  if (outcome === 'saved') return <CheckCircle2 className={cn(cls, 'text-emerald-600')} aria-hidden />;
  if (outcome === 'putBack') return <Undo2 className={cn(cls, 'text-muted-foreground')} aria-hidden />;
  return <CircleSlash className={cn(cls, 'text-muted-foreground')} aria-hidden />;
}
