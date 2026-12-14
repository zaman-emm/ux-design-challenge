import { cn } from '@/lib/cn';
import { useEffect, useMemo, useRef, useState } from 'react';
import { turn } from '@/data/turn';
import { AgentFrame } from '@/frame/AgentFrame';
import './motion.css';
import { ACTION, FLAG, STATUS } from './model/copy';
import { type Choice, type Decisions, buildViews, initialDecisions, leavesNothing, leftSettings, listJoin, openChecks, restoreChange, settingLeft, settle, unchangedSince } from './model/review';
import { Collapse } from './ui/Collapse';
import { ProposalCard } from './ui/ProposalCard';
import { type HistoryEntry, type Outcome, Receipt } from './ui/Receipt';
import { bringIntoView, reveal } from './ui/scroll';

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
      // Waiting on the checks replaces whatever was chosen before, so only Approve shows.
      setDecisions((d) => ({ ...d, choice: { ...d.choice, [id]: undefined }, held: { ...d.held, [id]: false }, armed: { ...d.armed, [id]: true } }));
      setOpen((s) => new Set(s).add(id));
      // The question Approve is waiting on may open below the fold: bring it up.
      window.setTimeout(() => reveal(document.querySelector(`[data-change="${id}"] [data-check]`)), 60);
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
    log(`${STATUS.editing}: ${view.title}`);
  };
  const saveOnly = (changeId: string, hunkId: string) => {
    keepOnly(changeId, hunkId);
    log(`${STATUS.saved}: ${titleOf(changeId)}`);
  };
  // Details that open low in the chat scroll up with the row as it grows, so they never open
  // out of sight.
  const toggleOpen = (id: string) => {
    if (!open.has(id)) window.setTimeout(() => reveal(document.querySelector(`[data-change="${id}"]`)), 20);
    setOpen((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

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
    // Same template as the record: "Status: titles". A partial approval carries its flag.
    const withLeft = (v: (typeof pending)[number]) =>
      leftSettings(v, decisions, tz).length ? `${v.title} (${FLAG.partial.toLowerCase()})` : v.title;
    const saved = listJoin(pending.filter((v) => decisions.choice[v.id] === 'approve' && v.type !== 'delete').map(withLeft));
    const marked = names((v) => decisions.choice[v.id] === 'approve' && v.type === 'delete');
    const turned = names((v) => decisions.choice[v.id] === 'reject');
    const undecided = (v: (typeof pending)[number]) => decisions.choice[v.id] === undefined && !revising[v.id];
    // "Held" only when the person pressed Not yet; otherwise it simply wasn't decided.
    const held = names((v) => undecided(v) && !!decisions.held?.[v.id]);
    const untouched = names((v) => undecided(v) && !decisions.held?.[v.id]);
    log(
      [
        saved && `${STATUS.saved}: ${saved}`,
        marked && `${STATUS.deleting}: ${marked}`,
        turned && `${STATUS.rejected}: ${turned}`,
        held && `${STATUS.held}: ${held}`,
        untouched && `${STATUS.open}: ${untouched}`,
      ]
        .filter(Boolean)
        .join(' · ') || STATUS.saved,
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
    window.setTimeout(() => bringIntoView(document.querySelector(`[data-change="${id}"]`)), 60);
  };
  // Cancelling puts the person back where they started: on the saved row they adjusted.
  const cancelRevising = () => {
    const first = Object.keys(revising)[0];
    setDecisions((d) => {
      let next = d;
      for (const [id, snap] of Object.entries(revising)) next = restoreChange(views, id, next, snap);
      return next;
    });
    setRevising({});
    setOpen(new Set());
    window.setTimeout(() => {
      const row = document.querySelector(`[data-record="${first}"]`);
      bringIntoView(row);
      row?.querySelector<HTMLButtonElement>('[data-adjust]')?.focus({ preventScroll: true });
    }, 60);
  };

  // Dismissing is a decision too: the dismissed changes go in the record, and can be
  // brought back from it.
  const dismiss = () => {
    setOutcomes((o) => {
      const next = { ...o };
      for (const v of pending) if (!revising[v.id] && decisions.choice[v.id] === undefined) next[v.id] = 'dismissed';
      return next;
    });
    log(`${STATUS.dismissed}: ${listJoin(pending.filter((v) => !revising[v.id] && decisions.choice[v.id] === undefined).map((v) => v.title))}`);
    setOpen(new Set());
    cancelRevising();
  };
  // The button pressed can disappear with the state it changed: hand focus to what replaced it.
  const keepFocus = (selector: string, scroll = false) =>
    window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>(selector);
      if (scroll) bringIntoView(el?.closest('[data-change]') ?? el);
      el?.focus({ preventScroll: true });
    }, 60);
  const bringBack = (id: string) => {
    log(`${ACTION.reopen}: ${titleOf(id)}`);
    keepFocus(`[data-change="${id}"] [role="radio"][tabindex="0"]`, true);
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
    log(`${ACTION.reopen}: ${titleOf(id)}`);
    keepFocus(`[data-change="${id}"] [role="radio"][tabindex="0"]`, true);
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

  // The chat opens scrolled to the bottom, which can tuck the card's top edge under the bar.
  // Once, on open: bring the whole card into view with a little air above it.
  const cardArea = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const card = cardArea.current?.firstElementChild;
      const scroller = cardArea.current?.closest('.overflow-y-auto');
      if (!card || !scroller) return;
      const c = card.getBoundingClientRect();
      const s = scroller.getBoundingClientRect();
      // Measure where the card will rest, not where its entrance motion has it right now.
      const t = getComputedStyle(card).transform;
      const top = c.top - (t && t !== 'none' ? new DOMMatrix(t).m42 : 0);
      const air = Math.max(0, Math.min(16, (s.height - c.height) / 2));
      if (top < s.top + air) scroller.scrollTop -= s.top + air - top;
    });
    return () => cancelAnimationFrame(id);
  }, []);

  // What the card last held, so it can fold away showing it rather than an empty shell.
  const [lastPending, setLastPending] = useState(pending);
  if (pending.length > 0 && pending.map((v) => v.id).join() !== lastPending.map((v) => v.id).join()) setLastPending(pending);

  const hasRecord = savedAt !== null && Object.keys(outcomes).length > 0;
  return (
    <AgentFrame turn={turn}>
      <div ref={cardArea} className="bv-review flex flex-col">
        {/* When the last change leaves, the card folds away whole, showing what it held. The
            space under it sits inside the fold, so it closes with the card instead of after. */}
        <Collapse open={pending.length > 0} appear={false} className={cn(hasRecord && 'pb-3')}>
          <ProposalCard
            title={turn.workflowTitle}
            course={turn.course.title}
            timezone={tz}
            views={pending.length > 0 ? pending : lastPending}
            all={views}
            decisions={decisions}
            open={open}
            leftover={savedAt !== null}
            revising={Object.keys(revising)}
            unedited={Object.entries(revising).filter(([id, snap]) => unchangedSince(views, id, decisions, snap)).map(([id]) => id)}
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
        </Collapse>
        {hasRecord && (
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
              log(`${STATUS.undone}: ${titleOf(id)}`);
              keepFocus(`[data-record="${id}"] [data-row-action]`);
            }}
            onSaveAgain={(id) => {
              setOutcomes((o) => ({ ...o, [id]: 'saved' }));
              log(`${STATUS.saved}: ${titleOf(id)}`);
              keepFocus(`[data-record="${id}"] [data-row-action]`);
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
