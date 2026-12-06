import { turn } from '@/data/turn';
import { AgentFrame } from '@/frame/AgentFrame';

/**
 * Your redesign starts here. The frame gives you the conversation; render your proposal UI
 * as its children. Everything the agent proposed is in `turn.changes`.
 */
export function YourReview() {
  return (
    <AgentFrame turn={turn}>
      <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
        Your design for the {turn.changes.length} proposed changes goes here.
      </div>
    </AgentFrame>
  );
}
