import { ACTION, FLAG, LINE, TAG, outOfSyncWith } from './copy';
/**
 * The review's view model: everything the UI shows, derived once from the agent's turn, plus
 * the shape of the person's decisions.
 */
import type { AgentTurn, ModuleDeletion, PageEdit, TypedEdit } from '@/data/types';
import { BODY_FIELDS, describeSetting, plural, type SettingLine, timezoneName } from './format';
import { type Interpretation, interpretations, type Provenance, clauseFor, hunkProvenance } from './provenance';
import { type BodyDiff, diffBodies, type Hunk } from './textDiff';

export interface HunkView {
  hunk: Hunk;
  provenance: Provenance;
}

interface Base {
  id: string;
  number: number;
  title: string;
  /** The sentence of the person's request this answers. */
  clause?: string;
}

export interface SettingsView extends Base {
  type: 'settings';
  change: TypedEdit;
  noun: 'Assignment' | 'Discussion';
  settings: SettingLine[];
  body: BodyDiff;
  hunks: HunkView[];
  interpretation?: Interpretation;
  published: boolean;
}

export interface PageView extends Base {
  type: 'page';
  change: PageEdit;
  body: BodyDiff;
  hunks: HunkView[];
}

export interface DeleteView extends Base {
  type: 'delete';
  change: ModuleDeletion;
  /** Items in this turn's other changes that share a name with something being deleted. */
  namesakes: string[];
}

export type ChangeView = SettingsView | PageView | DeleteView;

const TERM_SUFFIX = /\s*\((?:Fall|Spring|Summer|Winter) \d{4}\)\s*$/;

export function buildViews(turn: AgentTurn): ChangeView[] {
  const tz = turn.course.timezone;
  const notes = interpretations(turn);
  return turn.changes.map((change, i): ChangeView => {
    const base = { id: change.id, number: i + 1, title: change.title, clause: clauseFor(change, turn.request) };
    switch (change.kind) {
      case 'update_assignment':
      case 'update_discussion': {
        const body = diffBodies(change.currentBodyHtml, change.proposedBodyHtml, change.id);
        return {
          ...base,
          type: 'settings',
          change,
          noun: change.kind === 'update_assignment' ? 'Assignment' : 'Discussion',
          settings: change.fieldChanges
            .filter((f) => !BODY_FIELDS.has(f.field))
            .map((f) => describeSetting(f.field, f.from, f.to, tz)),
          body,
          hunks: body.hunks.map((hunk) => ({ hunk, provenance: hunkProvenance(hunk, change, turn) })),
          interpretation: notes.find((n) => n.changeId === change.id),
          published: change.fields.published === true,
        };
      }
      case 'update_page': {
        const body = diffBodies(change.currentHtml, change.proposedHtml, change.id);
        return {
          ...base,
          type: 'page',
          change,
          body,
          hunks: body.hunks.map((hunk) => ({ hunk, provenance: hunkProvenance(hunk, change, turn) })),
        };
      }
      case 'delete_module': {
        const others = new Set(turn.changes.filter((c) => c.id !== change.id).map((c) => c.title));
        const namesakes = change.items
          .map((item) => item.title.replace(TERM_SUFFIX, ''))
          .filter((t) => others.has(t));
        return { ...base, title: change.title, type: 'delete', change, namesakes };
      }
    }
  });
}

/**
 * approve, reject, or not yet decided. Undecided changes are held: saving leaves them in the
 * card for later, so a person can check one with faculty and save the rest.
 *
 * A change starts approved only when every part of it traces back to the request. Anything
 * the agent guessed, added on its own, or that deletes content starts undecided, so nothing
 * unconfirmed is saved by default.
 */
export type Choice = 'approve' | 'reject' | undefined;

export interface Decisions {
  choice: Record<string, Choice>;
  /** Hunk id → kept? Missing means kept. */
  undone: Record<string, boolean>;
  /** Change id → field → value the person picked instead of the agent's. */
  picks: Record<string, Record<string, unknown>>;
  /** Hunk ids the person has explicitly kept or left as is. */
  reviewed: Record<string, boolean>;
  /** Changes the person tried to approve while checks were open: approved once they're done. */
  armed: Record<string, boolean>;
  /** Changes the person put on "Not yet" on purpose, as opposed to not having looked yet. */
  held?: Record<string, boolean>;
}

