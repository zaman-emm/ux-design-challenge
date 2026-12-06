/**
 * How the current UI turns a proposed change into a badge, icon, colour and short facts.
 * A simplified port of the real app's logic, wording included.
 */

import {
  ClipboardList,
  FilePen,
  type LucideIcon,
  MessagesSquare,
  Trash2,
} from 'lucide-react';
import type { FieldChange, ProposedChange } from '@/data/types';

export type Tone = 'create' | 'update' | 'structural' | 'destructive';

export interface Description {
  badge: string;
  Icon: LucideIcon;
  tone: Tone;
  title: string;
  context?: string;
  facts: string[];
  destructive: boolean;
}

export const TONE_CLASSES: Record<Tone, { tile: string; badge: string; chip: string }> = {
  create: {
    tile: 'bg-emerald-100 text-emerald-700',
    badge: 'text-emerald-700',
    chip: 'bg-emerald-100 text-emerald-700',
  },
  update: {
    tile: 'bg-sky-100 text-sky-700',
    badge: 'text-sky-700',
    chip: 'bg-sky-100 text-sky-700',
  },
  structural: {
    tile: 'bg-amber-100 text-amber-700',
    badge: 'text-amber-700',
    chip: 'bg-amber-100 text-amber-700',
  },
  destructive: {
    tile: 'bg-red-100 text-red-600',
    badge: 'text-red-600',
    chip: 'bg-red-100 text-red-600',
  },
};

const SUBMISSION_LABELS: Record<string, string> = {
  online_text_entry: 'Text entry',
  online_upload: 'File upload',
  online_url: 'Website URL',
  on_paper: 'On paper',
  none: 'No submission',
};

const FIELD_LABELS: Record<string, string> = {
  title: 'Title',
  points_possible: 'Points',
  due_at: 'Due',
  submission_types: 'Submission',
  require_initial_post: 'Require initial post',
  published: 'Status',
  instructions: 'Instructions',
  prompt: 'Prompt',
};

const TEXT_FIELDS = new Set(['instructions', 'prompt']);

const OPERATION_LABELS: Record<string, string> = {
  append: 'Added to the end',
  prepend: 'Added to the start',
  replace: 'Rewritten',
  replace_section: 'Section replaced',
};

export function fieldLabel(field: string): string {
  return FIELD_LABELS[field] ?? field.replace(/_/g, ' ');
}

export function formatShortDate(value: unknown, timezone: string): string | null {
  if (typeof value !== 'string' || value === '') return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const yearIn = (at: Date) => at.toLocaleDateString('en-US', { timeZone: timezone, year: 'numeric' });
  const sameYear = yearIn(d) === yearIn(new Date());
  return d.toLocaleDateString('en-US', {
    timeZone: timezone,
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

export function formatFieldValue(field: string, value: unknown, timezone: string): string | null {
  if (value == null || value === '') return field === 'due_at' ? 'no due date' : null;
  switch (field) {
    case 'points_possible':
      return `${value} pts`;
    case 'due_at':
      return formatShortDate(value, timezone);
    case 'submission_types': {
      const types = Array.isArray(value) ? value : [value];
      return types.map((t) => SUBMISSION_LABELS[String(t)] ?? String(t)).join(', ');
    }
    case 'require_initial_post':
      return value === true ? 'must post first' : 'replies open';
    case 'published':
      return value === true ? 'Published' : 'Draft';
    default:
      if (typeof value === 'boolean') return value ? 'yes' : 'no';
      return String(value);
  }
}

function factsForFieldChanges(changes: FieldChange[], timezone: string): string[] {
  return changes.map((change) => {
    const label = fieldLabel(change.field);
    if (TEXT_FIELDS.has(change.field)) return `${label} edited`;
    const to = formatFieldValue(change.field, change.to, timezone) ?? '—';
    const from = formatFieldValue(change.field, change.from, timezone);
    return from ? `${label} ${from} → ${to}` : `${label} → ${to}`;
  });
}

/** `Delete module "A"` → `"A"`: the badge already says the verb. */
function structuralTitle(sentence: string): string {
  const stripped = sentence.replace(/^(move|rename|delete|reorder|create|update)( module| page| item)?\s+/i, '');
  return stripped.length > 0 ? stripped : sentence;
}

export function describeChange(change: ProposedChange, timezone: string): Description {
  switch (change.kind) {
    case 'update_assignment':
    case 'update_discussion': {
      const isAssignment = change.kind === 'update_assignment';
      return {
        badge: isAssignment ? 'Assignment' : 'Discussion',
        Icon: isAssignment ? ClipboardList : MessagesSquare,
        tone: 'update',
        title: change.title,
        context: change.moduleName,
        facts: factsForFieldChanges(change.fieldChanges, timezone),
        destructive: false,
      };
    }
    case 'update_page':
      return {
        badge: 'Page edit',
        Icon: FilePen,
        tone: 'update',
        title: change.title,
        context: change.moduleName,
        facts: [OPERATION_LABELS[change.operation] ?? change.operation],
        destructive: false,
      };
    case 'delete_module':
      return {
        badge: 'Delete module',
        Icon: Trash2,
        tone: 'destructive',
        title: structuralTitle(change.summary),
        facts: [],
        destructive: true,
      };
  }
}

/** "less than a minute ago" style, coarse on purpose. */
export function timeAgo(iso: string): string {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'less than a minute ago';
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `about ${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}
