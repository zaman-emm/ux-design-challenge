import { Trash2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { plural, timezoneName } from '../model/format';
import { type ChangeView, type Choice, type Decisions, type Tally, initialDecisions, listJoin, mismatchesFor, needsALook, notMoving, professorNote, saveLabel, tally } from '../model/review';
import { changedPhrase } from '../model/textDiff';
import { ChangeRow } from './ChangeRow';
import { BevelCard, BevelMark, CopyButton } from './parts';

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
  /** Saved changes the person is adjusting. */
  revising: string[];
  onCancelRevising: () => void;
  onToggleOpen: (id: string) => void;
  onChoice: (id: string, c: Choice) => void;
  onKeepHunk: (hunkId: string, kept: boolean) => void;
  onPick: (id: string, field: string, value: unknown) => void;
  onSave: () => void;
  onDismiss: () => void;
  onKeepOnly: (changeId: string, hunkId: string) => void;
  sourceOn: (changeId: string) => boolean | undefined;
  /** Changes already saved (and not being adjusted): an edit here can put them out of step. */
  saved: ChangeView[];
  /** Bring a saved change back into this card to adjust it. */
  onRevise: (id: string) => void;
}

export function ProposalCard(p: Props) {
  const t = tally(p.views, p.decisions);
  const editing = p.revising.length > 0 && p.revising.length === p.views.length;
  const courseCode = p.course.split(':')[0];
  const off = p.views
    .filter((v) => p.decisions.choice[v.id] !== undefined)
    .flatMap((v) =>
      mismatchesFor(v, p.decisions, p.sourceOn, p.decisions.choice[v.id] === 'approve').map((m) => ({ ...m, view: v })),
    );
  const savedOff = p.saved.flatMap((v) => mismatchesFor(v, p.decisions, p.sourceOn, true).map((m) => ({ ...m, view: v })));
  // Bevel's first read holds until the person decides something; then the line counts what's left.
  const start = initialDecisions(p.views).choice;
  const fresh = p.views.every((v) => p.decisions.choice[v.id] === start[v.id]);
  const canFinish = t.edits + t.deletes + t.skipped + t.kept > 0;
  return (
    <BevelCard>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b py-3 pr-4 pl-6">
        <div className="flex items-center gap-3">
          <BevelMark className="h-5 w-5 text-primary-700" />
          <div>
            <h3 className="text-sm font-semibold">
              {editing ? 'Adjusting what you saved' : p.leftover ? (t.undecided === 0 ? 'Ready to save' : 'Still waiting on you') : p.title}
            </h3>
            <p className="text-xs text-muted-foreground">
              {p.revising.length > 0 ? (
                <>
                  {editing || t.undecided === 0 ? '' : `${plural(t.undecided, 'change')} still to decide. `}
                  {editing ? 'What you saved stands until you save again.' : `Your saved ${listJoin(p.views.filter((v) => p.revising.includes(v.id)).map((v) => v.title))} stands until you save again.`}{' '}
                  <button type="button" onClick={p.onCancelRevising} className="bv-press font-medium text-primary-700 underline underline-offset-2 hover:text-primary-900">
                    Cancel and keep it as saved
                  </button>
                </>
              ) : p.leftover
                ? t.undecided > 0
                  ? `${plural(t.undecided, 'change')} waiting on you.`
                  : 'You’ve decided these. Save when you’re ready.'
                : `${plural(p.views.length, 'change')} to ${courseCode}. ${t.undecided === 0 ? 'You’ve decided each one; nothing is saved until you press Save.' : fresh ? readyLine(p.views) : `${t.undecided} still ${t.undecided === 1 ? 'needs' : 'need'} a look from you.`} Times are ${timezoneName(p.timezone)}.`}
            </p>
          </div>
        </div>
        <TallyLine t={t} />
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
            sourceOn={p.sourceOn}
            revising={p.revising.includes(view.id)}
            onCancelRevising={p.onCancelRevising}
          />
        ))}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t px-4 py-3">
        <div className="min-w-0 flex-1 basis-96 text-xs leading-relaxed text-neutral-600">
          <p>
            <span className="font-semibold text-neutral-900">Saving keeps these in Bevel.</span> Students see nothing until
            you send {courseCode} to Canvas, a separate step.
          </p>
          {!(p.leftover && t.undecided === p.views.length) && <p>{afterSaveLine(p.views, p.decisions)}</p>}
          {savedOff.map((m) => (
            <p key={m.hunk.hunk.id} className="font-medium text-amber-800">
              {m.kind === 'stale'
                ? `Saving this leaves ${m.view.title} saying “${changedPhrase(m.hunk.hunk.before, m.hunk.hunk.after, 'after')}”, but ${notMoving(p.all, p.decisions, m.sourceId, p.timezone)}.`
                : `${m.view.title} still says “${changedPhrase(m.hunk.hunk.before, m.hunk.hunk.after, 'before')}”, which this changes.`}{' '}
              <button type="button" onClick={() => p.onRevise(m.view.id)} className="underline underline-offset-2 hover:text-amber-950">
                Adjust {m.view.title} too
              </button>
            </p>
          ))}
          {off.map((m) => {
            const source = p.all.find((v) => v.id === m.sourceId)?.title ?? 'another change';
            if (!m.whole)
              return (
                <p key={m.hunk.hunk.id} className="font-medium text-amber-800">
                  1 sentence on {m.view.title} is out of step with {source}.{' '}
                  <button
                    type="button"
                    onClick={() => !p.open.has(m.view.id) && p.onToggleOpen(m.view.id)}
                    className="underline underline-offset-2 hover:text-amber-950"
                  >
                    {p.open.has(m.view.id) ? 'It’s marked above' : 'Show it'}
                  </button>
                </p>
              );
            return (
              <p key={m.hunk.hunk.id} className="font-medium text-amber-800">
                {m.kind === 'stale'
                  ? `${m.view.title} would say “${changedPhrase(m.hunk.hunk.before, m.hunk.hunk.after, 'after')}”, but ${notMoving(p.all, p.decisions, m.sourceId, p.timezone)}.`
                  : `${m.view.title} would still say “${changedPhrase(m.hunk.hunk.before, m.hunk.hunk.after, 'before')}”, but ${source} is changing.`}{' '}
                <button
                  type="button"
                  onClick={() =>
                    m.whole ? p.onKeepOnly(m.view.id, m.hunk.hunk.id) : p.onKeepHunk(m.hunk.hunk.id, m.kind === 'missing')
                  }
                  className="underline underline-offset-2 hover:text-amber-950"
                >
                  {m.kind === 'stale' ? 'Leave that sentence as is' : m.whole ? `Approve only that sentence on ${m.view.title}` : 'Update that sentence too'}
                </button>
              </p>
            );
          })}
        </div>
        <div className="ml-auto flex flex-shrink-0 items-center gap-2">
          <CopyButton
            text={professorNote(p.all.filter((v) => p.views.includes(v) || p.saved.includes(v)), p.decisions, p.course, p.timezone, p.all.filter((v) => !p.views.includes(v) && !p.saved.includes(v)))}
            label="Copy a note for the professor"
            className="mr-1 h-8 rounded-md px-2 hover:bg-muted"
          />
          {t.undecided > 0 && (
          <button
              type="button"
              onClick={p.onDismiss}
              className="bv-press h-8 rounded-md px-3 text-xs text-neutral-600 hover:bg-muted hover:text-foreground"
            >
              {t.undecided < p.views.length ? `Dismiss ${t.undecided} undecided` : p.leftover ? 'Dismiss these' : 'Dismiss all'}
            </button>
          )}
          {/* Save stays in place when there's nothing to save yet, so the footer doesn't jump. */}
          {!canFinish && (
            <span id="bv-save-hint" className="text-xs text-neutral-600">
              {p.views.length === 1 && p.views[0].type === 'delete'
                ? 'Choose Delete or Don’t delete first'
                : p.views.length === 1
                  ? `Approve or reject ${p.views[0].title} first`
                  : 'Decide on a change first'}
            </span>
          )}
          <button
            type="button"
            onClick={p.onSave}
            disabled={!canFinish}
            aria-describedby={canFinish ? undefined : 'bv-save-hint'}
            className={cn(
              'bv-press inline-flex h-8 items-center gap-1.5 rounded-md px-3.5 text-xs font-semibold disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-500',
              t.edits > 0 || t.deletes > 0 || !canFinish
                ? 'bg-primary-700 text-white hover:bg-primary-800'
                : 'bg-neutral-800 text-white hover:bg-neutral-900',
            )}
          >
            {t.deletes > 0 && <Trash2 className="h-3.5 w-3.5 text-red-200" aria-hidden />}
            {canFinish ? saveLabel(t) : 'Save'}
          </button>
        </div>
      </footer>
    </BevelCard>
  );
}

