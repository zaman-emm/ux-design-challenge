import {
  AlertTriangle,
  CalendarClock,
  ChevronDown,
  ClipboardList,
  CornerDownRight,
  Eye,
  FileText,
  Link2,
  Check,
  ListChecks,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { type ReactNode, useId } from 'react';
import { cn } from '@/lib/cn';
import { formatDayLong, formatDue } from '../model/format';
import {
  type ChangeView,
  type Choice,
  type DeleteView,
  type Decisions,
  type HunkView,
  type PageView,
  type SettingsView,
  beforeAfterText,
  effectiveSettings,
  keptHunks,
  needsALook,
  mismatchesFor,
  notMoving,
  openChecks,
  type Mismatch,
  settingLeft,
  leftSettings,
  leavesNothing,
  listJoin,
  staysAs,
  summarize,
} from '../model/review';
import { CopyButton, DecisionControl, Flag, KeepToggle, Note, Suggestion } from './parts';
import { WholePage } from './WholePage';

export interface RowProps {
  view: ChangeView;
  all: ChangeView[];
  decisions: Decisions;
  timezone: string;
  open: boolean;
  onToggleOpen: () => void;
  onChoice: (c: Choice) => void;
  onKeepHunk: (hunkId: string, kept: boolean) => void;
  onPick: (field: string, value: unknown) => void;
  /** Is another change going ahead? Undefined while undecided. */
  sourceOn: (changeId: string) => boolean | undefined;
  /** Already saved, and being adjusted: what's saved stands until the next save. */
  revising?: boolean;
  onCancelRevising?: () => void;
}

const ICONS = { Assignment: ClipboardList, Discussion: MessagesSquare };

export function ChangeRow(props: RowProps) {
  const { view, decisions, timezone, open, onToggleOpen, onChoice } = props;
  const choice = decisions.choice[view.id];
  const rejected = choice === 'reject';
  const isDelete = view.type === 'delete';
  const Icon = view.type === 'settings' ? ICONS[view.noun] : view.type === 'page' ? FileText : Trash2;
  const kindLabel =
    view.type === 'settings' ? `${view.noun} settings` : view.type === 'page' ? 'Page text' : 'Module';
  const uid = useId();

  return (
    <section
      data-change={view.id}
      aria-labelledby={`${uid}-title`}
      className={cn('border-t transition-colors duration-200 first:border-t-0', isDelete && choice === 'approve' && 'bg-red-50/50', rejected && 'bg-neutral-50/80')}
    >
      <div className="flex items-start gap-3 px-4 py-3">
        <span
          className={cn(
            'mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg',
            isDelete ? (choice === 'approve' ? 'bg-red-100 text-red-600' : 'bg-neutral-100 text-neutral-600') : 'bg-primary-50 text-primary-700',
            rejected && 'bg-neutral-100 text-neutral-400',
          )}
        >
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onToggleOpen}
            aria-expanded={open}
            aria-controls={`${uid}-detail`}
            aria-describedby={`${uid}-summary`}
            className="group inline-flex max-w-full items-baseline gap-x-2 rounded text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
          >
            <span
              id={`${uid}-title`}
              className={cn('text-sm font-semibold group-hover:underline group-hover:decoration-neutral-300 group-hover:underline-offset-2', rejected && 'text-muted-foreground')}
            >
              {view.type === 'delete' ? `Delete “${view.title}”` : view.title}
            </span>
            <span className="text-xs text-muted-foreground">{kindLabel}</span>
            <span className="inline-flex items-center gap-0.5 self-center text-xs text-primary-700">
              {open ? 'Hide' : 'Details'}
              <ChevronDown className={cn('bv-chevron h-3.5 w-3.5', open && 'rotate-180')} aria-hidden />
            </span>
          </button>
          <p id={`${uid}-summary`} className={cn('mt-0.5 text-[13px] leading-snug', rejected ? 'text-muted-foreground' : 'text-neutral-700')}>
            <span>{rejected ? staysAs(view, decisions, timezone) : summarize(view, decisions, timezone)}</span>
          </p>
          {!rejected && <RowFlags {...props} />}
        </div>
        <div className="flex-shrink-0 pt-0.5">
          <DecisionControl
            title={view.title}
            value={choice}
            onChange={onChoice}
            held={!!decisions.held?.[view.id] && !decisions.armed[view.id]}
            danger={isDelete}
            labels={isDelete ? { approve: 'Delete', reject: 'Don’t delete' } : { approve: 'Approve', reject: 'Reject' }}
            waiting={decisions.armed[view.id] ? openChecks(view, decisions).length : 0}
            noHold={props.revising}
          />
        </div>
      </div>

      {open && (
        <div id={`${uid}-detail`} className="bv-reveal pr-4 pb-4 pl-[3.75rem]">
          {view.clause && <Asked clause={view.clause} />}
          {view.type === 'settings' && <SettingsDetail {...props} view={view} />}
          {view.type === 'page' && <PageDetail {...props} view={view} />}
          {view.type === 'delete' && <DeleteDetail {...props} view={view} />}
          <div className="mt-3 flex items-center justify-between gap-4">
            {/* What stays the same rides on this last line, so an open row holds three blocks. */}
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {view.type === 'settings' && view.published && (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden />
                  Visible to students once it’s in Canvas
                </>
              )}
              {view.type === 'settings' && view.hunks.length === 0 && (
                <>
                  {view.published ? ' · ' : ''}
                  The {view.noun === 'Assignment' ? 'instructions stay' : 'discussion prompt stays'} the same
                </>
              )}
              {view.type === 'page' && view.body.sameStructure && (
                <>
                  <ListChecks className="h-3.5 w-3.5" aria-hidden />
                  Headings, lists and links stay the same
                </>
              )}
            </p>
            <CopyButton
              text={beforeAfterText(view, decisions, timezone, true, decisions.choice[view.id] !== undefined)}
              label={view.type === 'delete' ? 'Copy what’s deleted' : 'Copy before and after for faculty'}
            />
          </div>
        </div>
      )}
    </section>
  );
}

