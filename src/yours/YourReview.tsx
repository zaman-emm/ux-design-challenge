import { useMemo, useState } from 'react';
import { turn } from '@/data/turn';
import { AgentFrame } from '@/frame/AgentFrame';
import './motion.css';
import { type Choice, type Decisions, buildViews, initialDecisions, leavesNothing, leftSettings, listJoin, openChecks, restoreChange, settingLeft, settle } from './model/review';
import { ProposalCard } from './ui/ProposalCard';
import { type HistoryEntry, type Outcome, Receipt } from './ui/Receipt';

/**
 * The redesign: one card in the chat that reads like the person's own request, checked off.
 * Each change opens in place to show exactly what it does; nothing opens a separate window.
 */
export function YourReview() {
  const views = useMemo(() => buildViews(turn), []);
  const [decisions, setDecisions] = useState<Decisions>(() => initialDecisions(views));
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  /** Every save and change of mind, with its time: the history a lead or accreditor asks for. */
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  /** When the person last pressed Save: the receipt comes into view to confirm it. */
  const [lastSave, setLastSave] = useState<Date | null>(null);
  const titleOf = (id: string) => views.find((v) => v.id === id)?.title ?? 'a change';
  const log = (text: string) => {
    const at = new Date();
    setHistory((h) => [...h, { at, text }]);
    setSavedAt((s) => s ?? at);
    if (savedAt) setUpdatedAt(at);
  };
  const tz = turn.course.timezone;

  // Saved changes being adjusted: the snapshot is the saved version, which stands until
  // the person saves again or cancels.
  const [revising, setRevising] = useState<Record<string, Decisions>>({});
  const pending = views.filter((v) => !outcomes[v.id] || revising[v.id]);
  /** Is a change going ahead? Saved counts; otherwise it's the pending decision. */
  const sourceOn = (id: string): boolean | undefined => {
    // Linked sentences follow a due date: if that date is left as is, the change doesn't move it.
    const v = views.find((x) => x.id === id);
    if (v && settingLeft(v, decisions, 'due_at')) return false;
    const o = outcomes[id];
    if (o) return o === 'saved';
    const c = decisions.choice[id];
    return c === undefined ? undefined : c === 'approve';
  };

  // Approving can't skip the checks: if the agent guessed or added something, pressing
  // Approve opens the change and waits for those answers, then approves on its own.
  const setChoice = (id: string, c: Choice) => {
    const view = views.find((v) => v.id === id);
    if (c === 'approve' && view && openChecks(view, decisions).length > 0) {
      setDecisions((d) => ({ ...d, armed: { ...d.armed, [id]: true } }));
      setOpen((s) => new Set(s).add(id));
      return;
    }
    setDecisions((d) => ({
      ...d,
      choice: { ...d.choice, [id]: c },
      armed: { ...d.armed, [id]: false },
      held: { ...d.held, [id]: c === undefined },
    }));
  };
  const keepHunk = (hunkId: string, kept: boolean) =>
    setDecisions((d) =>
      settle(views, { ...d, undone: { ...d.undone, [hunkId]: !kept }, reviewed: { ...d.reviewed, [hunkId]: true } }),
    );
  const pick = (id: string, field: string, value: unknown) =>
    setDecisions((d) => settle(views, { ...d, picks: { ...d.picks, [id]: { ...d.picks[id], [field]: value } } }));
  // "Make just that edit": the person rejected a page, but one sentence on it has to move
  // with a change that's going ahead. Approve the page with only that sentence.
  const keepOnly = (changeId: string, hunkId: string) => {
    const view = views.find((v) => v.id === changeId);
    if (!view || view.type === 'delete') return;
    setDecisions((d) => {
      const undone = { ...d.undone };
      const reviewed = { ...d.reviewed };
      for (const h of view.hunks) {
        undone[h.hunk.id] = h.hunk.id !== hunkId;
        reviewed[h.hunk.id] = true;
      }
      return { ...d, undone, reviewed, choice: { ...d.choice, [changeId]: 'approve' } };
    });
    setOutcomes((o) => (o[changeId] ? { ...o, [changeId]: 'saved' } : o));
  };
  // Fixes made from the receipt change saved work, so they go in the history; a page left
  // with nothing changed is recorded as left as is.
  const fixSaved = (hunkId: string, kept: boolean) => {
    const view = views.find((v) => v.type !== 'delete' && v.hunks.some((h) => h.hunk.id === hunkId));
    if (!view) return;
    const next = settle(views, { ...decisions, undone: { ...decisions.undone, [hunkId]: !kept }, reviewed: { ...decisions.reviewed, [hunkId]: true } });
    setDecisions(next);
    if (outcomes[view.id] === 'saved' && leavesNothing(view, next)) setOutcomes((o) => ({ ...o, [view.id]: 'rejected' }));
    log(kept ? `Updated a sentence on ${view.title} to match.` : `Left a sentence on ${view.title} as it was.`);
  };
  const saveOnly = (changeId: string, hunkId: string) => {
    keepOnly(changeId, hunkId);
    log(`Saved one sentence on ${titleOf(changeId)} so it matches.`);
  };
  const toggleOpen = (id: string) =>
    setOpen((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const save = () => {
    // Left on "Not yet" while adjusting: the saved version stands.
    const keepSaved = Object.entries(revising).filter(([id]) => decisions.choice[id] === undefined);
    if (keepSaved.length)
      setDecisions((d) => keepSaved.reduce((acc, [id, snap]) => restoreChange(views, id, acc, snap), d));
    setOutcomes((o) => {
      const next = { ...o };
      for (const v of pending) {
        const c = decisions.choice[v.id];
        // Approved with everything left as is: nothing changes, so record it as not made.
        if (c === 'approve') next[v.id] = leavesNothing(v, decisions) ? 'rejected' : 'saved';
        else if (c === 'reject') next[v.id] = 'rejected';
      }
      return next;
    });
    const names = (pred: (v: (typeof pending)[number]) => boolean) => listJoin(pending.filter(pred).map((v) => v.title));
    // Name what was left out, so two saves of the same change read differently in the history.
    const withLeft = (v: (typeof pending)[number]) => {
      const left = leftSettings(v, decisions, tz);
      return left.length ? `${v.title} (${listJoin(left.map((l) => `${l.label.toLowerCase()} left at ${l.before}`))})` : v.title;
    };
    const saved = listJoin(pending.filter((v) => decisions.choice[v.id] === 'approve' && v.type !== 'delete').map(withLeft));
    const marked = names((v) => decisions.choice[v.id] === 'approve' && v.type === 'delete');
    const turned = names((v) => decisions.choice[v.id] === 'reject');
    const undecided = (v: (typeof pending)[number]) => decisions.choice[v.id] === undefined && !revising[v.id];
    // "Held" only when the person pressed Not yet; otherwise it simply wasn't decided.
    const held = names((v) => undecided(v) && !!decisions.held?.[v.id]);
    const untouched = names((v) => undecided(v) && !decisions.held?.[v.id]);
    log(
      [
        saved && `Saved ${saved}.`,
        marked && `Marked ${marked} for deletion.`,
        turned && `Turned down ${turned}.`,
        held && `Held ${held} for later.`,
        untouched && `Left ${untouched} undecided.`,
      ]
        .filter(Boolean)
        .join(' ') || 'Saved.',
    );
    setLastSave(new Date());
    setRevising({});
    setOpen(new Set());
  };
  // Adjusting a saved change brings it back into the card, scrolled into view; what was saved
  // stands until the person saves again.
  const revise = (id: string) => {
    setRevising((r) => ({ ...r, [id]: decisions }));
    setOpen((s) => new Set(s).add(id));
    window.setTimeout(() => {
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      document.querySelector(`[data-change="${id}"]`)?.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
    }, 60);
  };
  const cancelRevising = () => {
    setDecisions((d) => {
      let next = d;
      for (const [id, snap] of Object.entries(revising)) next = restoreChange(views, id, next, snap);
      return next;
    });
    setRevising({});
    setOpen(new Set());
  };

  // Dismissing is a decision too: the dismissed changes go in the record, and can be
  // brought back from it.
  const dismiss = () => {
    setOutcomes((o) => {
      const next = { ...o };
      for (const v of pending) if (!revising[v.id] && decisions.choice[v.id] === undefined) next[v.id] = 'dismissed';
      return next;
    });
    log(`Dismissed ${listJoin(pending.filter((v) => !revising[v.id] && decisions.choice[v.id] === undefined).map((v) => v.title))} without deciding.`);
    setOpen(new Set());
    cancelRevising();
  };
  const bringBack = (id: string) => {
    log(`Brought ${titleOf(id)} back to review.`);
    setOutcomes((o) => {
      const next = { ...o };
      delete next[id];
      return next;
    });
    const start = initialDecisions(views).choice[id];
    setDecisions((d) => ({ ...d, choice: { ...d.choice, [id]: start } }));
  };

  // Changing your mind about something you turned down goes back through the review, so its
  // checks (a guess, an added sentence, a deletion) are answered like the first time.
  const reconsider = (id: string) => {
    log(`Took ${titleOf(id)} back to review.`);
    const view = views.find((v) => v.id === id);
    setOutcomes((o) => {
      const next = { ...o };
      delete next[id];
      return next;
    });
    setOpen((s) => new Set(s).add(id));
    if (!view || view.type === 'delete') {
      setDecisions((d) => ({ ...d, choice: { ...d.choice, [id]: undefined } }));
      return;
    }
    const checks = openChecks(view, decisions);
    setDecisions((d) =>
      checks.length > 0
        ? { ...d, choice: { ...d.choice, [id]: undefined }, armed: { ...d.armed, [id]: true } }
        : { ...d, choice: { ...d.choice, [id]: 'approve' } },
    );
  };

  return (
    <AgentFrame turn={turn}>
      <div className="flex flex-col gap-3">
        {pending.length > 0 && (
          <ProposalCard
            title={turn.workflowTitle}
            course={turn.course.title}
            timezone={tz}
            views={pending}
            all={views}
            decisions={decisions}
            open={open}
            leftover={savedAt !== null}
            revising={Object.keys(revising)}
            onCancelRevising={cancelRevising}
            onToggleOpen={toggleOpen}
            onChoice={setChoice}
            onKeepHunk={keepHunk}
            onPick={pick}
            onSave={save}
            onDismiss={dismiss}
            onKeepOnly={keepOnly}
            sourceOn={sourceOn}
            saved={views.filter((v) => outcomes[v.id] === 'saved' && !revising[v.id])}
            onRevise={revise}
          />
        )}
        {savedAt && Object.keys(outcomes).length > 0 && (
          <Receipt
            course={turn.course.title}
            waiting={pending}
            timezone={tz}
            views={views}
            outcomes={outcomes}
            decisions={decisions}
            savedAt={savedAt}
            onPutBack={(id) => {
              setOutcomes((o) => ({ ...o, [id]: 'putBack' }));
              log(`Undid ${titleOf(id)}.`);
            }}
            onSaveAgain={(id) => {
              setOutcomes((o) => ({ ...o, [id]: 'saved' }));
              log(`Redid ${titleOf(id)}.`);
            }}
            onReconsider={reconsider}
            revising={revising}
            onRevise={revise}
            updatedAt={updatedAt}
            history={history}
            lastSave={lastSave}
            onBringBack={bringBack}
            onKeepHunk={fixSaved}
            onKeepOnly={saveOnly}
          />
        )}
      </div>
    </AgentFrame>
  );
}
