/**
 * Turning raw API values into the words an instructional designer reads.
 * Dates always render in the course's timezone, never the browser's.
 */

export function formatDue(iso: unknown, timezone: string): string | null {
  if (typeof iso !== 'string' || iso === '') return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const day = d.toLocaleDateString('en-US', {
    timeZone: timezone,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const time = d.toLocaleTimeString('en-US', { timeZone: timezone, hour: 'numeric', minute: '2-digit' });
  return `${day}, ${time}`;
}

/** "Wednesday, Feb 10" for sentences. */
export function formatDayLong(iso: string, timezone: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    timeZone: timezone,
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

/** "February 12": how a date is usually written inside course text. */
export function formatMonthDay(iso: string, timezone: string): string {
  return new Date(iso).toLocaleDateString('en-US', { timeZone: timezone, month: 'long', day: 'numeric' });
}

/** "Central time" for the course's zone, falling back to the IANA name. */
export function timezoneName(timezone: string): string {
  try {
    const part = new Intl.DateTimeFormat('en-US', { timeZone: timezone, timeZoneName: 'longGeneric' })
      .formatToParts(new Date())
      .find((p) => p.type === 'timeZoneName')?.value;
    return part ? part.replace(/ Time$/, ' time') : timezone;
  } catch {
    return timezone;
  }
}

/** "1 week later", "2 days earlier". Null when the shift isn't a whole number of days. */
export function describeShift(fromIso: string, toIso: string): string | null {
  const days = (new Date(toIso).getTime() - new Date(fromIso).getTime()) / 86_400_000;
  if (!Number.isInteger(days) || days === 0) return null;
  const abs = Math.abs(days);
  const dir = days > 0 ? 'later' : 'earlier';
  if (abs % 7 === 0) return `${abs / 7} week${abs === 7 ? '' : 's'} ${dir}`;
  return `${abs} day${abs === 1 ? '' : 's'} ${dir}`;
}

export function plural(n: number, word: string, many = `${word}s`): string {
  return `${n} ${n === 1 ? word : many}`;
}

const SUBMISSION_PHRASES: Record<string, string> = {
  online_text_entry: 'Type into a text box',
  online_upload: 'Upload a file',
  online_url: 'Submit a website link',
  media_recording: 'Record audio or video',
  on_paper: 'Hand in on paper',
  none: 'Nothing to submit online',
};

export interface SettingLine {
  field: string;
  label: string;
  before: string;
  after: string;
  /** A short gloss on the change, e.g. "1 week later". */
  note?: string;
}

/** One changed setting, described for a person, not an API. */
export function describeSetting(field: string, from: unknown, to: unknown, timezone: string): SettingLine {
  switch (field) {
    case 'points_possible': {
      const v = (x: unknown) => (x == null ? 'Ungraded' : `${x} points`);
      const note =
        from == null && to != null
          ? 'Now counts toward the grade'
          : typeof from === 'number' && typeof to === 'number' && to === from / 2
            ? 'Half as much'
            : undefined;
      return { field, label: 'Worth', before: v(from), after: v(to), note };
    }
    case 'due_at': {
      const v = (x: unknown) => formatDue(x, timezone) ?? 'No due date';
      const note =
        typeof from === 'string' && typeof to === 'string' ? (describeShift(from, to) ?? undefined) : undefined;
      return { field, label: 'Due', before: v(from), after: v(to), note };
    }
    case 'submission_types': {
      const v = (x: unknown) =>
        (Array.isArray(x) ? x : x == null ? [] : [x])
          .map((t) => SUBMISSION_PHRASES[String(t)] ?? String(t).replace(/_/g, ' '))
          .join(' or ') || 'Not set';
      return { field, label: 'Submitting', before: v(from), after: v(to) };
    }
    case 'published': {
      const v = (x: unknown) => (x === true ? 'Visible to students' : 'Hidden from students');
      return { field, label: 'Visibility', before: v(from), after: v(to) };
    }
    case 'require_initial_post': {
      const v = (x: unknown) => (x === true ? 'Must post before seeing replies' : 'Can read replies first');
      return { field, label: 'Replies', before: v(from), after: v(to) };
    }
    default: {
      const v = (x: unknown) => (x == null || x === '' ? 'Not set' : String(x));
      return { field, label: field.replace(/_/g, ' '), before: v(from), after: v(to) };
    }
  }
}

/** Body fields are compared as text, not shown as settings. */
export const BODY_FIELDS = new Set(['instructions', 'prompt', 'description', 'message']);