export function initialDecisions(views: ChangeView[]): Decisions {
  const choice: Record<string, Choice> = {};
  for (const v of views) choice[v.id] = needsALook(v).length === 0 ? 'approve' : undefined;
  return { choice, undone: {}, picks: {}, reviewed: {}, armed: {} };
}

/**
 * Why a change can't be approved on the agent's word alone. Empty when it can. Given the
 * person's decisions, only the reasons they haven't dealt with yet are returned.
 */
export function needsALook(v: ChangeView, d?: Decisions): string[] {
  const reasons: string[] = [];
  if (v.type === 'delete') reasons.push('it deletes content');
  if (v.type === 'settings' && v.interpretation && !(d && v.interpretation.field in (d.picks[v.id] ?? {})))
    reasons.push('I had to guess a date');
  if (v.type !== 'delete' && v.hunks.some((h) => h.provenance.kind === 'unasked' && !d?.reviewed[h.hunk.id]))
    reasons.push('I added a sentence you didn’t ask for');
  return reasons;
}

/**
 * The checks that must be answered before a change can be approved: a guess to confirm and
 * sentences the agent added on its own. (A deletion needs no check, just the choice.)
 */
export function openChecks(v: ChangeView, d: Decisions): string[] {
  return v.type === 'delete' ? [] : needsALook(v, d);
}

/** Approve any change that was waiting only on its checks. */
export function settle(views: ChangeView[], d: Decisions): Decisions {
  let next = d;
  for (const v of views) {
    if (next.armed[v.id] && openChecks(v, next).length === 0) {
      next = {
        ...next,
        choice: { ...next.choice, [v.id]: 'approve' },
        armed: { ...next.armed, [v.id]: false },
      };
    }
  }
  return next;
}

export function keptHunks(view: SettingsView | PageView, d: Decisions): HunkView[] {
  return view.hunks.filter((h) => !d.undone[h.hunk.id]);
}

export interface Tally {
  edits: number;
  deletes: number;
  undecided: number;
  /** Edits the person rejected. */
  skipped: number;
  /** Deletions the person declined: the module is kept. */
  kept: number;
}

export function tally(views: ChangeView[], d: Decisions): Tally {
  const t: Tally = { edits: 0, deletes: 0, undecided: 0, skipped: 0, kept: 0 };
  for (const v of views) {
    const c = d.choice[v.id];
    if (c === undefined) t.undecided++;
    else if (c === 'reject') {
      if (v.type === 'delete') t.kept++;
      else t.skipped++;
    }
    else if (v.type === 'delete') t.deletes++;
    else if (leavesNothing(v, d)) t.skipped++;
    else t.edits++;
  }
  return t;
}

/** The settings as they'd be after saving, with any value the person picked instead. */
export function effectiveSettings(view: SettingsView, d: Decisions, timezone: string): SettingLine[] {
  const picks = d.picks[view.id] ?? {};
  return view.change.fieldChanges
    .filter((f) => !BODY_FIELDS.has(f.field))
    .map((f) => describeSetting(f.field, f.from, f.field in picks ? picks[f.field] : f.to, timezone));
}

/** Every setting and sentence of the change is left as is: approving it would change nothing. */
export function leavesNothing(view: ChangeView, d: Decisions): boolean {
  if (view.type === 'delete') return false;
  if (keptHunks(view, d).length > 0) return false;
  if (view.type === 'page') return true;
  return view.change.fieldChanges.filter((f) => !BODY_FIELDS.has(f.field)).every((f) => settingLeft(view, d, f.field));
}

/** Did the person choose to leave this one setting as it is, while approving the rest? */
export function settingLeft(view: ChangeView, d: Decisions, field: string): boolean {
  if (view.type !== 'settings') return false;
  const f = view.change.fieldChanges.find((c) => c.field === field);
  const picks = d.picks[view.id] ?? {};
  return !!f && field in picks && JSON.stringify(picks[field]) === JSON.stringify(f.from);
}

/** Settings the person left as they are, with what Bevel had suggested for each. */
export function leftSettings(view: ChangeView, d: Decisions, timezone: string) {
  if (view.type !== 'settings') return [];
  const asked = effectiveSettings(view, { ...d, picks: {} }, timezone);
  return effectiveSettings(view, d, timezone)
    .map((s, i) => ({ ...s, suggested: asked[i]?.after ?? '' }))
    .filter((s) => settingLeft(view, d, s.field));
}

