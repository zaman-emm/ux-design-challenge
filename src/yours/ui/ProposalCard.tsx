import { type IconType, StateApproved, StateDeleting, StateHeld, StateLeft, StateOpen, StateRejected } from './icons';
import { cn } from '@/lib/cn';
import { useState } from 'react';
import { timezoneName } from '../model/format';
import { type ChangeView, type Choice, type Decisions, guessShaky, leavesNothing, mismatchesFor, professorNote, saveLabel, tally } from '../model/review';
import { ChangeRow } from './ChangeRow';
import { Collapse } from './Collapse';
import { BevelCard, BevelMark, CopyButton } from './parts';
import { ACTION, FLAG, LINE, STATUS, ofDecided, outOfSyncWith } from '../model/copy';
import { bringIntoView } from './scroll';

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
  /** Saved changes being adjusted that don't differ yet from what's saved: nothing to save there. */
  unedited: string[];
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
  // Every change this card has shown, in the agent's order, so one that leaves can fold away.
  const ids = p.views.map((v) => v.id);
  const [initial] = useState(() => new Set(ids));
  const [ever, setEver] = useState(ids);
  if (ids.some((id) => !ever.includes(id))) setEver([...ever, ...ids.filter((id) => !ever.includes(id))]);
  const here = new Set(ids);
  const rows = p.all.filter((v) => ever.includes(v.id));
  const t = tally(p.views.filter((v) => !p.unedited.includes(v.id)), p.decisions);
  const courseCode = p.course.split(':')[0];
  const off = p.views
    .filter((v) => p.decisions.choice[v.id] !== undefined)
    .flatMap((v) =>
      mismatchesFor(v, p.decisions, p.sourceOn, p.decisions.choice[v.id] === 'approve').map((m) => ({ ...m, view: v })),
    );
  // Only what this card's own decisions put out of step; the record already flags the rest.
  const savedOff = p.saved.flatMap((v) =>
    mismatchesFor(v, p.decisions, p.sourceOn, true)
      .filter((m) => p.views.some((x) => x.id === m.sourceId))
      .map((m) => ({ ...m, view: v })),
  );
  const canFinish = t.edits + t.deletes + t.skipped + t.kept > 0;
  const titleOf = (id: string) => p.all.find((v) => v.id === id)?.title ?? '';
  return (
    <BevelCard>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-primary-100 bg-primary-50 px-4 py-3">
        <div className="flex items-start gap-3">
          {/* Same 32px column as the row icons, sitting on the title line, as in the record. */}
          <span className="flex h-5 w-8 flex-shrink-0 items-center justify-center">
            <BevelMark className="h-5 w-5 text-primary-700" />
          </span>
          <div>
            <h3 className="text-sm font-semibold">
              {p.title}
            </h3>
            <p className="text-xs text-muted-foreground">
              {courseCode} · {timezoneName(p.timezone)}
            </p>
          </div>
        </div>
        <Progress views={p.views} all={p.all} decisions={p.decisions} open={p.open} onToggleOpen={p.onToggleOpen} />
      </header>

      <div className="[&>:first-child_section]:border-t-0">
        {rows.map((view) => (
          // A saved change folds out of the card and one brought back folds in, so the rows
          // around it glide instead of jumping.
          <Collapse key={view.id} open={here.has(view.id)} appear={!initial.has(view.id)}>
          <ChangeRow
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
          </Collapse>
        ))}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t px-4 py-3">
        <div className="min-w-0 flex-1 basis-96 text-xs leading-5 text-neutral-600">
          {/* One fixed line; out-of-sync warnings use the same template as the rows. */}
          <p id="bv-save-hint">{canFinish ? LINE.savesWhere : LINE.nothingToSave}</p>
          {canFinish &&
            savedOff.map((m) => (
              <p key={m.hunk.hunk.id} className="font-medium text-amber-800">
                {m.view.title}: {outOfSyncWith(titleOf(m.sourceId))}{' '}
                <button type="button" onClick={() => p.onRevise(m.view.id)} className="underline underline-offset-2 hover:text-amber-950">
                  {ACTION.edit}
                </button>
              </p>
            ))}
          {/* Out-of-sync sentences inside a row are flagged on the row; only fixes that reach across rows show here. */}
          {off
            .filter((m) => m.whole)
            .map((m) => (
              <p key={m.hunk.hunk.id} className="font-medium text-amber-800">
                {m.view.title}: {outOfSyncWith(titleOf(m.sourceId))}{' '}
                <button
                  type="button"
                  onClick={() => (m.kind === 'stale' ? p.onKeepHunk(m.hunk.hunk.id, false) : p.onKeepOnly(m.view.id, m.hunk.hunk.id))}
                  className="underline underline-offset-2 hover:text-amber-950"
                >
                  {m.kind === 'stale' ? ACTION.leave : ACTION.matchToo}
                </button>
              </p>
            ))}
        </div>
        <div className="ml-auto flex flex-shrink-0 items-center gap-1">
          <CopyButton
            text={professorNote(p.all.filter((v) => p.views.includes(v) || p.saved.includes(v)), p.decisions, p.course, p.timezone, p.all.filter((v) => !p.views.includes(v) && !p.saved.includes(v)))}
            label={ACTION.copyNote}
            className="mx-0 h-8 px-3"
          />
          {/* Kept in place (invisible) once nothing is undecided, so Save never slides. */}
          <button
              type="button"
              onClick={p.onDismiss}
              disabled={t.undecided === 0}
              className={cn('bv-press h-8 rounded-lg px-3 text-xs text-neutral-600 hover:bg-muted hover:text-foreground', t.undecided === 0 && 'invisible')}
            >
              {ACTION.dismiss}
            </button>
          <button
            type="button"
            onClick={p.onSave}
            disabled={!canFinish}
            aria-describedby={canFinish ? undefined : 'bv-save-hint'}
            className={cn(
              'bv-press inline-flex h-8 w-48 items-center justify-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-500',
              t.edits > 0 || t.deletes > 0 || !canFinish
                ? 'bg-primary-700 text-white hover:bg-primary-800'
                : 'bg-neutral-800 text-white hover:bg-neutral-900',
            )}
          >
            {saveLabel(t)}
          </button>
        </div>
      </footer>
    </BevelCard>
  );
}



