import { Check, Clock, Copy, HelpCircle, X } from 'lucide-react';
import { type KeyboardEvent, type ReactNode, useState } from 'react';
import { cn } from '@/lib/cn';
import type { Choice } from '../model/review';
import { type InlinePiece, inlineEdit } from '../model/textDiff';

/** Bevel's mark: a square with its top-left corner cut, as in the logo. */
export function BevelMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path fillRule="evenodd" d="M4.5 1H23v16h-6v6H1V4.5ZM5.5 5.5V17H17V5.5Z" fill="currentColor" />
    </svg>
  );
}

const CUT = 18;
const CHAMFER = (n: number) => `polygon(${n}px 0, 100% 0, 100% 100%, 0 100%, 0 ${n}px)`;

/**
 * A card with the logo's cut corner, the bevel the company is named for. The border is a
 * 1px outer layer clipped to the same shape, so the cut edge has a border too.
 */
export function BevelCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('bv-enter relative', className)}>
      <div
        className={cn('rounded-xl p-px', 'bg-neutral-300')}
        style={{ clipPath: CHAMFER(CUT) }}
      >
        <div className="overflow-hidden rounded-[11px] bg-card" style={{ clipPath: CHAMFER(CUT - 0.6) }}>
          {children}
        </div>
      </div>
    </div>
  );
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
    { id: 'approve', label: labels.approve, Icon: Check },
    ...(noHold ? [] : [{ id: undefined, label: 'Not yet', Icon: Clock }]),
    { id: 'reject', label: labels.reject, Icon: X },
  ];
  const current = options.findIndex((o) => o.id === value);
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
      role="radiogroup"
      aria-label={`Decision for ${title}`}
      onKeyDown={move}
      // One width for every row's control, so the columns line up and nothing shifts.
      className="inline-flex min-w-[16.75rem] rounded-lg border bg-muted/60 p-0.5"
    >
      {options.map((o, i) => {
        const on = value === o.id && (o.id !== undefined || held);
        return (
          <button
            key={o.label}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={i === (current >= 0 && (value !== undefined || held) ? current : 0) ? 0 : -1}
            onClick={() => onChange(o.id)}
            className={cn(
              'bv-press inline-flex h-7 flex-auto items-center justify-center gap-1 rounded-md px-2.5 text-xs font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-500',
              !on && 'text-neutral-600 hover:text-foreground',
              !on && o.id === 'approve' && waiting > 0 && 'bg-primary-50 text-primary-800 ring-1 ring-primary-200',
              on && o.id === 'approve' && (danger ? 'bg-red-600 text-white shadow-sm' : 'bg-primary-700 text-white shadow-sm'),
              on && o.id === undefined && 'bg-white text-neutral-900 shadow-sm ring-1 ring-neutral-300',
              on && o.id === 'reject' && 'bg-white text-neutral-900 shadow-sm ring-1 ring-neutral-300',
            )}
          >
            {o.id === 'approve' && waiting > 0 && !on ? (
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden />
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
  slate: 'border-neutral-200 bg-neutral-50 text-neutral-800 [&_svg]:text-neutral-500',
  amber: 'border-amber-200 bg-amber-50 text-amber-950 [&_svg]:text-amber-600',
  red: 'border-red-200 bg-red-50 text-red-950 [&_svg]:text-red-600',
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
    <div className={cn('rounded-lg border px-2.5 py-2 text-xs leading-snug', NOTE_TONES[tone], className)}>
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
        'inline-flex items-center gap-1 text-xs',
        // Facts are plain text; only what needs a decision from you gets a pill.
        tone === 'slate' && 'text-neutral-600 [&_svg]:text-neutral-500',
        tone === 'red' && 'font-medium text-red-700 [&_svg]:text-red-600',
        tone === 'amber' && cn('rounded-full border px-2 py-0.5 font-medium', NOTE_TONES.amber),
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
      <del className="mr-[3px] text-primary-900/70 decoration-primary-800 decoration-2">
        <span className="sr-only">Removed: </span>
        {piece.text}
      </del>
    );
  return (
    <ins className="rounded-sm bg-primary-50 px-0.5 text-primary-800 underline decoration-primary-500 decoration-[1.5px] underline-offset-[3px]">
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
  labels = ['Use this', 'Leave as is'],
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
    <div className={cn('inline-flex rounded-md border bg-muted/60 p-0.5 text-xs font-medium whitespace-nowrap', undecided && 'border-amber-300 ring-2 ring-amber-100')}>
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
              : 'text-neutral-500 hover:text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Copies text and says so for a moment. */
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
      className={cn('bv-press inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground', className)}
    >
      {done ? <Check className="h-3.5 w-3.5 text-primary-600" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
      {done ? 'Copied' : label}
    </button>
  );
}
