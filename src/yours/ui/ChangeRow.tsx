import {
  AlertTriangle,
  CalendarClock,
  ChevronDown,
  ClipboardList,
  CornerDownRight,
  Eye,
  FileText,
  Link2,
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
  openChecks,
  type Mismatch,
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
}

const ICONS = { Assignment: ClipboardList, Discussion: MessagesSquare };

export function ChangeRow(props: RowProps) {
  const { view, decisions, timezone, open, onToggleOpen, onChoice } = props;
  const choice = decisions.choice[view.id];
  const rejected = choice === 'reject';
  const isDelete = view.type === 'delete';
  const Icon = view.type === 'settings' ? ICONS[view.noun] : view.type === 'page' ? FileText : Trash2;
  const kindLabel =
    view.type === 'settings' ? `${view.noun} settings` : view.type === 'page' ? 'Page text' : 'Delete a module';
  const uid = useId();

  return (
    <section
      aria-labelledby={`${uid}-title`}
      className={cn('border-t first:border-t-0', isDelete && !rejected && 'bg-red-50/40', rejected && 'bg-neutral-50/80')}
    >
      <div className="flex items-start gap-3 px-4 py-3">
        <span
          className={cn(
            'mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg',
            isDelete ? 'bg-red-100 text-red-600' : 'bg-primary-50 text-primary-700',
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
            <span className={cn('text-xs', isDelete && !rejected ? 'text-red-700' : 'text-muted-foreground')}>{kindLabel}</span>
            <span className="inline-flex items-center gap-0.5 self-center text-xs text-primary-700">
              {open ? 'Hide' : 'Details'}
              <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} aria-hidden />
            </span>
          </button>
          <p id={`${uid}-summary`} className={cn('mt-0.5 text-[13px] leading-snug', rejected ? 'text-muted-foreground' : 'text-neutral-700')}>
            <span className={cn(rejected && 'line-through decoration-neutral-300')}>{summarize(view, decisions, timezone)}</span>
            {rejected && <span className="ml-2 text-xs font-medium text-neutral-600 no-underline">· Won’t change</span>}
          </p>
          {!rejected && <RowFlags {...props} />}
        </div>
        <div className="flex-shrink-0 pt-0.5">
          <DecisionControl
            title={view.title}
            value={choice}
            onChange={onChoice}
            danger={isDelete}
            labels={isDelete ? { approve: 'Delete', reject: 'Keep it' } : { approve: 'Approve', reject: 'Reject' }}
            waiting={decisions.armed[view.id] ? openChecks(view, decisions).length : 0}
          />
        </div>
      </div>

      {open && (
        <div id={`${uid}-detail`} className="pr-4 pb-4 pl-[3.75rem]">
          {decisions.armed[view.id] && openChecks(view, decisions).length > 0 && (
            <Note tone="amber" Icon={ListChecks} label="Before I approve this, check below:" className="mb-3">
              {openChecks(view, decisions)
                .map((r) => r.charAt(0).toUpperCase() + r.slice(1))
                .join('. ')}
              . It’s approved as soon as you answer.
            </Note>
          )}
          {view.clause && <Asked clause={view.clause} />}
          {view.type === 'settings' && <SettingsDetail {...props} view={view} />}
          {view.type === 'page' && <PageDetail {...props} view={view} />}
          {view.type === 'delete' && <DeleteDetail {...props} view={view} />}
          <div className="mt-3 flex justify-end">
            <CopyButton text={beforeAfterText(view, decisions, timezone)} label="Copy the before and after, to send to faculty" />
          </div>
        </div>
      )}
    </section>
  );
}

/** Flags under the summary: why this one wants a look, before anything is opened. */
function RowFlags({ view, all, decisions, timezone, sourceOn }: RowProps) {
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
        <Flag key="guess" tone="amber">
          <CalendarClock className="h-3 w-3" aria-hidden />
          Check the due date: I had to guess
        </Flag>
      ),
    );
  }
  if (view.type !== 'delete') {
    const kept = keptHunks(view, decisions);
    const added = kept.filter((h) => h.provenance.kind === 'unasked').length;
    const follows = kept.filter((h) => h.provenance.kind === 'follows').length;
    const addedOpen = view.hunks.some((h) => h.provenance.kind === 'unasked' && !decisions.reviewed[h.hunk.id]);
    if (added > 0)
      flags.push(
        !addedOpen ? (
          <Flag key="added" tone="slate">
            <Sparkles className="h-3 w-3" aria-hidden />
            {added === 1 ? 'Keeping 1 sentence I added' : `Keeping ${added} sentences I added`}
          </Flag>
        ) : (
          <Flag key="added" tone="amber">
            <Sparkles className="h-3 w-3" aria-hidden />
            {added === 1 ? 'Check 1 sentence I added' : `Check ${added} sentences I added`}
          </Flag>
        ),
      );
    if (follows > 0)
      flags.push(
        <Flag key="follows" tone="slate">
          <Link2 className="h-3 w-3" aria-hidden />
          {follows === 1 ? '1 sentence changed to match' : `${follows} sentences changed to match`}
        </Flag>,
      );
    const leftOut = view.hunks.filter((h) => decisions.undone[h.hunk.id]).length;
    if (leftOut > 0)
      flags.push(
        <Flag key="left" tone="slate">
          {leftOut === 1 ? '1 sentence left as is' : `${leftOut} sentences left as is`}
        </Flag>,
      );
    const off = mismatchesFor(view, decisions, sourceOn);
    if (off.length > 0)
      flags.push(
        <Flag key="stale" tone="red">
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
  if (flags.length === 0) return null;
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
      {undecided && view.type !== 'delete' && needsALook(view, decisions).length > 0 && (
        <span className="text-xs font-medium text-amber-800">Waiting on you:</span>
      )}
      {flags}
    </div>
  );
}