/**
 * A confirmed date guess whose reason is gone: it leaned on another change's new date, and that
 * date is definitely not moving (rejected, or its due date left as is).
 */
export function guessShaky(view: ChangeView, all: ChangeView[], d: Decisions): ChangeView | undefined {
  if (view.type !== 'settings' || !view.interpretation?.dependsOn) return undefined;
  const i = view.interpretation;
  const picked = d.picks[view.id]?.[i.field];
  const agent = view.change.fieldChanges.find((f) => f.field === i.field)?.to;
  if (picked === undefined || picked !== agent) return undefined;
  const base = all.find((v) => v.id === i.dependsOn);
  if (!base) return undefined;
  const c = d.choice[base.id];
  return c === 'reject' || (c === 'approve' && settingLeft(base, d, 'due_at')) ? base : undefined;
}

/** One line that says what a change does, in the person's terms. */
export function summarize(view: ChangeView, d: Decisions, timezone: string): string {
  // One template for every change: "Label: value" for settings, counts for text, items for a delete.
  switch (view.type) {
    case 'settings': {
      const parts = effectiveSettings(view, d, timezone)
        .filter((s) => !settingLeft(view, d, s.field))
        .map((s) => `${s.label}: ${s.after}`);
      const kept = keptHunks(view, d).length;
      if (kept > 0) parts.push(`${view.noun === 'Assignment' ? 'Instructions' : 'Prompt'}: ${plural(kept, 'edit')}`);
      return parts.length ? parts.join(' · ') : TAG.unchanged;
    }
    case 'page': {
      const kept = keptHunks(view, d);
      if (kept.length === 0) return TAG.unchanged;
      const changed = kept.filter((h) => h.hunk.before !== '').length;
      const added = kept.length - changed;
      return [changed ? plural(changed, 'edit') : '', added ? plural(added, 'addition') : ''].filter(Boolean).join(' · ');
    }
    case 'delete':
      return plural(view.change.items.length, 'item');
  }
}

/** A rejected change keeps everything as it is. */
export function staysAs(): string {
  return TAG.unchanged;
}

export const ITEM_NOUNS: Record<string, string> = {
  page: 'a page',
  assignment: 'an assignment',
  discussion: 'a discussion',
  quiz: 'a quiz',
  file: 'a file',
};

