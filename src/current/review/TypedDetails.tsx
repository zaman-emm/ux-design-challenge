import type { ReactNode } from 'react';
import type { TypedEdit } from '@/data/types';

const SUBMISSION_OPTIONS = [
  { value: 'online_text_entry', label: 'Text entry' },
  { value: 'online_upload', label: 'File upload' },
  { value: 'online_url', label: 'Website URL' },
  { value: 'on_paper', label: 'On paper' },
  { value: 'none', label: 'No submission' },
];

/** `2027-02-13T05:59:00Z` in America/Chicago → `2027-02-12T23:59`, for a datetime-local input. */
function toLocalInput(iso: unknown, timezone: string): string {
  if (typeof iso !== 'string') return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}

/** DETAILS: the proposed value of each setting, with a marker on the ones that change. */
export function TypedDetails({ change, timezone }: { change: TypedEdit; timezone: string }) {
  const changed = new Set(change.fieldChanges.map((f) => f.field));
  const f = change.fields;
  const isAssignment = change.kind === 'update_assignment';
  const submission = Array.isArray(f.submission_types) ? String(f.submission_types[0]) : '';

  return (
    <div className="border-b px-4 py-3">
      <div className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Details</div>
      <div className="flex flex-col gap-2">
        <Row label="Points" changed={changed.has('points_possible')}>
          <input
            type="number"
            defaultValue={typeof f.points_possible === 'number' ? f.points_possible : ''}
            className="h-8 w-28 rounded-md border px-2 text-sm"
          />
        </Row>
        <Row label="Due" changed={changed.has('due_at')}>
          <input
            type="datetime-local"
            defaultValue={toLocalInput(f.due_at, timezone)}
            className="h-8 w-56 rounded-md border px-2 text-sm"
          />
          {!f.due_at && <span className="text-xs text-muted-foreground">No due date</span>}
        </Row>
        {isAssignment ? (
          <Row label="Submission" changed={changed.has('submission_types')}>
            <select defaultValue={submission} className="h-8 w-52 rounded-md border bg-background px-2 text-sm">
              {SUBMISSION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Row>
        ) : (
          <Row label="Require initial post" changed={changed.has('require_initial_post')}>
            <label className="inline-flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" defaultChecked={f.require_initial_post === true} />
              Students must post before seeing replies
            </label>
          </Row>
        )}
        <Row label="Status" changed={changed.has('published')}>
          <select
            defaultValue={f.published === true ? 'published' : 'draft'}
            className="h-8 w-52 rounded-md border bg-background px-2 text-sm"
          >
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </Row>
      </div>
    </div>
  );
}

function Row({ label, changed, children }: { label: string; changed: boolean; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-34 flex-shrink-0 text-xs text-muted-foreground">{label}</span>
      <div className="flex flex-1 items-center gap-2">{children}</div>
      {changed && (
        <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">changed</span>
      )}
    </div>
  );
}