function Asked({ clause }: { clause: string }) {
  return (
    <figure className="mb-3 border-l-2 border-primary-300 pl-3">
      <figcaption className="text-[11px] font-semibold tracking-wide text-primary-700 uppercase">You asked</figcaption>
      <blockquote className="text-[13px] text-neutral-600 italic">“{clause}”</blockquote>
    </figure>
  );
}

function SettingsDetail({ view, all, decisions, timezone, onKeepHunk, onPick, sourceOn }: RowProps & { view: SettingsView }) {
  const lines = effectiveSettings(view, decisions, timezone);
  const rejected = decisions.choice[view.id] === 'reject';
  return (
    <div className="space-y-3">
      <table className="w-full overflow-hidden rounded-lg text-[13px] ring-1 ring-border">
        <thead className="bg-muted/50 text-left text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
          <tr>
            <th scope="col" className="w-28 px-3 py-1.5 font-semibold">Setting</th>
            <th scope="col" className="px-3 py-1.5 font-semibold">Now</th>
            <th scope="col" className="px-3 py-1.5 font-semibold">{rejected ? 'Stays' : 'After you save'}</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((s) => (
            <tr key={s.field} className="border-t">
              <th scope="row" className="px-3 py-2 text-left font-normal text-muted-foreground">{s.label}</th>
              <td className="px-3 py-2 text-neutral-500">{s.before}</td>
              <td className={cn('px-3 py-2 font-medium', rejected && 'font-normal text-muted-foreground')}>
                {rejected ? s.before : s.after}
                {s.note && !rejected && <span className="ml-2 text-xs font-normal text-muted-foreground">{s.note}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {view.interpretation && <Interpretation view={view} decisions={decisions} timezone={timezone} onPick={onPick} />}

      {view.hunks.length > 0 ? (
        <Sentences
          heading={view.noun === 'Assignment' ? 'Instructions students read' : 'Prompt students read'}
          view={view}
          all={all}
          decisions={decisions}
          onKeep={onKeepHunk}
          sourceOn={sourceOn}
        />
      ) : (
        <p className="text-xs text-muted-foreground">
          The {view.noun === 'Assignment' ? 'instructions stay' : 'discussion prompt stays'} the same.
        </p>
      )}

      {view.published && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Eye className="h-3.5 w-3.5" aria-hidden />
          Published, so students will see this once the course is sent to Canvas.
        </p>
      )}
    </div>
  );
}

function Interpretation({
  view,
  decisions,
  timezone,
  onPick,
}: {
  view: SettingsView;
  decisions: Decisions;
  timezone: string;
  onPick: (field: string, value: unknown) => void;
}) {
  const note = view.interpretation;
  if (!note) return null;
  const agentValue = view.change.fieldChanges.find((f) => f.field === note.field)?.to as string;
  const confirmed = note.field in (decisions.picks[view.id] ?? {});
  const picked = (decisions.picks[view.id]?.[note.field] as string | undefined) ?? agentValue;
  const options = [{ value: agentValue, why: note.why, mine: true }, ...note.alternatives.map((a) => ({ ...a, mine: false }))];
  return (
    <Note
      tone={confirmed ? 'slate' : 'amber'}
      Icon={CalendarClock}
      label={confirmed ? `You confirmed the due date: ${formatDue(picked, timezone)}` : `I had to guess what “${note.quote}” means`}
    >
      <p>
        I went with {formatDayLong(agentValue, timezone)}, {note.why}. {confirmed ? 'You can still change it:' : 'Pick the one the professor meant:'}
      </p>
      <div
        className="mt-2 flex flex-wrap gap-2"
        role="radiogroup"
        aria-label="Due date for the discussion"
        onKeyDown={(e) => {
          const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
          if (!step) return;
          e.preventDefault();
          const i = confirmed ? options.findIndex((o) => o.value === picked) : -1;
          const next = (i + step + options.length) % options.length;
          onPick(note.field, options[next].value);
          e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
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
              'rounded-lg border px-2.5 py-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-primary-500',
              confirmed && picked === o.value
                ? 'border-neutral-800 bg-white ring-1 ring-neutral-800'
                : 'border-amber-300 bg-white hover:border-amber-500',
            )}
          >
            <span className="block text-[13px] font-medium text-neutral-900">{formatDue(o.value, timezone)}</span>
            <span className="block text-[11px] text-neutral-600">
              {o.mine ? 'My guess: ' : ''}
              {o.why}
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
}: {
  sourceOn: RowProps['sourceOn'];
  heading?: string;
  view: SettingsView | PageView;
  all: ChangeView[];
  decisions: Decisions;
  onKeep: (id: string, kept: boolean) => void;
}) {
  const off = new Map(mismatchesFor(view, decisions, sourceOn).map((m) => [m.hunk.hunk.id, m]));
  return (
    <div className="overflow-hidden rounded-lg ring-1 ring-border">
      {heading && (
        <p className="bg-muted/50 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{heading}</p>
      )}
      <ul className="divide-y bg-white">
        {view.hunks.map((h) => (
          <SentenceRow
            key={h.hunk.id}
            h={h}
            kept={!decisions.undone[h.hunk.id]}
            mismatch={off.get(h.hunk.id)}
            reviewed={!!decisions.reviewed[h.hunk.id]}
            followsTitle={followsTitle(h, all)}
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
}: {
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
          {h.hunk.section && <p className="text-[11px] text-muted-foreground">Under “{h.hunk.section}”</p>}
          {kept ? (
            <>
              <p className="text-[14px] leading-relaxed">
                <Suggestion before={h.hunk.before} after={h.hunk.after} />
              </p>
              <Origin h={h} />
            </>
          ) : (
            <>
              {h.hunk.before && <p className="text-[14px] leading-relaxed">{h.hunk.before}</p>}
              <p className="mt-1 text-xs text-neutral-600">
                {h.hunk.before ? 'Stays as it is. I suggested: ' : 'Not added. I suggested: '}
                <del className="decoration-neutral-400">{h.hunk.after}</del>
              </p>
            </>
          )}
          {mismatch && (
            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-medium text-red-700">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
              {mismatch.kind === 'stale'
                ? `${followsTitle ?? 'The change this goes with'} isn’t changing, so this would be wrong.`
                : `${followsTitle ?? 'The change this goes with'} is changing, so this would be out of date.`}
              <button
                type="button"
                onClick={() => onKeep(mismatch.kind === 'missing')}
                className="underline underline-offset-2 hover:text-red-900"
              >
                {mismatch.kind === 'stale' ? 'Leave this sentence as is' : 'Update this sentence too'}
              </button>
            </p>
          )}
        </div>
        <KeepToggle kept={kept} onChange={onKeep} undecided={h.provenance.kind === 'unasked' && !reviewed} />
      </div>
    </li>
  );
}

function Origin({ h }: { h: HunkView }) {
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
        {p.reason}. You didn’t ask for this.
      </p>
    );
  return (
    <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-amber-800">
      <Sparkles className="h-3.5 w-3.5" aria-hidden />
      I added this. Your request didn’t mention it. Keep it, or leave the page as it was?
    </p>
  );
}

function followsTitle(h: HunkView, all: ChangeView[]): string | undefined {
  const p = h.provenance;
  return p.kind === 'follows' ? all.find((v) => v.id === p.changeId)?.title : undefined;
}

function PageDetail({ view, all, decisions, onKeepHunk, sourceOn }: RowProps & { view: PageView }) {
  return (
    <div className="space-y-2">
      <Sentences view={view} all={all} decisions={decisions} onKeep={onKeepHunk} sourceOn={sourceOn} />
      {view.body.sameStructure && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <ListChecks className="h-3.5 w-3.5" aria-hidden />
          Headings, lists and links stay the same. Only the wording above changes.
        </p>
      )}
      <WholePage view={view} decisions={decisions} />
    </div>
  );
}

function DeleteDetail({ view }: RowProps & { view: DeleteView }) {
  const items = view.change.items;
  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-lg bg-white ring-1 ring-red-200">
        <p className="border-b border-red-100 bg-red-50/60 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-red-800 uppercase">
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
        <p className="flex items-start gap-1.5 text-xs text-emerald-800">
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
          handed in work to these last term, it goes too. It stays on “Not yet” until you decide.
        </span>
      </p>
    </div>
  );
}
