/**
 * Compares two bodies of course HTML the way a reader would: line by line (headings,
 * paragraphs, list items), then sentence by sentence inside a changed line. Each changed
 * sentence becomes a "hunk" the person can keep or undo on its own.
 */
import { diffArrays, diffWords } from 'diff';

export type LineKind = 'h2' | 'h3' | 'h4' | 'p' | 'li';

export interface Line {
  kind: LineKind;
  /** For list items: which list they sit in and whether it's numbered. */
  list?: { id: number; ordered: boolean };
  text: string;
}

export interface Hunk {
  id: string;
  /** What's there today. Empty for a pure addition. */
  before: string;
  /** What the agent proposes. Empty for a pure removal. */
  after: string;
  /** The nearest heading above the hunk, to say where on the page it is. */
  section?: string;
}

export type Segment = { type: 'same'; text: string } | { type: 'hunk'; hunk: Hunk };

export interface DiffLine {
  kind: LineKind;
  list?: Line['list'];
  segments: Segment[];
}

export interface BodyDiff {
  lines: DiffLine[];
  hunks: Hunk[];
  totalLines: number;
  changedLines: number;
  /** True when headings, paragraphs and lists are the same, so only wording changes. */
  sameStructure: boolean;
}

const HEADINGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

export function parseLines(html: string): Line[] {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  const lines: Line[] = [];
  let listId = 0;
  for (const el of Array.from(doc.body.children)) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'ul' || tag === 'ol') {
      listId += 1;
      for (const li of Array.from(el.children)) {
        lines.push({ kind: 'li', list: { id: listId, ordered: tag === 'ol' }, text: clean(li.textContent) });
      }
    } else if (HEADINGS.has(tag)) {
      lines.push({ kind: tag === 'h2' || tag === 'h1' ? 'h2' : tag === 'h3' ? 'h3' : 'h4', text: clean(el.textContent) });
    } else {
      const text = clean(el.textContent);
      if (text) lines.push({ kind: 'p', text });
    }
  }
  return lines;
}

function clean(s: string | null): string {
  return (s ?? '').replace(/\s+/g, ' ').trim();
}

/**
 * Split prose into sentences. A sentence ends at . ! or ? followed by a space and a capital
 * letter, or at the end. That keeps "p.m.," and ".docx" intact.
 */
export function splitSentences(text: string): string[] {
  const out: string[] = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if ('.!?'.includes(text[i]) && /\s/.test(text[i + 1] ?? '') && /[A-Z"“(]/.test(text[i + 2] ?? '')) {
      out.push(text.slice(start, i + 1).trim());
      start = i + 1;
    }
  }
  const rest = text.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}

export function diffBodies(currentHtml: string, proposedHtml: string, idPrefix: string): BodyDiff {
  const a = parseLines(currentHtml);
  const b = parseLines(proposedHtml);
  const key = (l: Line) => `${l.kind}|${l.text}`;
  const parts = diffArrays(a.map(key), b.map(key));

  const lines: DiffLine[] = [];
  const hunks: Hunk[] = [];
  let ai = 0;
  let bi = 0;
  let section: string | undefined;
  let changedLines = 0;
  const nextId = () => `${idPrefix}-${hunks.length + 1}`;

  const pushHunk = (before: string, after: string): Segment => {
    const hunk: Hunk = { id: nextId(), before, after, section };
    hunks.push(hunk);
    return { type: 'hunk', hunk };
  };

  for (let p = 0; p < parts.length; p++) {
    const part = parts[p];
    if (!part.added && !part.removed) {
      for (let k = 0; k < part.value.length; k++) {
        const line = b[bi];
        if (line.kind !== 'li' && line.kind !== 'p') section = line.text;
        lines.push({ kind: line.kind, list: line.list, segments: [{ type: 'same', text: line.text }] });
        ai++;
        bi++;
      }
      continue;
    }
    // Gather a run of removed lines followed by added lines (or either alone).
    const removed = part.removed ? a.slice(ai, ai + part.value.length) : [];
    if (part.removed) ai += part.value.length;
    let added: Line[] = [];
    const next = part.removed ? parts[p + 1] : part;
    if (next?.added) {
      added = b.slice(bi, bi + next.value.length);
      bi += next.value.length;
      if (part.removed) p++;
    }
    const pairs = Math.max(removed.length, added.length);
    for (let k = 0; k < pairs; k++) {
      const old = removed[k];
      const neu = added[k];
      changedLines++;
      if (old && neu) {
        lines.push({ kind: neu.kind, list: neu.list, segments: diffSentencesInLine(old.text, neu.text, pushHunk) });
      } else if (neu) {
        lines.push({ kind: neu.kind, list: neu.list, segments: [pushHunk('', neu.text)] });
      } else if (old) {
        lines.push({ kind: old.kind, list: old.list, segments: [pushHunk(old.text, '')] });
      }
    }
  }

  const shape = (ls: Line[]) => ls.map((l) => `${l.kind}${l.list?.ordered ? 'o' : ''}`).join(',');
  return { lines, hunks, totalLines: b.length, changedLines, sameStructure: shape(a) === shape(b) };
}

