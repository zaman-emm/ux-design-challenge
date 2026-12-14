import {
  AlertTriangle,
  CalendarClock,
  ChevronDown,
  ClipboardList,
  CornerDownRight,
  FileText,
  Link2,
  Check,
  Pencil,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrashType,
} from './icons';
import { type ReactElement, type ReactNode, useId } from 'react';
import { cn } from '@/lib/cn';
import { Collapse, FadeOut } from './Collapse';
import { formatDue } from '../model/format';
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
  mismatchesFor,
  openChecks,
  type Mismatch,
  settingLeft,
  leftSettings,
  leavesNothing,
  staysAs,
  summarize,
  guessShaky,
} from '../model/review';
import { BevelMark, CopyButton, DecisionControl, Flag, GHOST, KeepToggle, Note, Suggestion } from './parts';
import { WholePage } from './WholePage';
import { ACTION, FLAG, KIND, LINE, TAG, outOfSyncWith, relatedTo } from '../model/copy';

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
/** One tint per category, from Tailwind's 50 and 700 steps, so every pair has the same contrast. */
const KIND_TONES = {
  assignment: 'bg-primary-50 text-primary-700',
  discussion: 'bg-violet-50 text-violet-700',
  page: 'bg-teal-50 text-teal-700',
  module: 'bg-neutral-100 text-neutral-600',
} as const;

export function ChangeRow(props: RowProps) {
  const { view, decisions, timezone, open, onToggleOpen, onChoice } = props;
  const choice = decisions.choice[view.id];
  const rejected = choice === 'reject';
  const isDelete = view.type === 'delete';
  const Icon = view.type === 'settings' ? ICONS[view.noun] : view.type === 'page' ? FileText : TrashType;
  const kindLabel =
    view.type === 'settings' ? (view.noun === 'Assignment' ? KIND.assignment : KIND.discussion) : view.type === 'page' ? KIND.page : KIND.module;
  // Each category has its own tint, shared by its icon tile and its chip, so the two read as one
  // label. A rejected row goes grey; a module turns red once Delete is chosen.
  const kindKey = view.type === 'settings' ? (view.noun === 'Assignment' ? 'assignment' : 'discussion') : view.type === 'page' ? 'page' : 'module';
  const kindTone = rejected
    ? 'bg-neutral-100 text-neutral-400'
    : isDelete && choice === 'approve'
      ? 'bg-red-100 text-red-600'
      : KIND_TONES[kindKey];
  const uid = useId();

  return (
    <section
      data-change={view.id}
      aria-labelledby={`${uid}-title`}
      className={cn('scroll-mt-4 border-t transition-colors duration-200', isDelete && choice === 'approve' && 'bg-red-50/50', rejected && 'bg-neutral-50/80')}
    >
      <div className="flex items-start gap-3 px-4 py-3">
        {/* The tile opens the row too, like the title: it's the biggest thing to aim at. Keyboard
            users get the title button, so this one stays out of the tab order. */}
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          onClick={onToggleOpen}
          className={cn(
            'bv-press flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg',
            kindTone,
          )}
        >
          <Icon className="h-5 w-5" aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onToggleOpen}
            aria-expanded={open}
            aria-controls={`${uid}-detail`}
            aria-describedby={`${uid}-summary`}
            className="group mt-1 flex w-fit max-w-full items-baseline gap-x-2 rounded-sm py-0.5 text-left"
          >
            <span
              id={`${uid}-title`}
              className={cn('text-sm font-semibold group-hover:underline group-hover:decoration-neutral-300 group-hover:underline-offset-2', rejected && 'text-muted-foreground')}
            >
              {view.type === 'delete' ? `Delete “${view.title}”` : view.title}
            </span>
            <span className={cn('self-center rounded px-1.5 text-xs leading-5 font-medium', kindTone)}>{kindLabel}</span>
            <span className="inline-flex items-center gap-0.5 self-center text-xs text-primary-700">
              {open ? ACTION.hide : ACTION.details}
              <ChevronDown className={cn('bv-chevron h-3.5 w-3.5', open && 'rotate-180')} aria-hidden />
            </span>
          </button>
          <p id={`${uid}-summary`} className={cn('text-[13px] leading-5', rejected ? 'text-muted-foreground' : 'text-neutral-700')}>
            <span>{rejected ? staysAs() : summarize(view, decisions, timezone)}</span>
          </p>
          <RowFlags {...props} />
        </div>
        <div className="flex-shrink-0">
          <DecisionControl
            title={view.title}
            value={choice}
            onChange={onChoice}
            held={!!decisions.held?.[view.id] && !decisions.armed[view.id]}
            danger={isDelete}
            labels={isDelete ? { approve: ACTION.delete, reject: ACTION.keepModule } : { approve: ACTION.approve, reject: ACTION.reject }}
            waiting={decisions.armed[view.id] ? openChecks(view, decisions).length : 0}
            noHold={props.revising}
          />
        </div>
      </div>

      <Collapse open={open} id={`${uid}-detail`} className="max-w-[50rem] pr-4 pb-4 pl-[3.75rem]">
          {view.clause && <Asked clause={view.clause} />}
          {view.type === 'settings' && <SettingsDetail {...props} view={view} />}
          {view.type === 'page' && <PageDetail {...props} view={view} />}
          {view.type === 'delete' && <DeleteDetail {...props} view={view} />}
          <div className="mt-3 flex justify-end">
            <CopyButton
              text={beforeAfterText(view, decisions, timezone, true, decisions.choice[view.id] !== undefined)}
              label={ACTION.copy}
            />
          </div>
      </Collapse>
    </section>
  );
}

