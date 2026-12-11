import {
  AlertTriangle,
  CalendarClock,
  ChevronDown,
  ClipboardList,
  Eye,
  FileText,
  HelpCircle,
  ListChecks,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { formatDayLong, formatDue, plural } from '../model/format';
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
  summarize,
} from '../model/review';
import { CopyButton, DecisionControl, Flag, KeepToggle, Note, ProvenanceNote, Suggestion } from './parts';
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
}

const ICONS = { Assignment: ClipboardList, Discussion: MessagesSquare };

export function ChangeRow(props: RowProps) {
  const { view, decisions, timezone, open, onToggleOpen, onChoice } = props;
  const choice = decisions.choice[view.id];
  const isDelete = view.type === 'delete';
  const Icon = view.type === 'settings' ? ICONS[view.noun] : view.type === 'page' ? FileText : Trash2;
  const kindLabel =
    view.type === 'settings' ? `${view.noun} settings` : view.type === 'page' ? 'Page text' : 'Delete a module';
  const detailId = `detail-${view.id}`;

  return (
    <section
      aria-label={view.title}
      className={cn(
        'border-t transition-colors first:border-t-0',
        isDelete && 'bg-red-50/40',
        choice === 'reject' && 'bg-neutral-50',
      )}
    >
      <div className="flex items-start gap-3 px-4 py-3">
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={open}
          aria-controls={detailId}
          className="group flex min-w-0 flex-1 items-start gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-500"
        >
          <span
            className={cn(
              'mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg',
              isDelete ? 'bg-red-100 text-red-600' : 'bg-primary-50 text-primary-700',
              choice === 'reject' && 'bg-neutral-100 text-neutral-400',
            )}
          >
            <Icon className="h-4 w-4" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-baseline gap-x-2">
              <span className={cn('text-sm font-semibold', choice === 'reject' && 'text-muted-foreground line-through decoration-neutral-300')}>
                {view.type === 'delete' ? `Delete “${view.title}”` : view.title}
              </span>
              <span className={cn('text-xs', isDelete ? 'text-red-700' : 'text-muted-foreground')}>{kindLabel}</span>
            </span>
            <span className={cn('mt-0.5 block text-[13px] leading-snug', choice === 'reject' ? 'text-muted-foreground' : 'text-neutral-700')}>
              {choice === 'reject' ? rejectedLine(view) : summarize(view, decisions, timezone)}
            </span>
            {choice !== 'reject' && <RowFlags {...props} />}
          </span>
          <ChevronDown
            className={cn('mt-1.5 h-4 w-4 flex-shrink-0 text-muted-foreground transition-transform group-hover:text-foreground', open && 'rotate-180')}
            aria-hidden
          />
          <span className="sr-only">{open ? 'Hide details' : 'Show details'}</span>
        </button>
        <div className="flex-shrink-0 pt-0.5">
          <DecisionControl
            title={view.title}
            value={choice}
            onChange={onChoice}
            danger={isDelete}
            labels={isDelete ? { approve: 'Delete', reject: 'Keep it' } : { approve: 'Approve', reject: 'Reject' }}
          />
        </div>
      </div>

      {open && (
        <div id={detailId} className="pr-4 pb-4 pl-[3.75rem]">
          {view.clause && <Asked clause={view.clause} />}
          {view.type === 'settings' && <SettingsDetail {...props} view={view} />}
          {view.type === 'page' && <PageDetail {...props} view={view} />}
          {view.type === 'delete' && <DeleteDetail {...props} view={view} />}
          <div className="mt-3 flex items-center justify-end">
            <CopyButton text={beforeAfterText(view, decisions, timezone)} label="Copy before & after for faculty" />
          </div>
        </div>
      )}
    </section>
  );
}

function rejectedLine(view: ChangeView): string {
  if (view.type === 'delete') return 'Rejected. The module and everything in it stay.';
  return 'Rejected. Nothing here changes.';
}

