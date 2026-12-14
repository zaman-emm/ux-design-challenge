import { Check, Clock, Copy, HelpCircle, Trash2, X } from './icons';
import { type KeyboardEvent, type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import type { Choice } from '../model/review';
import { type InlinePiece, inlineEdit } from '../model/textDiff';
import { ACTION } from '../model/copy';

/** Bevel's mark: a square with its top-left corner cut, as in the logo. */
export function BevelMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path fillRule="evenodd" d="M4.5 1H23v16h-6v6H1V4.5ZM5.5 5.5V17H17V5.5Z" fill="currentColor" />
    </svg>
  );
}

/**
 * The card a proposal or record sits in: level 1 of the container scale (16px corners, one
 * neutral border, flat). The Bevel mark in its header is the brand; the card itself stays plain.
 */
export function BevelCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('bv-enter bv-card overflow-hidden rounded-2xl border border-neutral-300 bg-[#fdfdfd]', className)}>{children}</div>;
}

/**
 * The three-way decision on a change, as a radio group: one tab stop, arrow keys move
 * between the options, Space or Enter chooses (manual activation).
 */
export function DecisionControl({
  value,
  onChange,
  labels,
  danger,
  title,
  waiting = 0,
  held = false,
  noHold = false,
}: {
  /** "Not yet" was chosen on purpose. Until then no option shows as chosen. */
  held?: boolean;
  /** Adjusting a saved change: keep it (with edits) or undo it; "Not yet" would mean nothing. */
  noHold?: boolean;
  /** Approve was pressed but questions are open: show it as pending. */
  waiting?: number;
  value: Choice;
  onChange: (c: Choice) => void;
  labels: { approve: string; reject: string };
  danger?: boolean;
  title: string;
}) {
  const options: { id: Choice; label: string; Icon: typeof Check }[] = [
    { id: 'approve', label: labels.approve, Icon: danger ? Trash2 : Check },
    { id: undefined, label: ACTION.hold, Icon: Clock },
    { id: 'reject', label: labels.reject, Icon: X },
  ];
  const current = options.findIndex((o) => o.id === value);
  // The chip behind the chosen option. It slides between options, so it's one element drawn
  // under the buttons rather than a background on each.
  // Approve pressed with questions still open: the chip slides to Approve in a light tint, and
  // fills once the questions are answered.
  const pending = waiting > 0 && value === undefined;
  const chosen = pending ? 0 : options.findIndex((o) => value === o.id && (o.id !== undefined || held));
  const tone =
    chosen < 0 ? undefined : pending ? 'waiting' : chosen === 0 ? (danger ? 'delete' : 'approve') : chosen === 1 ? 'hold' : danger ? 'keep' : 'reject';
  // Keeps its last color while it fades out, so it doesn't turn blank first.
  const [lastTone, setLastTone] = useState(tone);
  if (tone && tone !== lastTone) setLastTone(tone);
  const group = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  const shownAt = useRef(-1);
  useLayoutEffect(() => {
    const t = thumb.current;
    const b = group.current?.querySelectorAll<HTMLElement>('[role="radio"]')[chosen];
    if (!t || !b) {
      shownAt.current = -1;
      return;
    }
    // Appearing from no choice: land in place, then fade in. Changing choice: slide.
    const appearing = shownAt.current < 0;
    if (appearing) t.setAttribute('data-instant', '');
    t.style.translate = `${b.offsetLeft}px 0`;
    t.style.width = `${b.offsetWidth}px`;
    if (appearing) {
      void t.offsetWidth;
      t.removeAttribute('data-instant');
    }
    shownAt.current = chosen;
  }, [chosen]);
  const move = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const buttons = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    const from = Array.from(buttons).indexOf(document.activeElement as HTMLButtonElement);
    const at = from >= 0 ? from : current;
    // Arrows only move focus, and don't wrap: choosing takes a deliberate Space, Enter or
    // click. Approving can confirm a guess or mark a deletion, so it shouldn't happen in
    // passing while someone tabs and arrows through the card.
    const next = Math.min(Math.max(at + step, 0), options.length - 1);
    buttons[next]?.focus();
  };
  return (
    <div
      ref={group}
      role="radiogroup"
      aria-label={`Decision for ${title}`}
      onKeyDown={move}
      // One width for every row's control, so the columns line up and nothing shifts. The 4px
      // gap keeps a hovered option's fill and the chosen chip apart: each sits inside its own
      // slot, inset 4px from the track (3px padding + 1px border), so 4px segments nest in the
      // 8px track.
      className="bv-seg grid w-[19rem] grid-cols-[1fr_5.25rem_1fr] gap-1 rounded-lg border bg-muted/60 p-[3px]"
    >
      <span ref={thumb} className="bv-thumb" data-tone={lastTone} data-shown={tone ? '' : undefined} aria-hidden />
      {options.map((o, i) => {
        const on = value === o.id && (o.id !== undefined || held);
        return (
          <button
            key={o.label}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={i === (current >= 0 && (value !== undefined || held) ? current : danger ? 1 : 0) ? 0 : -1}
            onClick={() => onChange(o.id)}
            // Adjusting a saved change: "Not yet" means nothing, but its slot stays so nothing shifts.
            disabled={noHold && o.id === undefined}
            className={cn(
              'bv-press relative inline-flex h-6 items-center justify-center gap-1 rounded px-2 text-xs font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-500',
              // Hover previews the chosen chip, in the color that choice would take; pressing
              // settles it (scale 0.97 from bv-press). No grey pressed state.
              !on && 'text-neutral-600 hover:bg-white/70 hover:text-neutral-900 disabled:pointer-events-none disabled:opacity-40',
              !on && o.id === 'approve' && !danger && 'hover:bg-primary-50 hover:text-primary-800',
              !on && o.id === 'approve' && danger && 'hover:bg-red-50 hover:text-red-700',
              // Reject previews red, like Approve previews blue. On a delete, "Don't delete" is the
              // safe choice, so it stays neutral and red stays with Delete.
              !on && o.id === 'reject' && !danger && 'hover:bg-red-50 hover:text-red-700',
              !on && o.id === 'reject' && danger && 'hover:bg-primary-50 hover:text-primary-800',
              !on && o.id === 'approve' && waiting > 0 && 'text-primary-800 hover:bg-transparent',
              // Chosen: only the text changes here; the chip behind it carries the fill.
              on && o.id === 'approve' && 'text-white',
              on && o.id === undefined && 'text-neutral-900',
              on && o.id === 'reject' && (danger ? 'text-primary-800' : 'text-red-700'),
            )}
          >
            {o.id === 'approve' && waiting > 0 && !on ? (
              <span className="flex h-3.5 w-3.5 items-center justify-center" aria-hidden>
                <span className="h-2 w-2 rounded-full bg-amber-500" />
              </span>
            ) : (
              <o.Icon className="h-3.5 w-3.5" aria-hidden />
            )}
            {/* Same label while waiting on checks, so the control never changes width. */}
            {o.label}
            {o.id === 'approve' && waiting > 0 && !on && <span className="sr-only">{` after ${waiting} ${waiting === 1 ? 'check' : 'checks'}`}</span>}
          </button>
        );
      })}
    </div>
  );
}

