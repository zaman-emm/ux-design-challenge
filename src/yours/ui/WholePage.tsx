import { ChevronDown } from './icons';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { Collapse } from './Collapse';
import type { Decisions, PageView } from '../model/review';
import type { DiffLine } from '../model/textDiff';
import { GHOST, Suggestion } from './parts';
import { ACTION } from '../model/copy';

/**
 * The whole page, with the changes marked like suggestions so nothing taken out is missed, or
 * clean, exactly as students will read it after saving.
 */
export function WholePage({ view, decisions: given }: { view: PageView; decisions: Decisions }) {
  const [open, setOpen] = useState(false);
  const [clean, setClean] = useState(false);
  // A rejected page reads exactly as it is today.
  const decisions =
    given.choice[view.id] === 'reject'
      ? { ...given, undone: Object.fromEntries(view.hunks.map((h) => [h.hunk.id, true])) }
      : given;
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(GHOST, 'gap-0.5 text-primary-700 hover:text-primary-900')}
      >
        {ACTION.wholePage}
        <ChevronDown className={cn('bv-chevron h-3.5 w-3.5', open && 'rotate-180')} aria-hidden />
      </button>
      <Collapse open={open}>
        <div className="mt-1 overflow-hidden rounded-xl border">
          <div className="border-b px-3 py-2">
          <div role="radiogroup" aria-label="How to show the page" className="bv-seg inline-flex gap-1 rounded-lg border bg-muted/60 p-[3px] text-xs">
            {[
              { on: false, label: ACTION.changesMarked },
              { on: true, label: ACTION.studentView },
            ].map((o) => (
              <button
                key={o.label}
                type="button"
                role="radio"
                aria-checked={clean === o.on}
                onClick={() => setClean(o.on)}
                className={cn(
                  'bv-press rounded px-2 py-0.5 font-medium',
                  clean === o.on ? 'bg-white text-neutral-900 shadow-sm ring-1 ring-neutral-300' : 'text-neutral-500 hover:bg-white/70 hover:text-neutral-900',
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
          </div>
        <div className="course-html bg-white px-5 py-4">
          {groupLines(view.body.lines).map((block, i) =>
            block.list ? (
              block.list.ordered ? (
                <ol key={i}>{block.lines.map((l, j) => <li key={j}><LineText line={l} decisions={decisions} clean={clean} /></li>)}</ol>
              ) : (
                <ul key={i}>{block.lines.map((l, j) => <li key={j}><LineText line={l} decisions={decisions} clean={clean} /></li>)}</ul>
              )
            ) : (
              <Block key={i} line={block.lines[0]} decisions={decisions} clean={clean} />
            ),
          )}
        </div>
        </div>
      </Collapse>
    </div>
  );
}

function groupLines(lines: DiffLine[]): { list?: DiffLine['list']; lines: DiffLine[] }[] {
  const out: { list?: DiffLine['list']; lines: DiffLine[] }[] = [];
  for (const line of lines) {
    const last = out[out.length - 1];
    if (line.list && last?.list?.id === line.list.id) last.lines.push(line);
    else out.push({ list: line.list, lines: [line] });
  }
  return out;
}

function Block({ line, decisions, clean }: { line: DiffLine; decisions: Decisions; clean: boolean }) {
  const text = <LineText line={line} decisions={decisions} clean={clean} />;
  if (line.kind === 'h2') return <h2>{text}</h2>;
  if (line.kind === 'h3' || line.kind === 'h4') return <h3>{text}</h3>;
  return <p>{text}</p>;
}

function LineText({ line, decisions, clean }: { line: DiffLine; decisions: Decisions; clean: boolean }) {
  return (
    <>
      {line.segments.map((s, i) => (
        <span key={i}>
          {i > 0 && ' '}
          {s.type === 'same' ? (
            s.text
          ) : clean ? (
            decisions.undone[s.hunk.id] ? s.hunk.before : s.hunk.after
          ) : (
            <Suggestion before={s.hunk.before} after={s.hunk.after} kept={!decisions.undone[s.hunk.id]} />
          )}
        </span>
      ))}
    </>
  );
}