/** Small flags under the summary: what deserves a second look, before opening anything. */
function RowFlags({ view, all, decisions }: RowProps) {
  const flags: ReactNode[] = [];
  if (view.type === 'settings' || view.type === 'page') {
    const kept = keptHunks(view, decisions);
    const added = kept.filter((h) => h.provenance.kind === 'unasked').length;
    const follows = kept.filter((h) => h.provenance.kind === 'follows').length;
    if (added > 0)
      flags.push(
        <Flag key="added" tone="amber">
          <Sparkles className="h-3 w-3" aria-hidden />
          {added === 1 ? '1 sentence I added' : `${added} sentences I added`}
        </Flag>,
      );
    if (follows > 0)
      flags.push(
        <Flag key="follows" tone="slate">
          {follows === 1 ? '1 extra edit to match' : `${follows} extra edits to match`}
        </Flag>,
      );
    const stale = staleHunks(view, all, decisions);
    if (stale.length > 0)
      flags.push(
        <Flag key="stale" tone="red">
          <AlertTriangle className="h-3 w-3" aria-hidden />
          Out of step with a rejected change
        </Flag>,
      );
  }
  if (view.type === 'settings' && view.interpretation && !(view.id in decisions.picks)) {
    flags.push(
      <Flag key="guess" tone="violet">
        <HelpCircle className="h-3 w-3" aria-hidden />
        1 date I had to guess
      </Flag>,
    );
  }
  if (view.type === 'delete') {
    flags.push(
      <Flag key="perm" tone="red">
        <AlertTriangle className="h-3 w-3" aria-hidden />
        Can’t be undone
      </Flag>,
    );
  }
  if (flags.length === 0) return null;
  return <span className="mt-1.5 flex flex-wrap gap-1.5">{flags}</span>;
}

/** Kept sentences that follow from a change the person rejected: they'd now be wrong. */
function staleHunks(view: SettingsView | PageView, all: ChangeView[], d: Decisions): HunkView[] {
  return keptHunks(view, d).filter(
    (h) => h.provenance.kind === 'follows' && h.provenance.changeId !== view.id && d.choice[h.provenance.changeId] === 'reject' && all.length > 0,
  );
}

function Asked({ clause }: { clause: string }) {
  return (
    <figure className="mb-3 border-l-2 border-primary-300 pl-3">
      <figcaption className="text-[11px] font-medium tracking-wide text-primary-700 uppercase">You asked</figcaption>
      <blockquote className="text-[13px] text-neutral-600 italic">“{clause}”</blockquote>
    </figure>
  );
}

function SettingsDetail({ view, decisions, timezone, onKeepHunk, onPick }: RowProps & { view: SettingsView }) {
  const lines = effectiveSettings(view, decisions, timezone);
  const rejected = decisions.choice[view.id] === 'reject';
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-lg border">
        <div className="grid grid-cols-[7rem_minmax(0,1fr)_minmax(0,1fr)] border-b bg-muted/50 px-3 py-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
          <span>Setting</span>
          <span>Now</span>
          <span>{rejected ? 'Stays' : 'After you save'}</span>
        </div>
        {lines.map((s) => (
          <div key={s.field} className="grid grid-cols-[7rem_minmax(0,1fr)_minmax(0,1fr)] items-baseline border-b px-3 py-2 text-[13px] last:border-b-0">
            <span className="text-muted-foreground">{s.label}</span>
            <span className={cn('text-neutral-500', !rejected && 'line-through decoration-neutral-300')}>{s.before}</span>
            <span className={cn('font-medium', rejected && 'font-normal text-muted-foreground')}>
              {rejected ? s.before : s.after}
              {s.note && !rejected && <span className="ml-2 text-xs font-normal text-muted-foreground">{s.note}</span>}
            </span>
          </div>
        ))}
      </div>

      {view.interpretation && (
        <Interpretation view={view} decisions={decisions} timezone={timezone} onPick={onPick} />
      )}

      {view.hunks.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-neutral-700">
            {view.noun === 'Assignment' ? 'Instructions students read' : 'Prompt students read'}
          </p>
          {view.hunks.map((h) => (
            <HunkRow key={h.hunk.id} h={h} decisions={decisions} onKeep={onKeepHunk} />
          ))}
        </div>
      )}
      {view.hunks.length === 0 && view.body.totalLines > 0 && (
        <p className="text-xs text-muted-foreground">
          The {view.noun === 'Assignment' ? 'instructions' : 'discussion prompt'} don’t change.
        </p>
      )}

      {view.published && <StudentsLine />}
    </div>
  );
}