/**
 * Flags under the summary: the fixed set in FLAG, at most one of each, in one order. Amber asks
 * for a look and opens the row; slate only tells.
 */
function RowFlags({ view, all, decisions, timezone, sourceOn, revising, onCancelRevising, open, onToggleOpen }: RowProps) {
  // The flags only show on a closed row, so asking always means opening it. Kept the same while
  // the line folds away, so the flags don't swap element and flash mid-fold.
  const go = onToggleOpen;
  const choice = decisions.choice[view.id];
  const flags: ReactNode[] = [];
  if (revising)
    // Cancel sits here, since editing scrolls the card's header out of view.
    flags.push(
      <Flag key="editing" tone="slate">
        <Pencil className="h-3 w-3" aria-hidden />
        {FLAG.editing}
        <button type="button" onClick={onCancelRevising} className={cn(GHOST, '-my-0.5 mx-0 ml-0.5 font-medium text-primary-700 hover:text-primary-900')}>
          {ACTION.cancel}
        </button>
      </Flag>,
    );
  // Whatever Bevel needs from the person (a date it guessed, a sentence nobody asked for, a value
  // gone out of sync) shows as one flag with Bevel's mark; the details say which.
  const off = view.type === 'delete' ? [] : mismatchesFor(view, decisions, sourceOn);
  const asks =
    (view.type === 'settings' && view.interpretation && !(view.interpretation.field in (decisions.picks[view.id] ?? {}))) ||
    (view.type !== 'delete' && view.hunks.some((h) => h.provenance.kind === 'unasked' && !decisions.reviewed[h.hunk.id])) ||
    !!guessShaky(view, all, decisions) ||
    off.length > 0;
  if (asks)
    flags.push(
      <Flag key="review" tone="amber" onClick={go}>
        <BevelMark className="h-3 w-3 text-primary-700!" />
        {FLAG.review}
      </Flag>,
    );
  if (view.type === 'delete')
    flags.push(
      <Flag key="perm" tone="red">
        <AlertTriangle className="h-3 w-3" aria-hidden />
        {FLAG.permanent}
      </Flag>,
    );
  if (choice === 'approve' && leavesNothing(view, decisions))
    flags.push(
      <Flag key="empty" tone="amber">
        {FLAG.empty}
      </Flag>,
    );
  else if (
    choice === 'approve' &&
    (leftSettings(view, decisions, timezone).length > 0 ||
      (view.type !== 'delete' && view.hunks.some((h) => h.provenance.kind !== 'unasked' && decisions.undone[h.hunk.id])))
  )
    flags.push(
      <Flag key="partial" tone="slate">
        {FLAG.partial}
      </Flag>,
    );
  const editing = flags.some((f) => (f as { key?: string }).key === 'editing');
  // Open, the details say all of this; only the editing flag (with its Cancel) stays.
  const shown = open || choice === 'reject' ? flags.filter((f) => (f as { key?: string }).key === 'editing') : flags;
  if (editing)
    return (
      <div className="mt-1 flex min-h-6 flex-wrap items-center gap-1.5">
        <FadeOut>{shown as ReactElement[]}</FadeOut>
      </div>
    );
  // A closed row keeps its flag line even when it's empty, so choosing never moves the row's
  // controls out from under the pointer. Opening folds the line away in step with the details
  // growing, so the row never shrinks first and jolts the chat.
  const closedLine = choice === 'reject' ? [] : flags;
  return (
    <Collapse open={!open} appear={false}>
      <div className="flex min-h-6 flex-wrap items-center gap-1.5 pt-1" aria-hidden={closedLine.length === 0 || undefined}>
        <FadeOut>{closedLine as ReactElement[]}</FadeOut>
      </div>
    </Collapse>
  );
}

