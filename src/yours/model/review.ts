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

/** One line that says what a change does, in the person's terms. */
export function summarize(view: ChangeView, d: Decisions, timezone: string): string {
  switch (view.type) {
    case 'settings': {
      const parts = effectiveSettings(view, d, timezone)
        .filter((s) => !settingLeft(view, d, s.field))
        .map((s) => {
        // A guess keeps its question mark until the person picks a date.
        const guess = view.interpretation?.field === s.field && !(s.field in (d.picks[view.id] ?? {})) ? '?' : '';
        if (s.field === 'due_at') return s.after === 'No due date' ? 'no due date' : `due ${s.after}${guess}`;
        if (s.field === 'submission_types') return `students ${s.after.toLowerCase()}`;
        return s.after.charAt(0).toLowerCase() + s.after.slice(1);
      });
      const kept = keptHunks(view, d).length;
      if (kept > 0) parts.push(view.noun === 'Assignment' ? 'instructions reworded to match' : 'prompt reworded');
      if (parts.length === 0) return 'Nothing changes';
      const text = parts.join(' · ');
      return text.charAt(0).toUpperCase() + text.slice(1);
    }
    case 'page': {
      const kept = keptHunks(view, d);
      if (kept.length === 0) return 'Nothing on the page changes';
      const where = [...new Set(kept.map((h) => h.hunk.section).filter(Boolean))].map((s) => `“${s}”`);
      const changed = kept.filter((h) => h.hunk.before !== '').length;
      const added = kept.length - changed;
      const what = [
        changed > 0 ? `${plural(changed, 'sentence')} change${changed === 1 ? 's' : ''}` : '',
        added > 0 ? `${added} ${added === 1 ? 'is' : 'are'} added` : '',
      ]
        .filter(Boolean)
        .join(' and ');
      return `${what}, under ${listJoin(where)}. The rest of the page stays word for word.`;
    }
    case 'delete': {
      const kinds = view.change.items.map((i) => ITEM_NOUNS[i.type]);
      return `Removes the module and the ${plural(kinds.length, 'item')} in it: ${listJoin(kinds)}`;
    }
  }
}