function StudentsLine() {
  return (
    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <Eye className="h-3.5 w-3.5" aria-hidden />
      Published, so students will see this once the course is sent to Canvas.
    </p>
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
  const picked = (decisions.picks[view.id]?.[note.field] as string | undefined) ?? agentValue;
  const options = [{ value: agentValue, why: note.why, mine: true }, ...note.alternatives.map((a) => ({ ...a, mine: false }))];
  return (
    <Note tone="violet" Icon={CalendarClock} label={`I had to guess: “${note.quote}”`}>
      <p>
        I read it as {formatDayLong(agentValue, timezone)}, {note.why}. Pick the one the professor meant:
      </p>
      <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Due date">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={picked === o.value}
            onClick={() => onPick(note.field, o.value)}
            className={cn(
              'rounded-lg border px-2.5 py-1.5 text-left transition-colors',
              picked === o.value ? 'border-violet-500 bg-white ring-1 ring-violet-500' : 'border-violet-200 bg-white/60 hover:border-violet-400',
            )}
          >
            <span className="block text-[13px] font-medium text-neutral-900">{formatDue(o.value, timezone)}</span>
            <span className="block text-[11px] text-neutral-600">{o.mine ? 'My pick: ' : ''}{o.why}</span>
          </button>
        ))}
      </div>
    </Note>
  );
}

function HunkRow({
  h,
  decisions,
  onKeep,
  followsTitle,
  stale,
}: {
  h: HunkView;
  decisions: Decisions;
  onKeep: (id: string, kept: boolean) => void;
  followsTitle?: string;
  stale?: boolean;
}) {
  const kept = !decisions.undone[h.hunk.id];
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_15rem] gap-3 rounded-lg border bg-white p-3">
      <div className="min-w-0">
        {h.hunk.section && <p className="mb-1 text-[11px] text-muted-foreground">Under “{h.hunk.section}”</p>}
        <p className="text-[14px] leading-relaxed">
          <Suggestion before={h.hunk.before} after={h.hunk.after} kept={kept} />
        </p>
        <div className="mt-2">
          <KeepToggle kept={kept} onChange={(k) => onKeep(h.hunk.id, k)} />
        </div>
      </div>
      <div className="space-y-2">
        <ProvenanceNote p={h.provenance} followsTitle={followsTitle} />
        {stale && kept && (
          <Note tone="red" Icon={AlertTriangle} label="This no longer matches">
            You rejected the change this goes with, so this line would be wrong. Leave it as is?
          </Note>
        )}
      </div>
    </div>
  );
}

function followsTitle(h: HunkView, all: ChangeView[]): string | undefined {
  const p = h.provenance;
  return p.kind === 'follows' ? all.find((v) => v.id === p.changeId)?.title : undefined;
}

function PageDetail({ view, all, decisions, onKeepHunk }: RowProps & { view: PageView }) {
  const stale = new Set(staleHunks(view, all, decisions).map((h) => h.hunk.id));
  return (
    <div className="space-y-2">
      <p className="text-xs text-neutral-700">
        <span className="font-medium">All {plural(view.hunks.length, 'edit')} are below.</span> The other{' '}
        {view.body.totalLines - view.body.changedLines} lines of the page stay word for word.
      </p>
      {view.hunks.map((h) => (
        <HunkRow
          key={h.hunk.id}
          h={h}
          decisions={decisions}
          onKeep={onKeepHunk}
          stale={stale.has(h.hunk.id)}
          followsTitle={followsTitle(h, all)}
        />
      ))}
      {view.body.sameStructure && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <ListChecks className="h-3.5 w-3.5" aria-hidden />
          Headings, lists and paragraphs stay the same. Only wording changes.
        </p>
      )}
      <WholePage view={view} decisions={decisions} />
    </div>
  );
}

function DeleteDetail({ view }: RowProps & { view: DeleteView }) {
  const items = view.change.items;
  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-red-200 bg-white">
        <p className="border-b border-red-100 px-3 py-2 text-[13px] font-medium text-red-900">
          These {items.length} items are deleted with the module:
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
        <Note tone="green" Icon={ShieldCheck} label="Your spring items aren’t touched">
          {view.namesakes.join(' and ')} in this term’s Week 3 have similar names, but they stay. They’re the
          ones being updated above.
        </Note>
      )}
      <Note tone="red" Icon={AlertTriangle} label="You can’t undo this from Bevel">
        If students handed in work to these last term, it goes with them. Choose “Not yet” if you want to check
        first.
      </Note>
    </div>
  );
}
