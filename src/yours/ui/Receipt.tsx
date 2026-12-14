import { AlertTriangle, CheckCircle2, ChevronDown, CircleSlash, Download, Pencil, StateLeft, StateRejected, Trash2, Undo2 } from './icons';
import { cn } from '@/lib/cn';
import { type ChangeView, type Decisions, beforeAfterText, effectiveSettings, leftSettings, mismatchesFor, settingLeft, summarize } from '../model/review';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { timezoneName } from '../model/format';
import { BevelCard, BevelMark, CopyButton, GHOST, Suggestion } from './parts';
import { ACTION, FLAG, LINE, STATUS, TAG, outOfSyncWith, savedN } from '../model/copy';
import { bringIntoView, reveal } from './scroll';
import { Collapse } from './Collapse';

export type Outcome = 'saved' | 'rejected' | 'putBack' | 'dismissed';
export interface HistoryEntry {
  at: Date;
  text: string;
}

interface Props {
  course: string;
  /** Changes still held back, listed in the record so it's complete. */
  waiting: ChangeView[];
  timezone: string;
  views: ChangeView[];
  outcomes: Record<string, Outcome>;
  decisions: Decisions;
  savedAt: Date;
  onPutBack: (id: string) => void;
  onSaveAgain: (id: string) => void;
  onBringBack: (id: string) => void;
  /** Take a turned-down change back to the review card, checks and all. */
  onReconsider: (id: string) => void;
  /** Send a saved change back to review, keeping your choices, to adjust them. */
  onRevise: (id: string) => void;
  /** Saved changes being adjusted above, with the saved decisions they stand on meanwhile. */
  revising: Record<string, Decisions>;
  updatedAt: Date | null;
  history: HistoryEntry[];
  lastSave: Date | null;
  onKeepHunk: (hunkId: string, kept: boolean) => void;
  /** Make just this one sentence of a change that isn't going ahead. */
  onKeepOnly: (changeId: string, hunkId: string) => void;
}

