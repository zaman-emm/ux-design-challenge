import { Undo2 } from 'lucide-react';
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
  const [dismissed, setDismissed] = useState(false);
  const tz = turn.course.timezone;

  const pending = views.filter((v) => !outcomes[v.id]);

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

  const reset = () => {
    setDecisions(initialDecisions(views));
    setOpen(new Set());
    setOutcomes({});
    setSavedAt(null);
    setDismissed(false);
  };

  return (
    <AgentFrame turn={turn}>
      <div className="flex flex-col gap-3">
        {savedAt && Object.keys(outcomes).length > 0 && (
          <Receipt
            course={turn.course.title}
            waiting={dismissed ? [] : pending}
            timezone={tz}
            views={views}
            outcomes={outcomes}
            decisions={decisions}
            savedAt={savedAt}
            onPutBack={(id) => setOutcomes((o) => ({ ...o, [id]: 'putBack' }))}
            onSaveAgain={(id) => setOutcomes((o) => ({ ...o, [id]: 'saved' }))}
            onUndoHunk={(hunkId) => keepHunk(hunkId, false)}
            onStartOver={reset}
          />
        )}
        {pending.length > 0 && !dismissed && (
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
            onDismiss={() => setDismissed(true)}
          />
        )}
        {dismissed && (
          <div className="flex items-center justify-between rounded-xl border bg-card px-4 py-2.5 text-sm">
            <span className="text-muted-foreground">
              You dismissed {pending.length === views.length ? 'these changes' : 'the rest'}. Nothing was saved from them.
            </span>
            <button type="button" onClick={() => setDismissed(false)} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
              <Undo2 className="h-3.5 w-3.5" aria-hidden />
              Bring them back
            </button>
          </div>
        )}
      </div>
    </AgentFrame>
  );
}
