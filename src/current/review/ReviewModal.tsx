import { ArrowRight, Check, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ProposedChange } from '@/data/types';
import { cn } from '@/lib/cn';
import { ChangeList } from './ChangeList';
import { MainPane } from './MainPane';

interface Props {
  title: string;
  changes: ProposedChange[];
  timezone: string;
  focusId?: string;
  included: Set<string>;
  edited: Set<string>;
  onToggle: (id: string) => void;
  onEdited: (id: string) => void;
  onSave: () => void;
  onClose: () => void;
}

/** "Review & Edit": a large modal with the list of changes on the left and one change on the right. */
export function ReviewModal({
  title,
  changes,
  timezone,
  focusId,
  included,
  edited,
  onToggle,
  onEdited,
  onSave,
  onClose,
}: Props) {
  const [activeId, setActiveId] = useState(focusId ?? changes[0]?.id);
  const active = changes.find((c) => c.id === activeId) ?? changes[0];

  // j / k move through the list, Escape closes.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName ?? '')) return;
      if (e.key === 'Escape') onClose();
      if (e.key !== 'j' && e.key !== 'k') return;
      const pos = changes.findIndex((c) => c.id === activeId);
      const next = (pos + (e.key === 'j' ? 1 : -1) + changes.length) % changes.length;
      setActiveId(changes[next].id);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [changes, activeId, onClose]);

  const toSave = changes.filter((c) => included.has(c.id)).length;
  const skipped = changes.length - toSave;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
      <div
        role="dialog"
        aria-label="Review & edit proposed changes"
        className="flex h-[90vh] w-[95vw] flex-col overflow-hidden rounded-lg bg-background shadow-xl"
      >
        <header className="flex h-14 flex-shrink-0 items-center justify-between gap-3 border-b px-4">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>
            <span className="h-6 w-px bg-border" aria-hidden />
            <div className="min-w-0">
              <div className="truncate text-sm font-medium">{title}</div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                  <span className="tabular-nums">
                    {toSave}/{changes.length}
                  </span>
                  <span className="opacity-80">to save</span>
                </span>
                {skipped > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-muted-foreground">
                    <span className="font-medium tabular-nums">{skipped}</span> skipped
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {toSave > 0 && (
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <ArrowRight className="h-3.5 w-3.5" />
                Ready to save
              </div>
            )}
            <button
              type="button"
              onClick={onSave}
              disabled={toSave === 0}
              className={cn(
                'inline-flex h-8 items-center rounded-md px-3 text-sm font-medium text-white',
                toSave > 0 ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-muted-foreground/40',
              )}
            >
              {toSave > 0 && <Check className="mr-1.5 h-3.5 w-3.5" />}
              {toSave > 0 ? `Save ${toSave} change${toSave === 1 ? '' : 's'}` : 'Nothing to save'}
            </button>
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          <ChangeList
            changes={changes}
            timezone={timezone}
            activeId={active.id}
            included={included}
            edited={edited}
            onSelect={setActiveId}
          />
          <MainPane
            key={active.id}
            change={active}
            timezone={timezone}
            included={included.has(active.id)}
            onToggle={() => onToggle(active.id)}
            onEdited={() => onEdited(active.id)}
          />
        </div>
      </div>
    </div>
  );
}
