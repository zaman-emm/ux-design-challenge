import { CheckCircle2, Undo2, XCircle } from 'lucide-react';
import { useState } from 'react';
import { turn } from '@/data/turn';
import { AgentFrame } from '@/frame/AgentFrame';
import { ProposedChangesCard } from './ProposedChangesCard';
import { ReviewModal } from './review/ReviewModal';

type Outcome = { kind: 'pending' } | { kind: 'applied'; count: number } | { kind: 'dismissed' };

/**
 * Today's experience, rebuilt in simplified form: the proposal card in chat, and the
 * "Review & Edit" modal it opens. Reference only; build your design in `src/yours/`.
 */
export function CurrentReview() {
  const changes = turn.changes;
  const [proposedAt] = useState(() => new Date().toISOString());
  const [included, setIncluded] = useState(() => new Set(changes.map((c) => c.id)));
  const [edited, setEdited] = useState<Set<string>>(() => new Set());
  const [review, setReview] = useState<{ focusId?: string } | null>(null);
  const [outcome, setOutcome] = useState<Outcome>({ kind: 'pending' });

  const toggle = (id: string) =>
    setIncluded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const apply = () => {
    setOutcome({ kind: 'applied', count: included.size });
    setReview(null);
  };

  const reset = () => {
    setIncluded(new Set(changes.map((c) => c.id)));
    setEdited(new Set());
    setOutcome({ kind: 'pending' });
  };

  return (
    <AgentFrame turn={turn}>
      {outcome.kind === 'pending' ? (
        <ProposedChangesCard
          changes={changes}
          timezone={turn.course.timezone}
          proposedAt={proposedAt}
          included={included}
          onToggle={toggle}
          onOpenReview={(focusId) => setReview({ focusId })}
          onApply={apply}
          onDismiss={() => setOutcome({ kind: 'dismissed' })}
        />
      ) : (
        <Outcome outcome={outcome} onReset={reset} />
      )}

      {review && (
        <ReviewModal
          title={turn.workflowTitle}
          changes={changes}
          timezone={turn.course.timezone}
          focusId={review.focusId}
          included={included}
          edited={edited}
          onToggle={toggle}
          onEdited={(id) => setEdited((prev) => new Set(prev).add(id))}
          onSave={apply}
          onClose={() => setReview(null)}
        />
      )}
    </AgentFrame>
  );
}

/** What the card turns into once the person has decided. */
function Outcome({ outcome, onReset }: { outcome: Exclude<Outcome, { kind: 'pending' }>; onReset: () => void }) {
  return (
    <div className="flex items-center justify-between rounded-xl border bg-card px-3 py-2 text-sm shadow-sm">
      <span className="inline-flex items-center gap-2">
        {outcome.kind === 'applied' ? (
          <>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden />
            Applied {outcome.count} change{outcome.count === 1 ? '' : 's'}
          </>
        ) : (
          <>
            <XCircle className="h-4 w-4 text-muted-foreground" aria-hidden />
            Dismissed
          </>
        )}
      </span>
      <button
        type="button"
        onClick={onReset}
        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
      >
        <Undo2 className="h-3.5 w-3.5" aria-hidden />
        Start over
      </button>
    </div>
  );
}