/** Flags under the summary: why this one wants a look, before anything is opened. */
function RowFlags({ view, all, decisions, timezone, sourceOn, revising, onCancelRevising, open, onToggleOpen }: RowProps) {
  const go = open ? undefined : onToggleOpen;
  const flags: ReactNode[] = [];
  const undecided = decisions.choice[view.id] === undefined;
  if (view.type === 'settings' && view.interpretation) {
    const picked = decisions.picks[view.id]?.[view.interpretation.field];
    flags.push(
      typeof picked === 'string' ? (
        <Flag key="guess" tone="slate">
          <CalendarClock className="h-3 w-3" aria-hidden />
          Due date confirmed: {formatDue(picked, timezone)}
        </Flag>
      ) : (
        <Flag key="guess" tone="amber" onClick={go}>
          <CalendarClock className="h-3 w-3" aria-hidden />
          Check the due date: I had to guess
        </Flag>
      ),
    );
  }
  if (view.type !== 'delete') {
    const kept = keptHunks(view, decisions);
    const added = kept.filter((h) => h.provenance.kind === 'unasked').length;
    const addedOpen = view.hunks.some((h) => h.provenance.kind === 'unasked' && !decisions.reviewed[h.hunk.id]);
    if (added > 0)
      flags.push(
        !addedOpen ? (
          <Flag key="added" tone="slate">
            <Sparkles className="h-3 w-3" aria-hidden />
            {added === 1 ? 'Using 1 sentence I added' : `Using ${added} sentences I added`}
          </Flag>
        ) : (
          <Flag key="added" tone="amber" onClick={go}>
            <Sparkles className="h-3 w-3" aria-hidden />
            {added === 1 ? 'Check 1 sentence I added' : `Check ${added} sentences I added`}
          </Flag>
        ),
      );
    const off = mismatchesFor(view, decisions, sourceOn);
    if (off.length > 0)
      flags.push(
        <Flag key="stale" tone="amber" onClick={go}>
          <AlertTriangle className="h-3 w-3" aria-hidden />
          {off.length === 1 ? '1 sentence out of step' : `${off.length} sentences out of step`} with{' '}
          {all.find((v) => v.id === off[0].sourceId)?.title ?? 'another change'}
        </Flag>,
      );
  }
  if (view.type === 'delete')
    flags.push(
      <Flag key="perm" tone="red">
        <AlertTriangle className="h-3 w-3" aria-hidden />
        Permanent once sent to Canvas
      </Flag>,
    );
  const left = leftSettings(view, decisions, timezone);
  if (decisions.choice[view.id] === 'approve' && leavesNothing(view, decisions))
    flags.push(
      <Flag key="empty" tone="amber">
        You’ve left everything as is, so saving changes nothing here
      </Flag>,
    );
  else if (left.length > 0 && decisions.choice[view.id] === 'approve')
    flags.push(
      <Flag key="left" tone="slate">
        Approved, with {listJoin(left.map((l) => `${l.label.toLowerCase()} left at ${l.before}`))}
      </Flag>,
    );
  else if (!revising && flags.length === 0 && view.type !== 'delete' && needsALook(view).length === 0 && decisions.choice[view.id] === 'approve') {
    // Say plainly what's in it beyond the request, so "approved" doesn't overstate.
    const follows = view.hunks.some((h) => h.provenance.kind === 'follows' && !decisions.undone[h.hunk.id]);
    const what = view.type === 'settings' && view.noun === 'Assignment' ? 'instructions' : view.type === 'settings' ? 'prompt' : 'wording';
    flags.push(
      <Flag key="ready" tone="slate">
        <Check className="h-3 w-3" aria-hidden />
        {follows ? `What you asked, with the ${what} reworded to match, so I’ve approved it.` : 'What you asked, so I’ve approved it.'} Nothing is saved until you press Save.
      </Flag>,
    );
  }
  if (revising)
    // Cancel sits here too, since adjusting scrolls the card's header out of view.
    flags.push(
      <Flag key="revising" tone="slate">
        <Check className="h-3 w-3" aria-hidden />
        Saved. What you change here replaces it when you save again.
        <button type="button" onClick={onCancelRevising} className="bv-press ml-1 font-medium text-primary-700 underline underline-offset-2 hover:text-primary-900">
          Cancel
        </button>
      </Flag>,
    );
  if (flags.length === 0) return null;
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
      {undecided && view.type !== 'delete' && needsALook(view, decisions).length > 0 && (
        <span className="text-xs font-medium text-amber-800">
          {decisions.armed[view.id] ? 'Answer this and I’ll approve it:' : 'Waiting on you:'}
        </span>
      )}
      {flags}
    </div>
  );
}