/** Bevel's own read of the batch: what it's sure of, and what it needs from you. */
function readyLine(views: ChangeView[]): string {
  const needs = views.filter((v) => needsALook(v).length > 0).length;
  const ready = views.length - needs;
  if (needs === 0) return 'Nothing here needs a second look from you.';
  if (ready === 0) return `All ${views.length} need a look from you.`;
  return `${ready} ${ready === 1 ? 'is' : 'are'} straight from your request; ${needs} need${needs === 1 ? 's' : ''} a look from you.`;
}

function afterSaveLine(views: ChangeView[], d: Decisions): string {
  const named = (pred: (v: ChangeView) => boolean) => listJoin(views.filter(pred).map((v) => v.title));
  const waiting = named((v) => d.choice[v.id] === undefined);
  const notChanging = named((v) => d.choice[v.id] === 'reject' && v.type !== 'delete');
  const moduleStays = views.find((v) => v.type === 'delete' && d.choice[v.id] === 'reject');
  const bits = [
    waiting && `Waiting here: ${waiting}.`,
    notChanging && `Won’t change: ${notChanging}.`,
    moduleStays && `“${moduleStays.title}” stays.`,
  ].filter(Boolean);
  return bits.length ? bits.join(' ') : 'You can undo any of them afterwards.';
}

/** Counts in the same words the buttons use. */
function TallyLine({ t }: { t: Tally }) {
  const items: { n: number; label: string; dot: string; text?: string }[] = [
    { n: t.edits, label: 'to save', dot: 'bg-primary-600' },
    { n: t.deletes, label: 'to delete', dot: 'bg-red-600' },
    { n: t.undecided, label: 'not decided', dot: 'border-2 border-amber-500', text: 'font-medium text-amber-800' },
    { n: t.skipped, label: 'rejected', dot: 'bg-neutral-400', text: 'text-neutral-600' },
    { n: t.kept, label: 'not deleted', dot: 'bg-neutral-400', text: 'text-neutral-600' },
  ];
  return (
    <p className="flex items-center gap-3 text-xs" aria-live="polite">
      {items
        .filter((i) => i.n > 0)
        .map((i) => (
          <span key={i.label} className={cn('inline-flex items-center gap-1.5', i.text)}>
            <span className={cn('h-2 w-2 rounded-full', i.dot)} aria-hidden />
            <span key={i.n} className="bv-count">{i.n}</span> {i.label}
          </span>
        ))}
    </p>
  );
}
