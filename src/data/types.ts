/**
 * The shape of one agent turn and the changes it proposed.
 *
 * This mirrors what the real app's API returns, simplified. Field values are raw, as the API
 * sends them: dates are UTC ISO strings, submission types are LMS codes, and an unset value
 * is null. Turning them into words a person reads is the UI's job.
 */

/** Every kind of change the agent can propose in this scenario. */
export type ChangeKind =
  | 'update_page'
  | 'update_assignment'
  | 'update_discussion'
  | 'delete_module';

interface BaseChange {
  /** Stable id for this proposed change. */
  id: string;
  kind: ChangeKind;
  /** Name of the thing being changed. */
  title: string;
  /** The module the thing lives in, when it lives in one. */
  moduleName?: string;
}

/** An edit to a content page's body. */
export interface PageEdit extends BaseChange {
  kind: 'update_page';
  /**
   * How the agent edited the page. `replace` means it sent back a whole new body, even if
   * most of it is unchanged.
   */
  operation: 'replace' | 'append' | 'prepend' | 'replace_section';
  currentHtml: string;
  proposedHtml: string;
}

/** One field that changes on an assignment or discussion. */
export interface FieldChange {
  /** The LMS field name, e.g. `points_possible`, `due_at`, `submission_types`. */
  field: string;
  /**
   * Raw values. For a body field (`instructions`, `prompt`) both are null: the body is
   * compared through `currentBodyHtml` and `proposedBodyHtml` instead.
   */
  from: unknown;
  to: unknown;
}

/** An edit to an assignment or a discussion: some settings and maybe its body. */
export interface TypedEdit extends BaseChange {
  kind: 'update_assignment' | 'update_discussion';
  /** Only the fields that change. */
  fieldChanges: FieldChange[];
  /** The proposed value of every editable field, changed or not. */
  fields: Record<string, unknown>;
  currentBodyHtml: string;
  proposedBodyHtml: string;
}

/** An item inside a module. */
export interface ModuleItem {
  type: 'page' | 'assignment' | 'discussion' | 'quiz' | 'file';
  title: string;
}

/** Delete a module and everything in it. */
export interface ModuleDeletion extends BaseChange {
  kind: 'delete_module';
  /** The sentence the API sends, e.g. `Delete module "Week 3"`. */
  summary: string;
  /** What the module holds today. All of it goes with the module. */
  items: ModuleItem[];
}

export type ProposedChange = PageEdit | TypedEdit | ModuleDeletion;

/** A step the agent took while working, shown as a line in the chat. */
export interface AgentStep {
  icon: 'structure' | 'search' | 'page' | 'edit';
  label: string;
  detail?: string;
}

/** One request from the person and everything the agent sent back. */
export interface AgentTurn {
  course: {
    title: string;
    /** IANA timezone. Show dates in this zone, not the browser's. */
    timezone: string;
  };
  /** What the person typed. */
  request: string;
  steps: AgentStep[];
  /** The agent's reply, as simple HTML (bold names only). */
  replyHtml: string;
  /** Short name for the batch, shown at the top of review. */
  workflowTitle: string;
  changes: ProposedChange[];
}