/** Counts in the same words the buttons use. */
type Stand = { Icon: IconType; tone: string; label: string };

/** Where one change stands, as the strip in the header shows it. */
function standing(v: ChangeView, d: Decisions, all: ChangeView[]): Stand {
  const c = d.choice[v.id];
  // Approved, but the date I guessed no longer has its reason: it needs another look.
  if (c === 'approve' && guessShaky(v, all, d)) return { Icon: StateOpen, tone: 'text-amber-600', label: FLAG.outOfSync };
  if (c === 'approve' && v.type === 'delete') return { Icon: StateDeleting, tone: 'text-red-600', label: STATUS.deleting };
  if (c === 'approve' && !leavesNothing(v, d)) return { Icon: StateApproved, tone: 'text-primary-700', label: STATUS.approved };
  // Rejected is red and a kept module is blue, each matching its button.
  if (c === 'reject' && v.type !== 'delete') return { Icon: StateRejected, tone: 'text-red-600', label: STATUS.rejected };
  if (c === 'reject') return { Icon: StateLeft, tone: 'text-primary-600', label: STATUS.kept };
  if (c === 'approve' || c === 'reject') return { Icon: StateLeft, tone: 'text-neutral-400', label: v.type === 'delete' ? STATUS.kept : STATUS.unchanged };
  if (d.held?.[v.id]) return { Icon: StateHeld, tone: 'text-neutral-500', label: STATUS.held };
  return { Icon: StateOpen, tone: 'text-amber-600', label: STATUS.open };
}

/**
 * Progress the way a to-do list shows it: one mark per change, in the same order as the rows,
 * and a count. Each mark jumps to its row, so "3 need you" is never a number to go hunting for.
 */
function Progress({
  views,
  all,
  decisions,
  open,
  onToggleOpen,
}: {
  views: ChangeView[];
  all: ChangeView[];
  decisions: Decisions;
  open: Set<string>;
  onToggleOpen: (id: string) => void;
}) {
  const decided = views.filter((v) => decisions.choice[v.id] !== undefined).length;
  const jump = (id: string) => {
    if (!open.has(id)) onToggleOpen(id);
    window.setTimeout(() => bringIntoView(document.querySelector(`[data-change="${id}"]`)), 40);
  };
  return (
    <div className="flex items-center gap-2">
      {/* After the first tooltip has shown, moving along the marks shows the next one at once. */}
      <ol
        className="flex items-center"
        aria-label="Where each change stands"
        onMouseOver={(e) => {
          const ol = e.currentTarget;
          if (!ol.dataset.warm && !ol.dataset.warming) {
            ol.dataset.warming = '';
            window.setTimeout(() => ol.matches(':hover') && (ol.dataset.warm = ''), 300);
          }
        }}
        onMouseLeave={(e) => {
          delete e.currentTarget.dataset.warm;
          delete e.currentTarget.dataset.warming;
        }}
      >
        {views.map((v) => {
          const s = standing(v, decisions, all);
          return (
            <li key={v.id}>
              <button
                type="button"
                onClick={() => jump(v.id)}
                aria-label={`${v.title}: ${s.label}`}
                className="bv-press group relative flex h-7 w-7 items-center justify-center rounded-lg hover:bg-white"
              >
                {/* Keyed by state, so a new state settles in rather than swapping. */}
                <s.Icon key={s.label} className={cn('bv-pop h-[18px] w-[18px]', s.tone)} aria-hidden />
                {/* Names the change; the icon already says where it stands. */}
                <span className="bv-tip" aria-hidden>
                  {v.title}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {/* Both labels share one cell, so the marks beside them never slide. */}
      <p className="grid text-xs text-neutral-700 tabular-nums" aria-live="polite">
        <span className={cn('col-start-1 row-start-1', decided !== views.length && 'invisible')}>{LINE.allDecided}</span>
        <span className={cn('col-start-1 row-start-1', decided === views.length && 'invisible')}>
          <span className="font-medium text-neutral-900">{decided}</span> {ofDecided(views.length)}
        </span>
      </p>
    </div>
  );
}