function Asked({ clause }: { clause: string }) {
  return (
    <figure className="mb-3 border-l-2 border-primary-300 pl-2.5">
      <figcaption className="text-xs font-medium text-neutral-500">{LINE.youAsked}</figcaption>
      <blockquote className="text-[13px] leading-5 text-neutral-600 italic">“{clause}”</blockquote>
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
      <table className="w-full table-fixed overflow-hidden rounded-xl text-[13px] leading-5 ring-1 ring-border">
        <thead className="text-left text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="w-24 px-3 py-2 font-medium">Setting</th>
            <th scope="col" className="w-40 px-3 py-2 font-medium">Now</th>
            <th scope="col" className="px-3 py-2 font-medium">After</th>
            {!rejected && (
              <th scope="col" className="w-48 px-3 py-2 text-right font-medium">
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
              <tr key={s.field} className="h-10 border-t">
                <th scope="row" className="px-3 py-2 text-left font-normal text-muted-foreground">{s.label}</th>
                <td className="px-3 py-2 text-neutral-500">{s.before}</td>
                <td className={cn('px-3 py-2 font-medium', (rejected || left) && 'font-normal text-muted-foreground')}>
                  {rejected ? (
                    s.before
                  ) : left ? (
                    // Kept as it is: the suggestion struck through, one tag, on one line so the row holds still.
                    <span className="whitespace-nowrap">
                      <s className="decoration-neutral-400">{asked?.after}</s>
                      <span className="ml-2 text-xs">{TAG.notApplied}</span>
                    </span>
                  ) : guess ? (
                    <>
                      <span className="font-normal text-neutral-600">{s.after}</span>
                      <span className="ml-2 inline-flex items-center gap-1 text-xs font-normal text-primary-700">
                        <Sparkles className="h-3 w-3" aria-hidden />
                        <span className="bv-shine">{TAG.guess}</span>
                      </span>
                    </>
                  ) : (
                    s.after
                  )}
                </td>
                {!rejected && (
                  <td className="px-3 py-1.5">
                    {own ? (
                      null
                    ) : (
                      <div className="flex justify-end">
                        <KeepToggle kept={!left} onChange={(k) => onPick(s.field, k ? fieldTo(s.field) : fieldFrom(s.field))} />
                      </div>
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
        <Note tone="amber" Icon={AlertTriangle} label={outOfSyncWith(lines.find((l) => l.field === 'submission_types')?.label ?? '')}>
          <button
            type="button"
            onClick={() => keptHunks(view, decisions).forEach((h) => onKeepHunk(h.hunk.id, false))}
            className="bv-press font-medium underline underline-offset-2"
          >
            {ACTION.leaveToo}
          </button>
        </Note>
      )}

      {view.hunks.length > 0 ? (
        <Sentences
          heading={view.noun === 'Assignment' ? 'Instructions' : 'Prompt'}
          view={view}
          all={all}
          decisions={decisions}
          onKeep={onKeepHunk}
          sourceOn={sourceOn}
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
  const picked = (decisions.picks[view.id]?.[note.field] as string | undefined) ?? agentValue;
  const options = [{ value: agentValue, mine: true }, ...note.alternatives.map((a) => ({ value: a.value, mine: false }))];
  const shaky = guessShaky(view, all, decisions);
  return (
    <div data-check={!confirmed || !!shaky || undefined}>
      <Note
        tone={confirmed && !shaky ? 'slate' : 'amber'}
        Icon={CalendarClock}
        label={shaky ? outOfSyncWith(shaky.title) : confirmed ? TAG.confirmed : FLAG.guess}
      >
        {/* The words that left room for doubt, then the readings. */}
        <p>
          {LINE.youAsked}: “{note.quote}”
        </p>
        <div
          className="mt-2 grid grid-cols-2 gap-2"
          role="radiogroup"
          aria-label={view.interpretation?.field === note.field ? effectiveSettings(view, decisions, timezone).find((l) => l.field === note.field)?.label : undefined}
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
                'bv-press flex flex-col justify-center rounded-lg border px-2.5 py-2 text-left focus-visible:outline-2 focus-visible:outline-primary-500',
                confirmed && picked === o.value
                  ? 'border-neutral-300 bg-white shadow-sm ring-1 ring-neutral-300'
                  : confirmed
                    ? 'border-border bg-white hover:border-neutral-400'
                    : 'border-amber-300 bg-white hover:border-amber-500',
              )}
            >
              <span className="flex items-center gap-1.5 text-[13px] font-medium text-neutral-900">
                {confirmed && picked === o.value && <Check className="h-3.5 w-3.5 text-primary-700" aria-hidden />}
                {formatDue(o.value, timezone)}
                {o.mine && (
                  <span className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-primary-700">
                    <Sparkles className="h-3 w-3" aria-hidden />
                    <span className={cn(!confirmed && 'bv-shine')}>{TAG.guess}</span>
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      </Note>
    </div>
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
}: {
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
    <div className="overflow-hidden rounded-xl ring-1 ring-border">
      {heading && (
        <p className="border-b px-3 py-2 text-xs font-medium text-muted-foreground">{heading}</p>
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
            followsTitle={followsTitle(h, all, view.id)}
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
}: {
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
    <li className="px-3 py-2.5" data-check={(h.provenance.kind === 'unasked' && !reviewed) || undefined}>
      {/* The caption sits above, so the toggle lines up with the sentence it answers. */}
      {h.hunk.section && <p className="text-xs text-muted-foreground">{h.hunk.section}</p>}
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          {kept ? (
            <>
              <p className="text-[14px] leading-6">
                <Suggestion before={h.hunk.before} after={h.hunk.after} />
              </p>
              <Origin h={h} reviewed={reviewed} source={followsTitle} />
            </>
          ) : (
            <>
              {h.hunk.before && <p className="text-[14px] leading-6">{h.hunk.before}</p>}
              <p className="mt-1 text-xs text-neutral-600">
                {TAG.notApplied}: <del className="decoration-neutral-400">{h.hunk.after}</del>
              </p>
            </>
          )}
          {mismatch && (
            <p className="mt-1 flex items-start gap-1.5 text-xs leading-5 font-medium text-amber-800">
              <AlertTriangle className="mt-[3px] h-3.5 w-3.5 flex-shrink-0" aria-hidden />
              {/* Text and its fix wrap together, so a second line starts under the text, not the icon. */}
              <span>
                {outOfSyncWith(followsTitle ?? '')}{' '}
                {!rejected && (
                  <button
                    type="button"
                    onClick={() => onKeep(mismatch.kind === 'missing')}
                    className="underline underline-offset-2 hover:text-amber-950"
                  >
                    {mismatch.kind === 'stale' ? ACTION.leave : ACTION.matchToo}
                  </button>
                )}
              </span>
            </p>
          )}
        </div>
        {!rejected && (
          // The toggle is 28px against a 24px line; lifting it 2px centres it on the first line.
          <div className="-mt-0.5 flex-shrink-0">
            <KeepToggle
              kept={kept}
              onChange={onKeep}
              undecided={h.provenance.kind === 'unasked' && !reviewed}
              labels={h.hunk.before ? undefined : [ACTION.add, ACTION.skip]}
            />
          </div>
        )}
      </div>
    </li>
  );
}

/** Where a sentence came from, as one of three tags. */
function Origin({ h, reviewed, source }: { h: HunkView; reviewed: boolean; source?: string }) {
  const p = h.provenance;
  const [Icon, text, tone] =
    p.kind === 'asked'
      ? [CornerDownRight, TAG.requested, 'text-neutral-500']
      : p.kind === 'follows'
        ? [Link2, source ? relatedTo(source) : TAG.related, 'text-neutral-500']
        : [Sparkles, TAG.added, 'font-medium text-primary-700'];
  return (
    <p className={cn('mt-1 flex items-start gap-1.5 text-xs leading-5', tone)}>
      <Icon className="mt-[3px] h-3.5 w-3.5 flex-shrink-0" aria-hidden />
      {/* Bevel's own additions carry Bevel's blue and glint, like Bevel's pick, until reviewed. */}
      {p.kind === 'unasked' && !reviewed ? <span className="bv-shine">{text}</span> : text}
    </p>
  );
}

/** The other change a sentence follows; none when it follows its own change. */
function followsTitle(h: HunkView, all: ChangeView[], own: string): string | undefined {
  const p = h.provenance;
  return p.kind === 'follows' && p.changeId !== own ? all.find((v) => v.id === p.changeId)?.title : undefined;
}

function PageDetail({ view, all, decisions, onKeepHunk, sourceOn }: RowProps & { view: PageView }) {
  return (
    <div className="space-y-3">
      <Sentences view={view} all={all} decisions={decisions} onKeep={onKeepHunk} sourceOn={sourceOn} />
      <WholePage view={view} decisions={decisions} />
    </div>
  );
}

function DeleteDetail({ view }: RowProps & { view: DeleteView }) {
  const items = view.change.items;
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl bg-white ring-1 ring-red-200">
        <p className="border-b border-red-100 bg-red-50/60 px-3 py-1.5 text-xs font-medium text-red-800">
          {TAG.deleted}
        </p>
        <ul className="divide-y divide-red-50">
          {items.map((item) => {
            const m = item.title.match(/^(.*?)(\s*\(.*\))?$/);
            return (
              <li key={item.title} className="flex items-start gap-2 px-3 py-1.5 text-[13px] leading-5">
                <Trash2 className="mt-[3px] h-3.5 w-3.5 flex-shrink-0 text-red-400" aria-hidden />
                <span>
                  {m?.[1]}
                  {m?.[2] && <strong className="font-medium">{m[2]}</strong>}
                </span>
                <span className="ml-auto text-xs leading-5 text-muted-foreground capitalize">{item.type}</span>
              </li>
            );
          })}
        </ul>
      </div>
      {view.namesakes.length > 0 && (
        <p className="flex items-start gap-1.5 text-xs leading-5 text-neutral-700 [&_svg]:text-primary-600">
          <ShieldCheck className="mt-[3px] h-3.5 w-3.5 flex-shrink-0" aria-hidden />
          <span>
            <span className="font-medium">{TAG.notAffected}:</span> {view.namesakes.join(', ')}
          </span>
        </p>
      )}
      <p className="flex items-start gap-1.5 text-xs leading-5 font-medium text-red-800">
        <AlertTriangle className="mt-[3px] h-3.5 w-3.5 flex-shrink-0" aria-hidden />
        {FLAG.permanent}
      </p>
    </div>
  );
}