export function listJoin(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** Plain-text before/after for one change, to paste into an email to faculty or keep. */
export function beforeAfterText(view: ChangeView, d: Decisions, timezone: string, made = true, _decided = true): string {
  // Same tags as the screen, in brackets. One line per setting or sentence: "Label: before → after [tag]".
  void _decided;
  const lines: string[] = [];
  const sentences = (v: SettingsView | PageView) => {
    for (const h of v.hunks) {
      const where = h.hunk.section ? `${h.hunk.section}: ` : '';
      const before = h.hunk.before ? `"${h.hunk.before}"` : '(none)';
      const after = h.hunk.after ? `"${h.hunk.after}"` : '(none)';
      const origin = h.provenance.kind === 'asked' ? TAG.requested : h.provenance.kind === 'follows' ? TAG.related : TAG.added;
      lines.push(
        made && d.undone[h.hunk.id]
          ? `  ${where}${before} [${TAG.notApplied}: ${after}]`
          : `  ${where}${before} → ${after} [${origin}]`,
      );
    }
  };
  switch (view.type) {
    case 'settings': {
      lines.push(`${view.title} · ${view.noun}`);
      const picks = d.picks[view.id] ?? {};
      const agent = describeSettingsAsProposed(view, timezone);
      effectiveSettings(view, d, timezone).forEach((s, i) => {
        if (made && settingLeft(view, d, s.field)) {
          lines.push(`  ${s.label}: ${s.before} [${TAG.notApplied}: ${agent[i]?.after}]`);
          return;
        }
        const guess = view.interpretation?.field === s.field;
        const tag = guess ? ` [${s.field in picks ? TAG.confirmed : TAG.guess}]` : '';
        lines.push(`  ${s.label}: ${s.before} → ${s.after}${tag}`);
      });
      sentences(view);
      break;
    }
    case 'page':
      lines.push(`${view.title} · Page`);
      sentences(view);
      break;
    case 'delete':
      lines.push(`${view.title} · Module [${FLAG.permanent}]`);
      for (const i of view.change.items) lines.push(`  ${TAG.deleted}: ${i.title} (${i.type})`);
      break;
  }
  return lines.join('\n');
}

function describeSettingsAsProposed(view: SettingsView, timezone: string): SettingLine[] {
  return effectiveSettings(view, { choice: {}, undone: {}, picks: {}, reviewed: {}, armed: {} }, timezone);
}

export function saveLabel(t: Tally): string {
  // One template: Save, with how many changes it makes. Deletes count as changes.
  const n = t.edits + t.deletes;
  return n > 0 ? `${ACTION.save} ${plural(n, 'change')}` : ACTION.save;
}

/**
 * A sentence written to match another change has to move with that change. It's out of step
 * when it's kept but the other change won't happen ("stale": the page says Feb 12, the
 * assignment stays due Feb 5), or left as is while the other change goes ahead ("missing": the
 * page still says Feb 5, the assignment is now due Feb 12).
 *
 * `sourceOn` says whether the other change is going ahead: true, false, or undefined while
 * the person hasn't decided (no warning then).
 */
export interface Mismatch {
  hunk: HunkView;
  kind: 'stale' | 'missing';
  sourceId: string;
  /** True when the whole change is off, not just this sentence. */
  whole: boolean;
}

export function mismatchesFor(
  view: ChangeView,
  d: Decisions,
  sourceOn: (changeId: string) => boolean | undefined,
  /** Is this change itself going ahead? A rejected page keeps its old sentences too. */
  viewOn = true,
): Mismatch[] {
  if (view.type === 'delete') return [];
  const out: Mismatch[] = [];
  for (const h of view.hunks) {
    const p = h.provenance;
    if (p.kind !== 'follows' || p.changeId === view.id) continue;
    const on = sourceOn(p.changeId);
    const kept = viewOn && !d.undone[h.hunk.id];
    // The other change not decided yet still counts: saving this alone leaves the two apart.
    if (on === undefined) {
      if (kept) out.push({ hunk: h, kind: 'stale', sourceId: p.changeId, whole: false });
      continue;
    }
    if (kept && !on) out.push({ hunk: h, kind: 'stale', sourceId: p.changeId, whole: false });
    if (!kept && on) out.push({ hunk: h, kind: 'missing', sourceId: p.changeId, whole: !viewOn });
  }
  return out;
}

/**
 * A short note in plain prose for the professor: what will change, with the old wording
 * for comparison, and the one question Bevel still needs answered. Turned-down changes
 * and sentences left as is are left out, so it reads like a plan rather than a diff.
 */
export function professorNote(
  views: ChangeView[],
  d: Decisions,
  course: string,
  timezone: string,
  /** Changes already rejected, undone or set aside: listed so the professor doesn't assume them done. */
  setAside: ChangeView[] = [],
): string {
  // Fixed sections and one line template per item, with the same tags as the screen.
  const confirm: string[] = [];
  const changes: string[] = [];
  const notChanging = setAside.map((v) => v.title);
  // Part of the plan: approved, or still undecided (undecided changes are described as planned).
  const going = (id: string) => {
    const src = views.find((x) => x.id === id);
    return !!src && !setAside.includes(src) && d.choice[id] !== 'reject' && !settingLeft(src, d, 'due_at');
  };
  const titleOf = (id: string) => [...views, ...setAside].find((x) => x.id === id)?.title ?? '';
  const sentence = (v: ChangeView, h: HunkView) => {
    const where = h.hunk.section ? ` · ${h.hunk.section}` : '';
    const sync =
      h.provenance.kind === 'follows' && h.provenance.changeId !== v.id && !going(h.provenance.changeId)
        ? ` [${outOfSyncWith(titleOf(h.provenance.changeId))}]`
        : '';
    return `- ${v.title}${where}: ${h.hunk.before ? `"${h.hunk.before}"` : '(none)'} → ${h.hunk.after ? `"${h.hunk.after}"` : '(none)'}${sync}`;
  };
  for (const v of views) {
    if (d.choice[v.id] === 'reject') {
      notChanging.push(v.title);
      continue;
    }
    if (v.type === 'delete') {
      const ask = d.choice[v.id] === undefined;
      (ask ? confirm : changes).push(
        `- ${v.title}: ${ACTION.delete.toLowerCase()}, with ${plural(v.change.items.length, 'item')}${ask ? '?' : ''} [${FLAG.permanent}]${v.namesakes.length ? ` · ${TAG.notAffected}: ${v.namesakes.join(', ')}` : ''}`,
      );
      continue;
    }
    if (v.type === 'settings') {
      const picks = d.picks[v.id] ?? {};
      const asProposed = describeSettingsAsProposed(v, timezone);
      effectiveSettings(v, d, timezone).forEach((s, n) => {
        const i = v.interpretation;
        if (settingLeft(v, d, s.field)) confirm.push(`- ${v.title} · ${s.label}: ${asProposed[n]?.after}? [${TAG.notApplied}; ${s.before} for now]`);
        else if (i?.field === s.field && !(s.field in picks)) {
          const f = v.change.fieldChanges.find((c) => c.field === i.field);
          const read = (x: unknown) => describeSetting(i.field, f?.from, x, timezone).after;
          confirm.push(`- ${v.title} · ${s.label}: ${[read(f?.to), ...i.alternatives.map((a) => read(a.value))].join(' or ')}? You asked: "${i.quote}" [${TAG.guess}: ${read(f?.to)}]`);
        } else if (s.before !== s.after) {
          const shaky = i?.field === s.field ? guessShaky(v, [...views, ...setAside], d) : undefined;
          changes.push(`- ${v.title} · ${s.label}: ${s.before} → ${s.after}${shaky ? ` [${outOfSyncWith(shaky.title)}]` : ''}`);
        }
      });
    }
    for (const h of keptHunks(v, d)) {
      if (h.provenance.kind === 'unasked' && !d.reviewed[h.hunk.id]) confirm.push(`${sentence(v, h)}? [${TAG.added}]`);
      else changes.push(sentence(v, h));
    }
  }
  const section = (title: string, lines: string[]) => (lines.length ? [`${title}\n${lines.join('\n')}`] : []);
  const out = [
    `${course.split(':')[0]} · ${timezoneName(timezone)}`,
    ...section('To confirm', confirm),
    ...section('Changes', changes),
    ...section('Not changing', notChanging.map((t) => `- ${t}`)),
    `${LINE.notInCanvas}.`,
  ];
  // One apostrophe style: data strings use curly ones.
  return out.join('\n\n').replace(/’/g, "'");
}

/** Put one change's decisions back to an earlier snapshot, leaving the others alone. */
/** True when nothing about a change differs from the snapshot taken when adjusting began. */
export function unchangedSince(views: ChangeView[], id: string, d: Decisions, snap: Decisions): boolean {
  const v = views.find((x) => x.id === id);
  const hunkIds = v && v.type !== 'delete' ? v.hunks.map((h) => h.hunk.id) : [];
  return (
    d.choice[id] === snap.choice[id] &&
    JSON.stringify(d.picks[id] ?? {}) === JSON.stringify(snap.picks[id] ?? {}) &&
    hunkIds.every((h) => !!d.undone[h] === !!snap.undone[h])
  );
}

export function restoreChange(views: ChangeView[], id: string, d: Decisions, snap: Decisions): Decisions {
  const v = views.find((x) => x.id === id);
  const hunkIds = v && v.type !== 'delete' ? v.hunks.map((h) => h.hunk.id) : [];
  const pick = <T,>(cur: Record<string, T>, old: Record<string, T>, keys: string[]) => {
    const next = { ...cur };
    for (const k of keys) {
      if (k in old) next[k] = old[k];
      else delete next[k];
    }
    return next;
  };
  return {
    choice: pick(d.choice, snap.choice, [id]),
    armed: pick(d.armed, snap.armed, [id]),
    picks: pick(d.picks, snap.picks, [id]),
    undone: pick(d.undone, snap.undone, hunkIds),
    reviewed: pick(d.reviewed, snap.reviewed, hunkIds),
    // Everything else stands as it is now, including "Not yet" on other changes.
    held: pick(d.held ?? {}, snap.held ?? {}, [id]),
  };
}

