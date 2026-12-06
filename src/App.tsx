import { useState } from 'react';
import { CurrentReview } from '@/current/CurrentReview';
import { cn } from '@/lib/cn';
import { YourReview } from '@/yours/YourReview';

type View = 'current' | 'yours';

const VIEWS: { id: View; label: string }[] = [
  { id: 'current', label: 'Current' },
  { id: 'yours', label: 'Your design' },
];

/** Switch between today's UI and your redesign. Both render the same agent turn. */
export function App() {
  const [view, setView] = useState<View>('current');

  return (
    <div className="flex h-screen flex-col">
      <div className="flex flex-shrink-0 items-center gap-1 border-b bg-neutral-900 px-3 py-1.5">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setView(v.id)}
            className={cn(
              'rounded px-2.5 py-1 text-xs',
              view === v.id ? 'bg-white text-neutral-900' : 'text-neutral-300 hover:text-white',
            )}
          >
            {v.label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1">{view === 'current' ? <CurrentReview /> : <YourReview />}</div>
    </div>
  );
}
