import { htmlDiff } from '@benedicte/html-diff';
import { diffLines } from 'diff';
import {
  Bold,
  Code,
  Eye,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Pencil,
  Underline,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { cn } from '@/lib/cn';

interface Props {
  current: string;
  proposed: string;
  onEdited: () => void;
}

/** A body of HTML to review: edit the proposal, or compare it with what is there now. */
export function BodyView({ current, proposed, onEdited }: Props) {
  const [mode, setMode] = useState<'edit' | 'compare'>('compare');
  const [format, setFormat] = useState<'rendered' | 'html'>('rendered');

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between border-b px-3 py-2">
        <div className="flex items-center gap-2">
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'edit', label: 'Edit', Icon: Pencil },
              { value: 'compare', label: 'Compare', Icon: Eye },
            ]}
          />
          {mode === 'edit' && <Toolbar />}
        </div>
        {mode === 'compare' && (
          <Segmented
            value={format}
            onChange={setFormat}
            options={[
              { value: 'rendered', label: 'Rendered', Icon: Eye },
              { value: 'html', label: 'HTML', Icon: Code },
            ]}
          />
        )}
      </div>

      {mode === 'edit' ? (
        <div
          contentEditable
          suppressContentEditableWarning
          onInput={onEdited}
          className="course-html min-h-[24rem] px-8 py-6 outline-none"
          // Safe: the HTML is our own mock data.
          dangerouslySetInnerHTML={{ __html: proposed }}
        />
      ) : format === 'rendered' ? (
        <RenderedCompare current={current} proposed={proposed} />
      ) : (
        <SourceCompare current={current} proposed={proposed} />
      )}
    </div>
  );
}

function RenderedCompare({ current, proposed }: { current: string; proposed: string }) {
  const merged = useMemo(() => htmlDiff(current, proposed), [current, proposed]);
  return (
    <div className="grid grid-cols-2 divide-x">
      {(['current', 'proposed'] as const).map((side) => (
        <div key={side} className="flex flex-col">
          <div className="border-b bg-muted/30 px-4 py-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              {side === 'current' ? 'Current' : 'Proposed'}
              <span
                className={cn('inline-block h-2 w-2 rounded-full', side === 'current' ? 'bg-red-400' : 'bg-emerald-400')}
                aria-hidden
              />
              <span className="font-normal normal-case tracking-normal opacity-70">
                {side === 'current' ? 'removals highlighted' : 'additions highlighted'}
              </span>
            </span>
          </div>
          <div
            className={cn('course-html diff-preview px-5 py-4', `diff-side-${side}`)}
            // Safe: the HTML is our own mock data.
            dangerouslySetInnerHTML={{ __html: merged }}
          />
        </div>
      ))}
    </div>
  );
}

function SourceCompare({ current, proposed }: { current: string; proposed: string }) {
  const parts = useMemo(() => diffLines(current, proposed), [current, proposed]);
  return (
    <pre className="overflow-x-auto px-4 py-3 font-mono text-xs leading-5">
      {parts.map((part, i) =>
        part.value
          .replace(/\n$/, '')
          .split('\n')
          .map((line, j) => (
            <div
              // Index keys are fine: the diff never reorders.
              key={`${i}-${j}`}
              className={cn(
                'whitespace-pre-wrap px-2',
                part.added && 'bg-emerald-50 text-emerald-900',
                part.removed && 'bg-red-50 text-red-900',
              )}
            >
              <span className="mr-2 select-none text-muted-foreground">
                {part.added ? '+' : part.removed ? '-' : ' '}
              </span>
              {line}
            </div>
          )),
      )}
    </pre>
  );
}

function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; Icon: typeof Eye }[];
}) {
  return (
    <div className="inline-flex rounded-md border bg-muted/40 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            'inline-flex h-7 items-center gap-1 rounded px-2.5 text-xs',
            value === o.value ? 'bg-background font-medium shadow-sm' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <o.Icon className="h-3.5 w-3.5" aria-hidden />
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Formatting buttons. Decorative in this exercise. */
const TOOLBAR: [string, typeof Eye][][] = [
  [
    ['Bold', Bold],
    ['Italic', Italic],
    ['Underline', Underline],
  ],
  [
    ['Heading 1', Heading1],
    ['Heading 2', Heading2],
    ['Heading 3', Heading3],
  ],
  [
    ['Bulleted list', List],
    ['Numbered list', ListOrdered],
  ],
];

function Toolbar() {
  return (
    <div className="flex items-center gap-0.5 border-l pl-2">
      {TOOLBAR.map((group, g) => (
        <div key={group[0][0]} className="flex items-center gap-0.5">
          {g > 0 && <span className="mx-1 h-4 w-px bg-border" />}
          {group.map(([name, Icon]) => (
            <span
              key={name}
              title={name}
              className="flex h-7 w-7 items-center justify-center rounded text-muted-foreground"
            >
              <Icon className="h-3.5 w-3.5" aria-hidden />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