function diffSentencesInLine(
  before: string,
  after: string,
  pushHunk: (before: string, after: string) => Segment,
): Segment[] {
  const sa = splitSentences(before);
  const sb = splitSentences(after);
  const parts = diffArrays(sa, sb);
  const segments: Segment[] = [];
  for (let p = 0; p < parts.length; p++) {
    const part = parts[p];
    if (!part.added && !part.removed) {
      segments.push({ type: 'same', text: part.value.join(' ') });
      continue;
    }
    const removed = part.removed ? part.value : [];
    const next = part.removed ? parts[p + 1] : part;
    let added: string[] = [];
    if (next?.added) {
      added = next.value;
      if (part.removed) p++;
    }
    // Pair the first new sentence with what it replaces; any extra new sentence is its own
    // addition, so the person can keep the rewrite but drop a sentence the agent added.
    if (removed.length > 0 && added.length > 0) {
      segments.push(pushHunk(removed.join(' '), added[0]));
      for (const extra of added.slice(1)) segments.push(pushHunk('', extra));
    } else if (added.length > 0) {
      for (const s of added) segments.push(pushHunk('', s));
    } else {
      segments.push(pushHunk(removed.join(' '), ''));
    }
  }
  return segments;
}

export interface InlinePiece {
  type: 'same' | 'removed' | 'added';
  text: string;
}

/**
 * Show a replaced sentence as one readable edit: the shared start and end stay plain, the
 * middle shows what goes and what comes in. Easier to read than a word-by-word diff.
 */
export function inlineEdit(before: string, after: string): InlinePiece[] {
  if (!before) return [{ type: 'added', text: after }];
  if (!after) return [{ type: 'removed', text: before }];
  // Word by word reads best when the edit is one or two swaps ("Paste" → "Upload"). Past
  // that it turns to confetti, so fall back to one swap of the whole changed middle.
  const pieces = coalesce(diffWords(before, after));
  const runs = pieces.filter((x, i) => x.type !== 'same' && (i === 0 || pieces[i - 1].type === 'same')).length;
  if (runs <= 2) return pieces;
  return swapMiddle(before, after);
}

/**
 * Merge a word diff into readable runs: a removed and an added piece per run, and a lone
 * shared "." or space between two edits counts as part of the edit, not as common text.
 */
function coalesce(parts: { value: string; added?: boolean; removed?: boolean }[]): InlinePiece[] {
  const out: InlinePiece[] = [];
  let rem = '';
  let add = '';
  const flush = () => {
    if (rem) out.push({ type: 'removed', text: rem });
    if (add) out.push({ type: 'added', text: add });
    rem = '';
    add = '';
  };
  parts.forEach((part, i) => {
    if (part.removed) rem += part.value;
    else if (part.added) add += part.value;
    else {
      const between = (rem || add) && i < parts.length - 1 && part.value.trim().length <= 1;
      if (between) {
        rem += part.value;
        add += part.value;
      } else {
        flush();
        out.push({ type: 'same', text: part.value });
      }
    }
  });
  flush();
  return out;
}

function swapMiddle(before: string, after: string): InlinePiece[] {
  const wa = before.split(/(\s+)/);
  const wb = after.split(/(\s+)/);
  let pre = 0;
  while (pre < wa.length && pre < wb.length && wa[pre] === wb[pre]) pre++;
  let suf = 0;
  while (
    suf < wa.length - pre &&
    suf < wb.length - pre &&
    wa[wa.length - 1 - suf] === wb[wb.length - 1 - suf]
  )
    suf++;
  // Words often end in punctuation ("5" vs "12" is fine; "Hall." vs "Zoom." shares the period).
  let midA = wa.slice(pre, wa.length - suf).join('');
  let midB = wb.slice(pre, wb.length - suf).join('');
  let tail = wb.slice(wb.length - suf).join('');
  const punct = /[.,;:!?]$/;
  const pa = midA.match(punct)?.[0];
  if (pa && midB.endsWith(pa)) {
    midA = midA.slice(0, -1);
    midB = midB.slice(0, -1);
    tail = pa + tail;
  }
  const pieces: InlinePiece[] = [];
  const head = wb.slice(0, pre).join('');
  if (head) pieces.push({ type: 'same', text: head });
  if (midA.trim()) pieces.push({ type: 'removed', text: midA });
  if (midB.trim()) pieces.push({ type: 'added', text: midB });
  if (tail) pieces.push({ type: 'same', text: tail });
  return pieces;
}

/**
 * The words that differ, with one word of lead-in so they read on their own:
 * "February 5" / "February 12" rather than "5" / "12".
 */
export function changedPhrase(before: string, after: string, side: 'before' | 'after'): string {
  const pieces = inlineEdit(before, after);
  const want = side === 'before' ? 'removed' : 'added';
  const i = pieces.findIndex((p) => p.type === want);
  if (i < 0) return side === 'before' ? before : after;
  let lead = '';
  for (let j = i - 1; j >= 0; j--) {
    if (pieces[j].type === 'same') {
      lead = pieces[j].text.trimEnd().split(/\s+/).pop() ?? '';
      break;
    }
  }
  return `${lead ? `${lead} ` : ''}${pieces[i].text.trim()}`;
}
