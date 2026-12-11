import { useMemo, useState } from 'react';
import { turn } from '@/data/turn';
import { AgentFrame } from '@/frame/AgentFrame';
import { type Choice, type Decisions, buildViews, initialDecisions } from './model/review';
import { ProposalCard } from './ui/ProposalCard';
import { type Outcome, Receipt } from './ui/Receipt';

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
  const tz = turn.course.timezone;

  const pending = views.filter((v) => !outcomes[v.id]);
  /** Is a change going ahead? Saved counts; otherwise it's the pending decision. */
  const sourceOn = (id: string): boolean | undefined => {
    const o = outcomes[id];
    if (o) return o === 'saved';
    const c = decisions.choice[id];
    return c === undefined ? undefined : c === 'approve';
  };

  // Approving a change with an open guess is an explicit yes to that guess: record it as
  // confirmed, so the flag resolves and the record says the person chose it.
  const setChoice = (id: string, c: Choice) =>
    setDecisions((d) => {
      const view = views.find((v) => v.id === id);
      let picks = d.picks;
      if (c === 'approve' && view?.type === 'settings' && view.interpretation) {
        const field = view.interpretation.field;
        if (!(field in (d.picks[id] ?? {}))) {
          const agentValue = view.change.fieldChanges.find((f) => f.field === field)?.to;
          picks = { ...d.picks, [id]: { ...d.picks[id], [field]: agentValue } };
        }
      }
      return { ...d, picks, choice: { ...d.choice, [id]: c } };
    });
  const keepHunk = (hunkId: string, kept: boolean) =>
    setDecisions((d) => ({ ...d, undone: { ...d.undone, [hunkId]: !kept } }));
  const pick = (id: string, field: string, value: unknown) =>
    setDecisions((d) => ({ ...d, picks: { ...d.picks, [id]: { ...d.picks[id], [field]: value } } }));
  const toggleOpen = (id: string) =>
    setOpen((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const save = () => {
    setOutcomes((o) => {
      const next = { ...o };
      for (const v of pending) {
        const c = decisions.choice[v.id];
        if (c === 'approve') next[v.id] = 'saved';
        else if (c === 'reject') next[v.id] = 'rejected';
      }
      return next;
    });
    setSavedAt(new Date());
    setOpen(new Set());
  };

  // Dismissing is a decision too: the dismissed changes go in the record, and can be
  // brought back from it.
  const dismiss = () => {
    setOutcomes((o) => {
      const next = { ...o };
      for (const v of pending) next[v.id] = 'dismissed';
      return next;
    });
    setSavedAt(new Date());
    setOpen(new Set());
  };
  const bringBack = (id: string) => {
    setOutcomes((o) => {
      const next = { ...o };
      delete next[id];
      return next;
    });
    const start = initialDecisions(views).choice[id];
    setDecisions((d) => ({ ...d, choice: { ...d.choice, [id]: start } }));
  };

  const reset = () => {
    setDecisions(initialDecisions(views));
    setOpen(new Set());
    setOutcomes({});
    setSavedAt(null);
  };

  return (
    <AgentFrame turn={turn}>
      <div className="flex flex-col gap-3">
        {savedAt && Object.keys(outcomes).length > 0 && (
          <Receipt
            course={turn.course.title}
            waiting={pending}
            timezone={tz}
            views={views}
            outcomes={outcomes}
            decisions={decisions}
            savedAt={savedAt}
            onPutBack={(id) => setOutcomes((o) => ({ ...o, [id]: 'putBack' }))}
            onSaveAgain={(id) => setOutcomes((o) => ({ ...o, [id]: 'saved' }))}
            onBringBack={bringBack}
            onKeepHunk={keepHunk}
            onStartOver={reset}
          />
        )}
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
            onToggleOpen={toggleOpen}
            onChoice={setChoice}
            onKeepHunk={keepHunk}
            onPick={pick}
            onSave={save}
            onDismiss={dismiss}
            sourceOn={sourceOn}
          />
        )}
      </div>
    </AgentFrame>
  );
}