const NOTE_TONES = {
  slate: 'border-border bg-white text-neutral-800 [&_svg]:text-neutral-500',
  amber: 'border-amber-200 bg-amber-50 text-amber-950 [&_svg]:text-amber-600',
  red: 'border-red-200 bg-red-50 text-red-950 [&_svg]:text-red-600',
};
/** The same tones drawn as an inset ring, so a note's text sits 12px in, like the panels. */
const NOTE_RINGS = {
  slate: 'ring-border bg-white text-neutral-800 [&>p>svg]:text-neutral-500',
  amber: 'ring-amber-200 bg-amber-50 text-amber-950 [&>p>svg]:text-amber-600',
  red: 'ring-red-200 bg-red-50 text-red-950 [&>p>svg]:text-red-600',
};

export function Note({
  tone,
  Icon = HelpCircle,
  label,
  children,
  className,
}: {
  tone: keyof typeof NOTE_TONES;
  Icon?: typeof Check;
  label: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('rounded-xl px-3 py-2.5 text-xs leading-5 ring-1 ring-inset', NOTE_RINGS[tone], className)}>
      <p className="flex items-center gap-1.5 font-medium">
        <Icon className="h-3.5 w-3.5 flex-shrink-0" aria-hidden />
        {label}
      </p>
      {children && <div className="mt-0.5 pl-5 opacity-90">{children}</div>}
    </div>
  );
}

