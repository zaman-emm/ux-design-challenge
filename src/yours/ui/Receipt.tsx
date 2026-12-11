import { AlertTriangle, CheckCircle2, CircleSlash, Download, RotateCcw, Trash2, Undo2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { type ChangeView, type Decisions, beforeAfterText, outOfStep, summarize } from '../model/review';
import { useState } from 'react';
import { BevelCard, BevelMark, CopyButton } from './parts';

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
  onUndoHunk: (hunkId: string) => void;
  onStartOver: () => void;
}

/** What the card becomes once the person saves: a record of what they decided. */
export function Receipt(p: Props) {
  const done = p.views.filter((v) => p.outcomes[v.id]);
  const time = p.savedAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const courseCode = p.course.split(':')[0];
  const record = [
    `${p.course}`,
    `Changes made with Bevel, saved ${p.savedAt.toLocaleDateString('en-US', { dateStyle: 'medium' })} at ${time}. Not yet sent to Canvas.`,
    ...done.map((v) => `\n[${label(p.outcomes[v.id], v)}] ${beforeAfterText(v, p.decisions, p.timezone)}`),
  ].join('\n');
  const isOff = (id: string) => p.outcomes[id] !== undefined && p.outcomes[id] !== 'saved';

  return (
    <BevelCard tone="done">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b py-3 pr-4 pl-6">
        <div className="flex items-center gap-2.5">
          <BevelMark className="h-5 w-5 text-emerald-700" />
          <div>
            <h3 className="text-sm font-semibold">
              Saved in Bevel at {time}
              <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
                Not in Canvas yet
              </span>
            </h3>
            <p className="text-xs text-neutral-600">
              Here’s what you decided. Students see the saved changes once {courseCode} is sent to Canvas. Until then you
              can put any of them back.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <CopyButton text={record} label="Copy record" />
          <button
            type="button"
            onClick={() => download(`${courseCode} changes ${p.savedAt.toISOString().slice(0, 10)}.txt`, record)}
            className="inline-flex items-center gap-1 text-xs text-neutral-600 hover:text-foreground"
          >
            <Download className="h-3.5 w-3.5" aria-hidden />
            Download record
          </button>
        </div>
      </header>
      <ul>
        {done.map((v) => {
          const o = p.outcomes[v.id];
          const stale = o === 'saved' ? outOfStep(v, p.decisions, isOff) : [];
          return (
            <li key={v.id} className="flex items-start gap-3 border-t px-4 py-2.5 first:border-t-0">
              <OutcomeIcon outcome={o} view={v} />
              <div className="min-w-0 flex-1">
                <p className={cn('text-sm font-medium', o !== 'saved' && 'text-neutral-600')}>
                  {v.type === 'delete' ? `Delete “${v.title}”` : v.title}
                  <span className="ml-2 text-xs font-normal text-neutral-600">{label(o, v)}</span>
                </p>
                <p className="text-xs text-neutral-600">{detail(o, v, p)}</p>
                <RecordDetail text={beforeAfterText(v, p.decisions, p.timezone)} />
                {stale.map((h) => (
                  <p key={h.hunk.id} className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-medium text-red-700">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                    This still says “{h.hunk.after}”, which no longer matches.
                    <button type="button" onClick={() => p.onUndoHunk(h.hunk.id)} className="underline underline-offset-2 hover:text-red-900">
                      Put that sentence back too
                    </button>
                  </p>
                ))}
              </div>
              {o === 'saved' && (
                <button type="button" onClick={() => p.onPutBack(v.id)} className="inline-flex items-center gap-1 text-xs text-neutral-600 hover:text-foreground">
                  <Undo2 className="h-3.5 w-3.5" aria-hidden />
                  {v.type === 'delete' ? 'Keep the module after all' : 'Put back'}
                </button>
              )}
              {o === 'putBack' && (
                <button type="button" onClick={() => p.onSaveAgain(v.id)} className="inline-flex items-center gap-1 text-xs text-primary-700 hover:text-primary-900">
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                  {v.type === 'delete' ? 'Delete it again' : 'Save it again'}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <footer className="border-t bg-muted/30 px-4 py-2 text-right">
        <button type="button" onClick={p.onStartOver} className="text-xs text-neutral-500 hover:text-foreground">
          Start this review over (prototype only)
        </button>
      </footer>
    </BevelCard>
  );
}

function detail(o: Outcome, v: ChangeView, p: Props): string {
  if (o === 'saved') {
    if (v.type === 'delete')
      return `Marked for deletion with the ${v.change.items.length} items in it. It’s removed when the course is sent to Canvas, and can’t be undone after that.`;
    return summarize(v, p.decisions, p.timezone);
  }
  if (o === 'putBack') return v.type === 'delete' ? 'Kept. Nothing will be deleted.' : 'Back to how it was. Nothing changes.';
  return v.type === 'delete' ? 'You kept it. Nothing will be deleted.' : 'You rejected this. Nothing changes.';
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function label(o: Outcome, v: ChangeView): string {
  if (o === 'saved') return v.type === 'delete' ? 'Marked for deletion' : 'Saved';
  if (o === 'putBack') return 'Put back';
  return v.type === 'delete' ? 'Kept' : 'Rejected';
}

function OutcomeIcon({ outcome, view }: { outcome: Outcome; view: ChangeView }) {
  const cls = 'mt-0.5 h-4 w-4 flex-shrink-0';
  if (outcome === 'saved' && view.type === 'delete') return <Trash2 className={cn(cls, 'text-red-500')} aria-hidden />;
  if (outcome === 'saved') return <CheckCircle2 className={cn(cls, 'text-emerald-600')} aria-hidden />;
  if (outcome === 'putBack') return <Undo2 className={cn(cls, 'text-neutral-500')} aria-hidden />;
  return <CircleSlash className={cn(cls, 'text-neutral-500')} aria-hidden />;
}

/** The before and after for one line of the receipt, on request. */
function RecordDetail({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="mt-0.5 text-xs text-primary-700 hover:text-primary-900">
        {open ? 'Hide before and after' : 'Show before and after'}
      </button>
      {open && (
        <pre className="mt-1.5 rounded-md bg-muted/60 px-3 py-2 font-sans text-xs leading-relaxed whitespace-pre-wrap text-neutral-700">
          {text.split('\n').slice(1).join('\n')}
        </pre>
      )}
    </>
  );
}
