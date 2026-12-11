import { Check, Clock, CornerDownRight, HelpCircle, Link2, Sparkles, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { cn } from '@/lib/cn';
import type { Choice } from '../model/review';
import type { Provenance } from '../model/provenance';
import { type InlinePiece, inlineEdit } from '../model/textDiff';

/** Bevel's mark: a square with its top-left corner cut, as in the logo. */
export function BevelMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path fillRule="evenodd" d="M4.5 1H23v16h-6v6H1V4.5ZM5.5 5.5V17H17V5.5Z" fill="currentColor" />
    </svg>
  );
}

const CHAMFER = (n: number) => `polygon(${n}px 0, 100% 0, 100% 100%, 0 100%, 0 ${n}px)`;

/** A card with the logo's cut corner. The border is drawn by a 1px outer layer. */
export function BevelCard({ children, className, tone = 'default' }: { children: ReactNode; className?: string; tone?: 'default' | 'done' }) {
  return (
    <div className={cn('drop-shadow-[0_1px_2px_rgb(0_0_0/0.06)]', className)}>
      <div
        className={cn('rounded-xl p-px', tone === 'done' ? 'bg-emerald-200' : 'bg-neutral-200')}
        style={{ clipPath: CHAMFER(14) }}
      >
        <div className="overflow-hidden rounded-[11px] bg-card" style={{ clipPath: CHAMFER(13.6) }}>
          {children}
        </div>
      </div>
    </div>
  );
}

/** The three-way decision on a change. Clicking the pressed option again clears it. */
export function DecisionControl({
  value,
  onChange,
  labels,
  danger,
  title,
}: {
  value: Choice;
  onChange: (c: Choice) => void;
  labels: { approve: string; reject: string };
  danger?: boolean;
  title: string;
}) {
  const options: { id: Choice; label: string; Icon: typeof Check }[] = [
    { id: 'approve', label: labels.approve, Icon: Check },
    { id: undefined, label: 'Not yet', Icon: Clock },
    { id: 'reject', label: labels.reject, Icon: X },
  ];
  return (
    <div role="radiogroup" aria-label={`Decision for ${title}`} className="inline-flex rounded-lg border bg-muted/60 p-0.5">
      {options.map((o) => {
        const on = value === o.id;
        return (
          <button
            key={o.label}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={(e) => {
              e.stopPropagation();
              onChange(o.id);
            }}
            className={cn(
              'inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-primary-500',
              !on && 'text-muted-foreground hover:text-foreground',
              on && o.id === 'approve' && (danger ? 'bg-red-600 text-white shadow-sm' : 'bg-primary-700 text-white shadow-sm'),
              on && o.id === undefined && 'bg-white text-foreground shadow-sm',
              on && o.id === 'reject' && 'bg-white text-foreground shadow-sm',
            )}
          >
            <o.Icon className="h-3.5 w-3.5" aria-hidden />
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Where a sentence came from, in Bevel's own voice. */
export function ProvenanceNote({ p, followsTitle }: { p: Provenance; followsTitle?: string }) {
  if (p.kind === 'asked')
    return (
      <Note tone="sky" Icon={CornerDownRight} label="From your request">
        This is the edit you asked for.
      </Note>
    );
  if (p.kind === 'follows')
    return (
      <Note tone="slate" Icon={Link2} label={followsTitle ? `Goes with ${followsTitle}` : 'Goes with your request'}>
        {p.reason}. You didn’t ask for this line, so I’m flagging it.
      </Note>
    );
  return (
    <Note tone="amber" Icon={Sparkles} label="I added this">
      Your request didn’t mention it. Keep it only if it’s right.
    </Note>
  );
}

const NOTE_TONES = {
  sky: 'border-primary-200 bg-primary-50/70 text-primary-900 [&_svg]:text-primary-600',
  slate: 'border-neutral-200 bg-neutral-50 text-neutral-800 [&_svg]:text-neutral-500',
  amber: 'border-amber-200 bg-amber-50 text-amber-950 [&_svg]:text-amber-600',
  violet: 'border-violet-200 bg-violet-50 text-violet-950 [&_svg]:text-violet-600',
  red: 'border-red-200 bg-red-50 text-red-950 [&_svg]:text-red-600',
  green: 'border-emerald-200 bg-emerald-50 text-emerald-950 [&_svg]:text-emerald-600',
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
      <p className="flex items-center gap-1.5 font-semibold">
        <Icon className="h-3.5 w-3.5 flex-shrink-0" aria-hidden />
        {label}
      </p>
      {children && <div className="mt-0.5 pl-5 opacity-90">{children}</div>}
    </div>
  );
}

/** A small rounded flag in a collapsed row. */
export function Flag({ tone, children }: { tone: keyof typeof NOTE_TONES; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-px text-[11px] font-medium', NOTE_TONES[tone])}>
      {children}
    </span>
  );
}

/** A sentence as a Google Docs suggestion: what goes is struck through, what comes in is marked. */
export function Suggestion({ before, after, kept = true }: { before: string; after: string; kept?: boolean }) {
  if (!kept) return <span>{before || <em className="text-muted-foreground">(nothing here today)</em>}</span>;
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
      <del className="rounded-sm bg-red-50 px-0.5 text-red-700 decoration-red-400 decoration-1">
        <span className="sr-only">Removed: </span>
        {piece.text}
      </del>
    );
  return (
    <ins className="rounded-sm bg-emerald-100/80 px-0.5 text-emerald-900 no-underline">
      <span className="sr-only">Added: </span>
      {piece.text}
    </ins>
  );
}

/** Keep / undo for one sentence inside a change. */
export function KeepToggle({ kept, onChange, disabled }: { kept: boolean; onChange: (kept: boolean) => void; disabled?: boolean }) {
  return (
    <div className="inline-flex rounded-md border bg-white p-0.5 text-[11px] font-medium">
      {[
        { on: true, label: 'Keep edit' },
        { on: false, label: 'Leave as is' },
      ].map((o) => (
        <button
          key={o.label}
          type="button"
          disabled={disabled}
          aria-pressed={kept === o.on}
          onClick={() => onChange(o.on)}
          className={cn(
            'rounded px-2 py-0.5 transition-colors disabled:opacity-50',
            kept === o.on ? 'bg-neutral-900 text-white' : 'text-muted-foreground hover:text-foreground',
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
      className={cn('inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground', className)}
    >
      {done ? <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden /> : null}
      {done ? 'Copied' : label}
    </button>
  );
}
