/**
 * Where each part of a proposal came from, measured against what the person typed.
 *
 *  - asked:   the person's request says this ("Tuesdays", "Zoom")
 *  - follows: the agent changed it to stay consistent with another change it made
 *  - unasked: nothing in the request covers it, so the person should look twice
 *
 * The data doesn't carry this, so it's worked out from the text. In the product the agent
 * should send it with each change; see NOTES.md.
 */
import type { AgentTurn, ProposedChange } from '@/data/types';
import { formatMonthDay } from './format';
import type { Hunk } from './textDiff';

export type Provenance =
  | { kind: 'asked' }
  | { kind: 'follows'; changeId: string; reason: string }
  | { kind: 'unasked' };

const STOP = new Set(
  'the and for with that this from your you are was were will into have has had been than then them they their there here what when which who also just only about make made want wants'.split(
    ' ',
  ),
);

function words(text: string): string[] {
  return (text.toLowerCase().match(/[a-z][a-z'’]+|\d+/g) ?? []).filter((w) => w.length >= 3 && !STOP.has(w));
}

/** Split the request into its sentences, each one an "ask". */
export function requestClauses(request: string): string[] {
  return request
    .split(/(?<=[.!?])\s+(?=[A-Z])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const KIND_WORDS: Record<ProposedChange['kind'], string[]> = {
  update_assignment: ['assignment'],
  update_discussion: ['discussion'],
  update_page: ['page', 'overview'],
  delete_module: ['delete', 'remove', 'module'],
};

/** The sentence of the request this change answers, if one clearly does. */
export function clauseFor(change: ProposedChange, request: string): string | undefined {
  const want = new Set([...words(change.title.replace(/\(.*?\)/g, '')), ...KIND_WORDS[change.kind]]);
  let best: { clause: string; score: number } | undefined;
  for (const clause of requestClauses(request)) {
    const have = new Set(words(clause));
    let score = 0;
    for (const w of want) if (have.has(w)) score++;
    if (score > 0 && (!best || score > best.score)) best = { clause, score };
  }
  return best && best.score >= 2 ? best.clause : undefined;
}

/** Classify one sentence-level edit inside a page or an assignment's instructions. */
export function hunkProvenance(hunk: Hunk, change: ProposedChange, turn: AgentTurn): Provenance {
  const tz = turn.course.timezone;
  // 1. Does it repeat a value another change sets? Then it follows from that change.
  for (const other of turn.changes) {
    if (other.id === change.id || (other.kind !== 'update_assignment' && other.kind !== 'update_discussion'))
      continue;
    const due = other.fieldChanges.find((f) => f.field === 'due_at');
    if (typeof due?.to === 'string' && mentions(hunk, other.title)) {
      const day = formatMonthDay(due.to, tz);
      if (hunk.after.includes(day) && !hunk.before.includes(day)) {
        return { kind: 'follows', changeId: other.id, reason: `I changed this to match ${other.title}’s new due date` };
      }
    }
  }
  // 2. A body edit on an assignment whose submission type changes is there to match it.
  if (change.kind === 'update_assignment' || change.kind === 'update_discussion') {
    if (change.fieldChanges.some((f) => f.field === 'submission_types')) {
      return { kind: 'follows', changeId: change.id, reason: 'I reworded this so the instructions match the new way to submit' };
    }
  }
  // 3. Otherwise: do the new words come from the request?
  const removed = new Set(words(hunk.before));
  const fresh = words(hunk.after).filter((w) => !removed.has(w));
  const asked = new Set(words(turn.request));
  return fresh.some((w) => asked.has(w)) ? { kind: 'asked' } : { kind: 'unasked' };
}

function mentions(hunk: Hunk, title: string): boolean {
  return hunk.after.toLowerCase().includes(title.toLowerCase());
}

/**
 * Notes the agent attaches about choices it had to make. Today's API has no field for these;
 * this is the one thing in the prototype written by hand, standing in for what the agent
 * would say. Keyed by change id and field.
 */
export interface Interpretation {
  changeId: string;
  field: string;
  /** What the person said that left room for doubt. */
  quote: string;
  /** Other reasonable readings, as raw values for the field. */
  alternatives: { value: string; why: string }[];
  why: string;
  /** The change the guess leans on: if that one doesn't go ahead, the reasoning changes. */
  dependsOn?: string;
}

export function interpretations(turn: AgentTurn): Interpretation[] {
  const out: Interpretation[] = [];
  for (const change of turn.changes) {
    if (change.kind !== 'update_discussion') continue;
    const due = change.fieldChanges.find((f) => f.field === 'due_at');
    if (typeof due?.to !== 'string' || !/that wednesday/i.test(turn.request)) continue;
    const weekBefore = new Date(new Date(due.to).getTime() - 7 * 86_400_000).toISOString();
    const assignment = turn.changes.find((c) => c.kind === 'update_assignment');
    out.push({
      changeId: change.id,
      field: 'due_at',
      quote: 'due that Wednesday',
      why: 'the Wednesday before Lab Report 1’s new due date',
      alternatives: [{ value: weekBefore, why: 'the Wednesday of Lab Report 1’s original due week' }],
      dependsOn: assignment?.id,
    });
  }
  return out;
}