/** What the card becomes once the person saves: a record of what they decided. */
export function Receipt(props: Props) {
  // A change being adjusted above still stands as saved here, until it's saved again.
  const p = { ...props, waiting: props.waiting.filter((v) => !props.revising[v.id]) };
  const dOf = (id: string) => p.revising[id] ?? p.decisions;
  const done = p.views.filter((v) => p.outcomes[v.id]);
  const time = p.savedAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const courseCode = p.course.split(':')[0];
  const titleOf = (id: string) => p.views.find((v) => v.id === id)?.title ?? 'the change it goes with';
  const sourceOn = (id: string) => {
    const v = p.views.find((x) => x.id === id);
    if (v && settingLeft(v, dOf(v.id), 'due_at')) return false;
    const o = p.outcomes[id];
    // Still in the card above: a decision made there counts, so an approved change isn't
    // reported as "not changing" just because it hasn't been saved yet.
    if (o === undefined) {
      const c = p.decisions.choice[id];
      return c === undefined ? undefined : c === 'approve';
    }
    return o === 'saved';
  };
  // A saved date that was my guess leans on another change's new date. If that date isn't
  // moving any more, the reason for the guess is gone: say so.
  const guessLeans = (v: ChangeView): string | undefined => {
    if (v.type !== 'settings' || !v.interpretation) return undefined;
    const i = v.interpretation;
    const base = i.dependsOn;
    if (!base) return undefined;
    const d = dOf(v.id);
    const picked = d.picks[v.id]?.[i.field];
    const agent = v.change.fieldChanges.find((f) => f.field === i.field)?.to;
    if (picked !== undefined && picked !== agent) return undefined;
    if (sourceOn(base) !== false) return undefined;
    return outOfSyncWith(titleOf(base));
  };
  const record = [
    `${p.course}`,
    `${STATUS.saved} ${stamp(p.savedAt)}${p.updatedAt ? ` · Updated ${stamp(p.updatedAt)}` : ''} · ${LINE.notInCanvas} · ${timezoneName(p.timezone)}`,
    ...done.map((v) => {
      const o = p.outcomes[v.id];
      const head = `\n[${label(o, v)}] ${beforeAfterText(v, dOf(v.id), p.timezone, o === 'saved')}`;
      // A known conflict goes in the record too, not only on screen.
      const warn = (o === 'dismissed' ? [] : mismatchesFor(v, dOf(v.id), sourceOn, o === 'saved')).map(
        (m) => `  ! ${outOfSyncWith(titleOf(m.sourceId))}`,
      );
      return [head, ...warn].join('\n');
    }),
    ...p.waiting.map((v) => `\n[${STATUS.open}] ${beforeAfterText(v, p.decisions, p.timezone, true, false)}`),
    `\nHistory`,
    ...p.history.map((h) => `  ${stamp(h.at)}  ${h.text}`),
  ].join('\n');
  const savedCount = done.filter((v) => p.outcomes[v.id] === 'saved').length;
  const anySaved = savedCount > 0;
  const heading = useRef<HTMLHeadingElement>(null);
  // Each save brings the receipt into view and focus, so the person sees it worked.
  useEffect(() => {
    const h = heading.current;
    if (!p.lastSave || !h) return;
    h.focus({ preventScroll: true });
    bringIntoView(h.closest('.bv-card'));
  }, [p.lastSave]);

  return (
    <BevelCard>
      <header className="flex items-start gap-3 border-b border-primary-100 bg-primary-50 px-4 py-3">
          <span className="flex h-5 w-8 flex-shrink-0 items-center justify-center">
            {anySaved ? <CheckCircle2 className="h-5 w-5 text-primary-700" aria-hidden /> : <BevelMark className="h-5 w-5 text-primary-700" />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <h3 ref={heading} tabIndex={-1} className="text-sm font-semibold focus:outline-none">
              {savedCount ? savedN(savedCount) : LINE.noneSaved}
            </h3>
            <RecordActions record={record} name={`${courseCode} changes ${p.savedAt.toISOString().slice(0, 10)}.txt`} />
            </div>
            <p className="text-xs text-neutral-600">
              {p.updatedAt && clock(p.updatedAt) !== time ? clock(p.updatedAt) : time}
              {anySaved && <> · {LINE.notInCanvas}</>} · {courseCode} · {timezoneName(p.timezone)}
            </p>
          </div>
      </header>
      <ul>
        {done.map((v) => {
          const o = p.outcomes[v.id];
          const off = o === 'dismissed' ? [] : mismatchesFor(v, dOf(v.id), sourceOn, o === 'saved');
          return (
            <li key={v.id} data-record={v.id} className="flex items-start gap-3 border-t px-4 py-3 first:border-t-0">
              <span className="flex h-5 w-8 flex-shrink-0 items-center justify-center">
                <OutcomeIcon outcome={o} view={v} />
              </span>
              <div className="min-w-0 flex-1">
                <p className={cn('text-sm', o === 'saved' ? 'font-semibold' : 'font-medium text-neutral-600')}>
                  {v.type === 'delete' ? `Delete “${v.title}”` : v.title}
                  <span className="ml-2 text-xs font-normal text-neutral-600">
                    {p.revising[v.id] ? STATUS.editing : label(o, v)}
                  </span>
                </p>
                <p className="text-xs text-neutral-600">
                  {o === 'saved' ? summarize(v, p.revising[v.id] ?? p.decisions, p.timezone) : TAG.unchanged}
                  {o === 'saved' && leftSettings(v, dOf(v.id), p.timezone).length > 0 && ` · ${FLAG.partial}`}
                </p>
                {o === 'saved' && v.type === 'settings' && guessLeans(v) && (
                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-medium text-amber-800">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                    {guessLeans(v)}
                    {!p.revising[v.id] && (
                      <button type="button" onClick={() => p.onRevise(v.id)} className="underline underline-offset-2 hover:text-amber-950">
                        {ACTION.edit}
                      </button>
                    )}
                  </p>
                )}
                {off.map((m) => (
                  <p key={m.hunk.hunk.id} className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-medium text-amber-800">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                    {outOfSyncWith(titleOf(m.sourceId))}
                    <button
                      type="button"
                      onClick={() => (m.whole ? p.onKeepOnly(v.id, m.hunk.hunk.id) : p.onKeepHunk(m.hunk.hunk.id, m.kind === 'missing'))}
                      className="underline underline-offset-2 hover:text-amber-950"
                    >
                      {m.kind === 'stale' ? ACTION.leave : ACTION.matchToo}
                    </button>
                  </p>
                ))}
                <RecordDetail label={o === 'saved' ? undefined : TAG.notApplied}>
                  <RecordBody view={v} d={dOf(v.id)} timezone={p.timezone} made={o === 'saved'} />
                </RecordDetail>
              </div>
              {o === 'saved' && !p.revising[v.id] && (
                <div className="-my-1 flex flex-wrap gap-x-1 gap-y-1">
                  {v.type !== 'delete' && (
                    <button type="button" data-adjust data-row-action onClick={() => p.onRevise(v.id)} className={cn(GHOST, 'mx-0 text-neutral-600 hover:text-foreground')}>
                      <Pencil className="h-3.5 w-3.5" aria-hidden />
                      {ACTION.edit}
                    </button>
                  )}
                  <button type="button" data-row-action onClick={() => p.onPutBack(v.id)} className={cn(GHOST, 'mx-0 text-neutral-600 hover:text-foreground')}>
                    <Undo2 className="h-3.5 w-3.5" aria-hidden />
                    {ACTION.undo}
                  </button>
                </div>
              )}
              {o !== 'saved' && (
                <div className="-my-1 flex">
                  <button
                    type="button"
                    data-row-action
                    onClick={() => (o === 'dismissed' ? p.onBringBack(v.id) : o === 'putBack' ? p.onSaveAgain(v.id) : p.onReconsider(v.id))}
                    className={cn(GHOST, 'mx-0 text-neutral-600 hover:text-foreground')}
                  >
                    <Undo2 className="h-3.5 w-3.5" aria-hidden />
                    {o === 'putBack' ? ACTION.redo : ACTION.reopen}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <History entries={p.history} />
    </BevelCard>
  );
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
  if (o === 'saved') return v.type === 'delete' ? STATUS.deleting : STATUS.saved;
  if (o === 'putBack') return STATUS.undone;
  if (o === 'dismissed') return STATUS.dismissed;
  return v.type === 'delete' ? STATUS.kept : STATUS.rejected;
}

function OutcomeIcon({ outcome, view }: { outcome: Outcome; view: ChangeView }) {
  const cls = 'h-4 w-4 flex-shrink-0';
  if (outcome === 'saved' && view.type === 'delete') return <Trash2 className={cn(cls, 'text-red-500')} aria-hidden />;
  if (outcome === 'saved') return <CheckCircle2 className={cn(cls, 'text-primary-600')} aria-hidden />;
  if (outcome === 'dismissed') return <CircleSlash className={cn(cls, 'text-neutral-400')} aria-hidden />;
  if (outcome === 'putBack') return <Undo2 className={cn(cls, 'text-neutral-500')} aria-hidden />;
  if (view.type === 'delete') return <StateLeft className={cn(cls, 'text-primary-600')} aria-hidden />;
  return <StateRejected className={cn(cls, 'text-red-600')} aria-hidden />;
}

/** The before and after for one line of the receipt, on request. */
function RecordDetail({ label, children }: { label?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={cn(GHOST, 'mt-0.5 gap-0.5 text-primary-700 hover:text-primary-900')}>
        {open ? ACTION.hide : ACTION.details}
        <ChevronDown className={cn('bv-chevron h-3.5 w-3.5', open && 'rotate-180')} aria-hidden />
      </button>
      <Collapse open={open}>
        <div className="mt-1.5 max-w-[45.25rem] space-y-1.5 rounded-xl border bg-white px-3 py-2 text-[13px] leading-5 text-neutral-800">
          {label && <p className="text-xs font-medium text-neutral-500">{label}:</p>}
          {children}
        </div>
      </Collapse>
    </>
  );
}

/** The same struck-out and highlighted look as the review, so the record reads like it. */
function RecordBody({ view, d, timezone, made }: { view: ChangeView; d: Decisions; timezone: string; made: boolean }) {
  if (view.type === 'delete')
    return (
      <ul className="space-y-0.5">
        {view.change.items.map((i) => (
          <li key={i.title} className="flex items-center gap-1.5">
            <Trash2 className="h-3.5 w-3.5 text-neutral-400" aria-hidden />
            {i.title} <span className="text-xs text-neutral-500">({i.type})</span>
          </li>
        ))}
      </ul>
    );
  const shown = made ? d : { ...d, undone: {}, picks: {} };
  const left = made ? leftSettings(view, d, timezone) : [];
  return (
    <>
      {view.type === 'settings' &&
        effectiveSettings(view, shown, timezone).map((s) => {
          const kept = left.find((l) => l.field === s.field);
          return (
            <p key={s.field}>
              <span className="text-neutral-500">{s.label}: </span>
              {kept ? (
                <>
                  {s.before} <span className="text-xs text-neutral-500">{TAG.unchanged}</span>
                </>
              ) : (
                <Suggestion before={s.before} after={s.after} />
              )}
            </p>
          );
        })}
      {view.hunks.map((h) => {
        const kept = !made || !d.undone[h.hunk.id];
        return (
          <p key={h.hunk.id}>
            <span className="text-neutral-500">
              {h.hunk.section ? `${h.hunk.section}: ` : view.type === 'settings' ? (view.noun === 'Assignment' ? 'Instructions: ' : 'Prompt: ') : ''}
            </span>
            <Suggestion before={h.hunk.before} after={h.hunk.after} kept={kept} />
            {!kept && <span className="ml-1 text-xs text-neutral-500">{TAG.unchanged}</span>}
          </p>
        );
      })}
    </>
  );
}

function stamp(d: Date) {
  return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${clock(d)}`;
}

function clock(d: Date) {
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function History({ entries }: { entries: HistoryEntry[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  // Appears once there's more than the first save to show, folding in rather than popping.
  return (
    <Collapse open={entries.length >= 2} appear={false}>
    <div ref={box} className="border-t py-2 pr-4 pl-[3.75rem] text-xs text-neutral-600">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          // Opening at the bottom of the chat: scroll just enough to show the whole list.
          // The list's own box already has its full height while the space for it grows.
          if (!open) window.setTimeout(() => reveal(list.current), 20);
          setOpen((v) => !v);
        }} className={cn(GHOST, 'gap-0.5 text-primary-700 hover:text-primary-900')}>
        {open ? ACTION.hideHistory : `${ACTION.history} (${entries.length})`}
        <ChevronDown className={cn('bv-chevron h-3.5 w-3.5', open && 'rotate-180')} aria-hidden />
      </button>
      <Collapse open={open} innerRef={list}>
        <ol className="mt-1 space-y-0.5">
          {entries.map((h, i) => (
            <li key={i} className="flex gap-3">
              <span className="w-16 flex-shrink-0 text-neutral-500 tabular-nums">{clock(h.at)}</span>
              <span>{h.text}</span>
            </li>
          ))}
        </ol>
      </Collapse>
    </div>
    </Collapse>
  );
}

function RecordActions({ record, name }: { record: string; name: string }) {
  return (
    <div className="flex flex-shrink-0 items-center gap-1">
      <CopyButton key={record} text={record} label={ACTION.copyRecord} className="mx-0" />
      <button
        type="button"
        onClick={() => download(name, record)}
        className={cn(GHOST, 'mx-0 text-neutral-600 hover:text-foreground')}
      >
        <Download className="h-3.5 w-3.5" aria-hidden />
        {ACTION.downloadRecord}
      </button>
    </div>
  );
}