function Asked({ clause }: { clause: string }) {
  return (
    <figure className="mb-3 border-l-2 border-primary-300 pl-3">
      <figcaption className="text-xs font-medium text-primary-700">You asked</figcaption>
      <blockquote className="text-[13px] text-neutral-600 italic">“{clause}”</blockquote>
    </figure>
  );
}

function SettingsDetail({ view, all, decisions, timezone, onKeepHunk, onPick, sourceOn }: RowProps & { view: SettingsView }) {
  const lines = effectiveSettings(view, decisions, timezone);
  const proposed = effectiveSettings(view, { ...decisions, picks: {} }, timezone);
  const rejected = decisions.choice[view.id] === 'reject';
  const fieldTo = (f: string) => view.change.fieldChanges.find((c) => c.field === f)?.to;
  const fieldFrom = (f: string) => view.change.fieldChanges.find((c) => c.field === f)?.from;
  return (
    <div className="space-y-3">
      <table className="w-full table-fixed overflow-hidden rounded-lg text-[13px] ring-1 ring-border">
        <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="w-24 px-3 py-1.5 font-medium">Setting</th>
            <th scope="col" className="w-[30%] px-3 py-1.5 font-medium">Now</th>
            <th scope="col" className="px-3 py-1.5 font-medium">{rejected ? 'Stays' : 'After you save'}</th>
            {!rejected && (
              <th scope="col" className="w-44 px-3 py-1.5 text-right font-medium">
                <span className="sr-only">Keep or leave this setting</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {lines.map((s) => {
            const left = settingLeft(view, decisions, s.field);
            const asked = proposed.find((p) => p.field === s.field);
            const own = view.interpretation?.field === s.field;
            // A guess isn't a fact yet: show it muted, marked as a guess, until a date is picked.
            const guess = own && !(s.field in (decisions.picks[view.id] ?? {}));
            return (
              <tr key={s.field} className="border-t">
                <th scope="row" className="px-3 py-2 text-left font-normal text-muted-foreground">{s.label}</th>
                <td className="px-3 py-2 text-neutral-500">{s.before}</td>
                <td className={cn('px-3 py-2 font-medium', (rejected || left) && 'font-normal text-muted-foreground')}>
                  {rejected ? s.before : left ? (
                    <>
                      Stays as it is
                      <span className="ml-2 text-xs">
                        I suggested <s className="decoration-neutral-400">{asked?.after}</s>
                      </span>
                    </>
                  ) : guess ? (
                    <span className="font-normal text-neutral-600 italic">{s.after}?</span>
                  ) : (
                    s.after
                  )}
                  {s.note && !rejected && !left && <span className="ml-2 text-xs font-normal text-muted-foreground">{s.note}</span>}
                </td>
                {!rejected && (
                  <td className="px-3 py-1.5 text-right">
                    {own ? (
                      guess && <span className="text-xs text-amber-800">Pick a date below</span>
                    ) : (
                      <KeepToggle kept={!left} onChange={(k) => onPick(s.field, k ? fieldTo(s.field) : fieldFrom(s.field))} />
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>

      {view.interpretation && <Interpretation view={view} all={all} decisions={decisions} timezone={timezone} onPick={onPick} />}

      {!rejected && settingLeft(view, decisions, 'submission_types') && keptHunks(view, decisions).length > 0 && (
        <Note tone="amber" Icon={AlertTriangle} label="The instructions no longer match.">
          You kept the old way to submit, but the reworded instructions below still describe the new one.{' '}
          <button
            type="button"
            onClick={() => keptHunks(view, decisions).forEach((h) => onKeepHunk(h.hunk.id, false))}
            className="bv-press font-medium underline underline-offset-2"
          >
            Leave the instructions as is too
          </button>
        </Note>
      )}

      {view.hunks.length > 0 ? (
        <Sentences
          heading={view.noun === 'Assignment' ? 'Instructions students read' : 'Prompt students read'}
          view={view}
          all={all}
          decisions={decisions}
          onKeep={onKeepHunk}
          sourceOn={sourceOn}
          timezone={timezone}
        />
      ) : null}

    </div>
  );
}

function Interpretation({
  view,
  all,
  decisions,
  timezone,
  onPick,
}: {
  view: SettingsView;
  all: ChangeView[];
  decisions: Decisions;
  timezone: string;
  onPick: (field: string, value: unknown) => void;
}) {
  const note = view.interpretation;
  if (!note) return null;
  const agentValue = view.change.fieldChanges.find((f) => f.field === note.field)?.to as string;
  const confirmed = note.field in (decisions.picks[view.id] ?? {});
  const approved = decisions.choice[view.id] === 'approve';
  const armed = !!decisions.armed[view.id];
  const picked = (decisions.picks[view.id]?.[note.field] as string | undefined) ?? agentValue;
  const options = [{ value: agentValue, why: note.why, mine: true }, ...note.alternatives.map((a) => ({ ...a, mine: false }))];
  // My guess leans on Lab Report 1's new date. If that date isn't moving, say so.
  const base = all.find((v) => v.id === note.dependsOn);
  const baseStays =
    base?.type === 'settings' && (decisions.choice[base.id] !== 'approve' || settingLeft(base, decisions, 'due_at'))
      ? effectiveSettings(base, decisions, timezone).find((s) => s.field === 'due_at')?.before
      : undefined;
  return (
    <Note
      tone={confirmed ? 'slate' : 'amber'}
      Icon={CalendarClock}
      label={
        !confirmed
          ? `I had to guess what “${note.quote}” means`
          : picked === agentValue
            ? `You confirmed my guess: ${formatDue(picked, timezone)}${approved ? ', approved' : ''}`
            : `You picked ${formatDue(picked, timezone)}${approved ? ', approved' : ''}. My guess was ${formatDayLong(agentValue, timezone)}.`
      }
    >
      <p>
        {confirmed
          ? 'You can still change it:'
          : `I went with ${formatDayLong(agentValue, timezone)}, ${note.why}. ${armed ? 'Pick the one the professor meant and I’ll approve this:' : 'Pick the one the professor meant:'}`}
      </p>
      {baseStays && (
        <p className="mt-1 font-medium">
          {base!.title}’s due date isn’t moving for now (it stays {baseStays}), so the earlier Wednesday may fit better.
        </p>
      )}
      <div
        className="mt-2 flex flex-wrap gap-2"
        role="radiogroup"
        aria-label="Due date for the discussion"
        onKeyDown={(e) => {
          const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
          if (!step) return;
          e.preventDefault();
          // Like the Approve / Not yet / Reject control: arrows only move focus. Confirming a
          // date can approve the change, so it takes a deliberate Space, Enter or click.
          const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
          const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
          buttons[Math.min(Math.max(at + step, 0), buttons.length - 1)]?.focus();
        }}
      >
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            tabIndex={(confirmed ? picked === o.value : o.mine) ? 0 : -1}
            aria-checked={confirmed && picked === o.value}
            onClick={() => onPick(note.field, o.value)}
            className={cn(
              'bv-press rounded-lg border px-2.5 py-1.5 text-left focus-visible:outline-2 focus-visible:outline-primary-500',
              confirmed && picked === o.value
                ? 'border-primary-600 bg-primary-50 ring-1 ring-primary-600'
                : confirmed
                  ? 'border-border bg-white hover:border-neutral-400'
                  : 'border-amber-300 bg-white hover:border-amber-500',
            )}
          >
            <span className="flex items-center gap-1.5 text-[13px] font-medium text-neutral-900">
              {confirmed && picked === o.value && <Check className="h-3.5 w-3.5 text-primary-700" aria-hidden />}
              {formatDue(o.value, timezone)}
            </span>
            <span className="block text-xs text-neutral-600">
              {o.mine ? `My guess: ${o.why}` : o.why.charAt(0).toUpperCase() + o.why.slice(1)}
            </span>
          </button>
        ))}
      </div>
    </Note>
  );
}

/** The changed sentences of a body, each with where it came from and keep / leave as is. */
function Sentences({
  heading,
  view,
  all,
  decisions,
  onKeep,
  sourceOn,
  timezone,
}: {
  timezone: string;
  sourceOn: RowProps['sourceOn'];
  heading?: string;
  view: SettingsView | PageView;
  all: ChangeView[];
  decisions: Decisions;
  onKeep: (id: string, kept: boolean) => void;
}) {
  const rejected = decisions.choice[view.id] === 'reject';
  const off = new Map(mismatchesFor(view, decisions, sourceOn, !rejected).map((m) => [m.hunk.hunk.id, m]));
  return (
    <div className="overflow-hidden rounded-lg ring-1 ring-border">
      {heading && (
        <p className="bg-muted/50 px-3 py-1.5 text-xs font-medium text-muted-foreground">{heading}</p>
      )}
      <ul className="divide-y bg-white">
        {view.hunks.map((h) => (
          <SentenceRow
            key={h.hunk.id}
            h={h}
            kept={!rejected && !decisions.undone[h.hunk.id]}
            rejected={rejected}
            mismatch={off.get(h.hunk.id)}
            reviewed={!!decisions.reviewed[h.hunk.id]}
            followsTitle={followsTitle(h, all)}
            staleWhy={off.get(h.hunk.id) ? cap(notMoving(all, decisions, off.get(h.hunk.id)!.sourceId, timezone)) : undefined}
            onKeep={(k) => onKeep(h.hunk.id, k)}
          />
        ))}
      </ul>
    </div>
  );
}

function SentenceRow({
  h,
  kept,
  mismatch,
  followsTitle,
  onKeep,
  reviewed,
  rejected,
  staleWhy,
}: {
  staleWhy?: string;
  /** The whole change is turned down: every sentence stays, nothing to choose here. */
  rejected: boolean;
  reviewed: boolean;
  h: HunkView;
  kept: boolean;
  mismatch?: Mismatch;
  followsTitle?: string;
  onKeep: (kept: boolean) => void;
}) {
  return (
    <li className="px-3 py-2.5">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          {h.hunk.section && <p className="text-xs text-muted-foreground">Under “{h.hunk.section}”</p>}
          {kept ? (
            <>
              <p className="text-[14px] leading-relaxed">
                <Suggestion before={h.hunk.before} after={h.hunk.after} />
              </p>
              <Origin h={h} reviewed={reviewed} />
            </>
          ) : (
            <>
              {h.hunk.before && <p className="text-[14px] leading-relaxed">{h.hunk.before}</p>}
              <p className="mt-1 text-xs text-neutral-600">
                {rejected ? 'You rejected this change, so this ' : ''}
                {h.hunk.before ? (rejected ? 'stays as it is. I suggested: ' : 'Stays as it is. I suggested: ') : rejected ? 'isn’t added. I suggested: ' : 'Not added. I suggested: '}
                <del className="decoration-neutral-400">{h.hunk.after}</del>
              </p>
            </>
          )}
          {mismatch && (
            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-medium text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
              {mismatch.kind === 'stale'
                ? `${staleWhy ?? 'The change this goes with isn’t happening'}, so this would be wrong.`
                : `${followsTitle ?? 'The change this goes with'} is changing, so this would be out of date.`}
              {!rejected && (
                <button
                  type="button"
                  onClick={() => onKeep(mismatch.kind === 'missing')}
                  className="underline underline-offset-2 hover:text-amber-950"
                >
                  {mismatch.kind === 'stale' ? 'Leave this sentence as is' : 'Update this sentence too'}
                </button>
              )}
            </p>
          )}
        </div>
        {!rejected && (
          <KeepToggle
            kept={kept}
            onChange={onKeep}
            undecided={h.provenance.kind === 'unasked' && !reviewed}
            labels={h.hunk.before ? undefined : ['Add it', 'Don’t add']}
          />
        )}
      </div>
    </li>
  );
}

function Origin({ h, reviewed }: { h: HunkView; reviewed: boolean }) {
  const p = h.provenance;
  if (p.kind === 'asked')
    return (
      <p className="mt-1 flex items-center gap-1.5 text-xs text-primary-800">
        <CornerDownRight className="h-3.5 w-3.5" aria-hidden />
        From your request
      </p>
    );
  if (p.kind === 'follows')
    return (
      <p className="mt-1 flex items-center gap-1.5 text-xs text-neutral-600">
        <Link2 className="h-3.5 w-3.5" aria-hidden />
        Follows from your request. {p.reason}.
      </p>
    );
  if (reviewed)
    return (
      <p className="mt-1 flex items-center gap-1.5 text-xs text-neutral-600">
        <Sparkles className="h-3.5 w-3.5" aria-hidden />
        I added this, and you chose to keep it.
      </p>
    );
  return (
    <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-amber-800">
      <Sparkles className="h-3.5 w-3.5" aria-hidden />
      I added this; your request didn’t mention it. Add it, or leave the page as it was?
    </p>
  );
}

function followsTitle(h: HunkView, all: ChangeView[]): string | undefined {
  const p = h.provenance;
  return p.kind === 'follows' ? all.find((v) => v.id === p.changeId)?.title : undefined;
}

function PageDetail({ view, all, decisions, onKeepHunk, sourceOn, timezone }: RowProps & { view: PageView }) {
  return (
    <div className="space-y-2">
      <Sentences view={view} all={all} decisions={decisions} onKeep={onKeepHunk} sourceOn={sourceOn} timezone={timezone} />
      <WholePage view={view} decisions={decisions} />
    </div>
  );
}

function DeleteDetail({ view, decisions }: RowProps & { view: DeleteView }) {
  const choice = decisions.choice[view.id];
  const items = view.change.items;
  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-lg bg-white ring-1 ring-red-200">
        <p className="border-b border-red-100 bg-red-50/60 px-3 py-1.5 text-xs font-medium text-red-800">
          Deleted with the module
        </p>
        <ul className="divide-y divide-red-50">
          {items.map((item) => {
            const m = item.title.match(/^(.*?)(\s*\(.*\))?$/);
            return (
              <li key={item.title} className="flex items-center gap-2 px-3 py-1.5 text-[13px]">
                <Trash2 className="h-3.5 w-3.5 text-red-400" aria-hidden />
                <span>
                  {m?.[1]}
                  {m?.[2] && <strong className="font-semibold">{m[2]}</strong>}
                </span>
                <span className="ml-auto text-xs text-muted-foreground capitalize">{item.type}</span>
              </li>
            );
          })}
        </ul>
      </div>
      {view.namesakes.length > 0 && (
        <p className="flex items-start gap-1.5 text-xs text-neutral-700 [&_svg]:text-primary-600">
          <ShieldCheck className="mt-px h-3.5 w-3.5 flex-shrink-0" aria-hidden />
          <span>
            <strong className="font-semibold">Your spring {view.namesakes.join(' and ')} aren’t touched.</strong> They have
            similar names, but they’re in Week 3: Experimental Design and are the ones being updated above.
          </span>
        </p>
      )}
      <p className="flex items-start gap-1.5 text-xs text-red-800">
        <AlertTriangle className="mt-px h-3.5 w-3.5 flex-shrink-0" aria-hidden />
        <span>
          <strong className="font-semibold">Once the course is sent to Canvas, this can’t be undone.</strong> If students
          handed in work to these last term, it goes too.{' '}
          {choice === 'approve'
            ? 'Marked for deletion: it goes when you send the course to Canvas.'
            : choice === 'reject'
              ? 'You chose not to delete it, so it stays.'
              : 'Nothing is deleted unless you choose Delete.'}
        </span>
      </p>
    </div>
  );
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