/** What a turned-down change leaves in place, in the same shape as its summary. */
export function staysAs(view: ChangeView, d: Decisions, timezone: string): string {
  switch (view.type) {
    case 'settings': {
      const parts = effectiveSettings(view, d, timezone).map((s) => {
        if (s.field === 'due_at') return s.before === 'No due date' ? 'no due date' : `due ${s.before}`;
        if (s.field === 'submission_types') return `students ${s.before.toLowerCase()}`;
        return s.before.charAt(0).toLowerCase() + s.before.slice(1);
      });
      return parts.length ? `Stays ${parts.join(' · ')}` : 'Stays as it is';
    }
    case 'page':
      return 'The page stays word for word';
    case 'delete':
      return 'The module and everything in it stay';
  }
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
export function beforeAfterText(view: ChangeView, d: Decisions, timezone: string, made = true, decided = true): string {
  const lines: string[] = [];
  const keptByFor = (id: string) =>
    !made ? '' : !decided ? '; not decided yet' : d.reviewed[id] ? '; used by you' : '; approved by you with the change';
  const sentences = (v: SettingsView | PageView, indent: string) => {
    for (const h of v.hunks) {
      const where = h.hunk.section ? ` (under “${h.hunk.section}”)` : '';
      if (made && d.undone[h.hunk.id]) {
        lines.push(
          h.hunk.before
            ? `${indent}Left as is${where}: Bevel suggested “${h.hunk.after || '(remove it)'}”${decided ? '; you kept the original' : ''}`
            : `${indent}Not added${where}: Bevel suggested adding “${h.hunk.after}”`,
        );
        continue;
      }
      const origin =
        h.provenance.kind === 'asked'
          ? 'from your request'
          : h.provenance.kind === 'follows'
            ? `${h.provenance.reason.replace(/^I /, 'Bevel ')}, not in the request${keptByFor(h.hunk.id)}`
            : `added by Bevel, not in the request${keptByFor(h.hunk.id)}`;
      lines.push(
        `${indent}Before${where}: ${h.hunk.before || '(nothing)'}`,
        `${indent}After:  ${h.hunk.after || '(removed)'}  [${origin}]`,
      );
    }
  };
  switch (view.type) {
    case 'settings': {
      lines.push(`${view.title} (${view.noun.toLowerCase()})`);
      const picks = d.picks[view.id] ?? {};
      const agent = describeSettingsAsProposed(view, timezone);
      effectiveSettings(view, d, timezone).forEach((s, i) => {
        if (settingLeft(view, d, s.field)) {
          lines.push(`  ${s.label}: ${s.before}, left as is [Bevel suggested ${agent[i]?.after}; you kept it]`);
          return;
        }
        const overridden = s.field in picks && agent[i]?.after !== s.after;
        const guessed = view.interpretation?.field === s.field && !overridden;
        const confirmed = s.field in picks;
        const tag = overridden
          ? ` [your pick; Bevel suggested ${agent[i].after}]`
          : guessed
            ? ` [Bevel’s reading of “${view.interpretation?.quote}”${confirmed ? ', confirmed by you' : ', not yet confirmed'}]`
            : '';
        lines.push(`  ${s.label}: ${s.before} → ${s.after}${tag}`);
      });
      sentences(view, '  ');
      break;
    }
    case 'page':
      lines.push(`${view.title} (page)`);
      sentences(view, '  ');
      break;
    case 'delete':
      lines.push(`Delete module “${view.title}” (can’t be undone once sent to Canvas), with:`);
      for (const i of view.change.items) lines.push(`  - ${i.title} (${i.type})`);
      break;
  }
  return lines.join('\n');
}

function describeSettingsAsProposed(view: SettingsView, timezone: string): SettingLine[] {
  return effectiveSettings(view, { choice: {}, undone: {}, picks: {}, reviewed: {}, armed: {} }, timezone);
}

export function saveLabel(t: Tally): string {
  const { edits, deletes } = t;
  if (edits === 0 && deletes === 0) {
    const no = t.skipped + t.kept;
    if (no === 0) return 'Nothing approved yet';
    return t.undecided > 0 ? `Save ${no === 1 ? 'that answer' : `${no} answers`} (no changes)` : 'Finish without changes';
  }
  const parts: string[] = [];
  if (edits > 0) parts.push(`Save ${plural(edits, 'change')}`);
  if (deletes > 0) parts.push(`${edits > 0 ? 'mark' : 'Mark'} ${plural(deletes, 'module')} for deletion`);
  return parts.join(' and ');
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
  /** Changes already turned down, undone or set aside: named so the professor doesn't assume them done. */
  setAside: ChangeView[] = [],
): string {
  const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
  const paras: string[] = [];
  const questions: string[] = [];
  const notDoing = [...setAside];
  const going = (id: string) => {
    const src = views.find((x) => x.id === id);
    return !!src && d.choice[id] === 'approve' && !settingLeft(src, d, 'due_at');
  };
  const NOUNS: Record<string, string> = { due_at: 'due date', points_possible: 'points', submission_types: 'way to submit' };
  for (const v of views) {
    if (d.choice[v.id] === 'reject') {
      notDoing.push(v);
      continue;
    }
    if (v.type === 'settings') {
      const bits = effectiveSettings(v, d, timezone)
        .filter((s) => !settingLeft(v, d, s.field) && s.before !== s.after)
        .map((s) => {
          if (s.field === 'due_at')
            return `due ${s.after} (${s.before === 'No due date' ? 'it had no due date' : `it was ${s.before}`})`;
          if (s.field === 'points_possible') return `worth ${s.after} (it was ${lower(s.before)})`;
          if (s.field === 'submission_types') return `students will ${lower(s.after)} (they used to ${lower(s.before)})`;
          return `${lower(s.after)} (it was ${lower(s.before)})`;
        });
      const reworded = keptHunks(v, d).length > 0;
      const held = leftSettings(v, d, timezone).map(
        (l) => `I've left the ${NOUNS[l.field] ?? l.label.toLowerCase()} at ${l.before} for now, rather than ${l.suggested}.`,
      );
      if (bits.length === 0 && !reworded && held.length === 0) continue;
      let text = bits.length ? `${v.title}: ${listJoin(bits)}.` : `${v.title}:`;
      if (held.length) text += ` ${held.join(' ')}`;
      if (reworded) text += ` The ${v.noun === 'Assignment' ? 'instructions' : 'prompt'} will read differently to match:`;
      paras.push(text + quoteHunks(keptHunks(v, d)));
      const i = v.interpretation;
      if (i && !(i.field in (d.picks[v.id] ?? {}))) {
        const f = v.change.fieldChanges.find((c) => c.field === i.field);
        const read = (x: unknown) => describeSetting(i.field, f?.from, x, timezone).after;
        // Each date with its reason, so the professor can answer without opening anything.
        const options = [`${read(f?.to)} (${i.why})`, ...i.alternatives.map((a) => `${read(a.value)} (${a.why})`)];
        questions.push(`For ${v.title}, "${i.quote}": did you mean ${options.join(' or ')}? I'll hold it until you confirm.`);
      }
    } else if (v.type === 'page') {
      // A sentence written to match another change only goes in if that change is going ahead.
      const kept = keptHunks(v, d).filter((h) => h.provenance.kind !== 'follows' || h.provenance.changeId === v.id || going(h.provenance.changeId));
      if (kept.length === 0) continue;
      paras.push(`On the ${v.title} page:${quoteHunks(kept)}`);
      const added = kept.filter((h) => h.provenance.kind === 'unasked' && !d.reviewed[h.hunk.id]);
      for (const h of added) questions.push(`Bevel also added "${h.hunk.after}" to ${v.title}. You didn't mention it: should it stay?`);
      for (const h of v.hunks)
        if (h.provenance.kind === 'unasked' && d.undone[h.hunk.id] && !h.hunk.before)
          questions.push(`Bevel suggested adding "${h.hunk.after}" to ${v.title}. I've left it out for now: do you want something like it there?`);
    } else {
      const kinds = v.change.items.map((i) => ITEM_NOUNS[i.type].replace(/^an? /, ''));
      const spring = v.namesakes.length ? ` The spring ${listJoin(v.namesakes)} aren't touched.` : '';
      // Still undecided: ask rather than announce.
      if (d.choice[v.id] === undefined)
        questions.push(`OK to delete the old "${v.title}" module? Its ${listJoin(kinds)} go with it, and that can't be undone once it's in Canvas.${spring}`);
      else paras.push(`The old "${v.title}" module will be deleted, with its ${listJoin(kinds)}.${spring}`);
    }
  }
  const code = course.split(':')[0];
  const out = [`Hi,\n\nHere's what I'm planning to change in ${code}. Times are ${timezoneName(timezone)}.`];
  if (questions.length) out.push(`Two quick questions first:\n${questions.map((q) => `- ${q}`).join('\n')}`.replace('Two quick questions', questions.length === 1 ? 'One quick question' : `${['Two', 'Three', 'Four', 'Five'][questions.length - 2] ?? questions.length} quick questions`));
  out.push(...paras);
  if (notDoing.length)
    out.push(`Holding off for now on ${listJoin(notDoing.map((v) => (v.type === 'delete' ? `deleting the old "${v.title}" module` : v.title)))}. Tell me if you'd like ${notDoing.length === 1 ? 'it' : 'any of them'} after all.`);
  out.push('Nothing is live for students yet. Let me know if anything looks off.');
  // One apostrophe style in the email: data strings use curly ones.
  return out.join('\n\n').replace(/’/g, "'");
}

function quoteHunks(hunks: HunkView[]): string {
  return hunks
    .map((h) =>
      !h.hunk.after
        ? `\n- Taken out: "${h.hunk.before}"`
        : h.hunk.before
          ? `\n- "${h.hunk.before}" becomes "${h.hunk.after}"`
          : `\n- New: "${h.hunk.after}"`,
    )
    .join('');
}

/** Put one change's decisions back to an earlier snapshot, leaving the others alone. */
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

/** Why a linked sentence would be wrong: the other change isn't happening, or its date stays. */
export function notMoving(views: ChangeView[], d: Decisions, sourceId: string, timezone: string): string {
  const v = views.find((x) => x.id === sourceId);
  if (!v) return 'the change it goes with isn’t happening';
  // Not decided (or set aside): the other change isn't saved, so its old date still stands.
  if (d.choice[sourceId] === undefined) {
    const was = v.type !== 'settings' ? undefined : effectiveSettings(v, d, timezone).find((s) => s.field === 'due_at')?.before;
    return was ? `${v.title} isn’t saved and is still due ${was}` : `${v.title} isn’t saved`;
  }
  const due = leftSettings(v, d, timezone).find((l) => l.field === 'due_at');
  return due ? `${v.title}’s due date stays ${due.before}` : `${v.title} isn’t changing`;
}