/** A small rounded flag in a collapsed row. */
export function Flag({ tone, children, onClick }: { tone: keyof typeof NOTE_TONES; children: ReactNode; onClick?: () => void }) {
  // A flag that asks something opens the row where it's answered.
  const Tag = onClick ? 'button' : 'span';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        onClick && 'bv-press cursor-pointer hover:border-amber-400',
        'bv-pop inline-flex h-6 items-center gap-1 text-xs',
        // Facts are plain text; only what needs a decision from you gets a pill.
        tone === 'slate' && 'text-neutral-600 [&_svg]:text-neutral-500',
        tone === 'red' && 'font-medium text-red-700 [&_svg]:text-red-600',
        tone === 'amber' && cn('rounded-xl border px-2 font-medium', NOTE_TONES.amber),
      )}
    >
      {children}
    </Tag>
  );
}

/** A sentence as a Google Docs suggestion: what goes is struck through, what comes in is marked. */
export function Suggestion({ before, after, kept = true }: { before: string; after: string; kept?: boolean }) {
  if (!kept) return before ? <span>{before}</span> : null;
  return (
    <>
      {inlineEdit(before, after).map((piece, i) => (
        <Piece key={i} piece={piece} />
      ))}
    </>
  );
}

function Piece({ piece }: { piece: InlinePiece }) {
  if (piece.type === 'same') return <span>{piece.text}</span>;
  if (piece.type === 'removed')
    return (
      // Light diff highlights, kept off Bevel blue, which marks what Bevel decided on its own.
      // Pale tints with dark text, so they never compete with Reject and Delete.
      <del className="mr-[3px] rounded bg-red-100 px-0.5 text-red-950 decoration-[oklch(0.4_0_0)] decoration-[1.5px]">
        <span className="sr-only">Removed: </span>
        {piece.text}
      </del>
    );
  return (
    <ins className="rounded bg-green-100 px-0.5 text-green-950 no-underline">
      <span className="sr-only">Added: </span>
      {piece.text}
    </ins>
  );
}

/** Keep / undo for one sentence inside a change. */
export function KeepToggle({
  kept,
  onChange,
  disabled,
  undecided,
  labels = [ACTION.use, ACTION.leave],
}: {
  /** What the two choices say, e.g. "Add it" / "Don't add" for a new sentence. */
  labels?: [string, string];
  kept: boolean;
  onChange: (kept: boolean) => void;
  disabled?: boolean;
  /** Neither option chosen yet: the person has to answer. */
  undecided?: boolean;
}) {
  return (
    // Same track as the decision control: a 4px gap keeps a hovered option's fill clear of the
    // chosen chip, and the 4px inset keeps the 4px segments concentric with the 8px track.
    <div className={cn('bv-seg grid w-42 grid-cols-2 gap-1 rounded-lg border bg-muted/60 p-[3px] text-xs font-medium whitespace-nowrap', undecided && 'border-amber-300 ring-2 ring-amber-100')}>
      {[
        { on: true, label: labels[0] },
        { on: false, label: labels[1] },
      ].map((o) => (
        <button
          key={o.label}
          type="button"
          disabled={disabled}
          aria-pressed={!undecided && kept === o.on}
          onClick={() => onChange(o.on)}
          className={cn(
            'bv-press rounded px-2 py-0.5 disabled:opacity-50',
            !undecided && kept === o.on
              ? 'bg-white font-medium text-neutral-900 shadow-sm ring-1 ring-neutral-300'
              : 'text-neutral-500 hover:bg-white/70 hover:text-neutral-900',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Copies text and says so for a moment. */
/** Every text button: a 28px container on hover, 8px corners, so each one reads as pressable. */
export const GHOST = 'bv-press -mx-2 inline-flex h-7 items-center gap-1.5 rounded-lg px-2 text-xs hover:bg-muted';

export function CopyButton({ text, label, className }: { text: string; label: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(text).catch(() => undefined);
        setDone(true);
        window.setTimeout(() => setDone(false), 1600);
      }}
      className={cn(GHOST, 'text-muted-foreground hover:text-foreground', className)}
    >
      {done ? <Check className="h-3.5 w-3.5 text-primary-600" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
      {/* Both labels share one cell, so "Copied" doesn't change the button's width. */}
      <span className="grid justify-items-start text-left">
        <span className={cn('col-start-1 row-start-1', done && 'invisible')}>{label}</span>
        <span className={cn('col-start-1 row-start-1', !done && 'invisible')} aria-live="polite">
          {done ? ACTION.copied : ''}
        </span>
      </span>
    </button>
  );
}
