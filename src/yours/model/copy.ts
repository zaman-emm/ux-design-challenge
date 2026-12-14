/**
 * Every word the review shows, in one place. Labels are fixed; the only things filled in are
 * data the API already returns (a title, a field label, a value, a quote). No sentence is
 * written for one particular change, so the same set covers any proposal Bevel makes.
 * DESIGN.md lists the same set with when each one shows.
 */

/** Where a change stands. One word or two, used by the marks, the record and the history. */
export const STATUS = {
  approved: 'Approved',
  deleting: 'Marked for deletion',
  rejected: 'Rejected',
  kept: 'Kept',
  held: 'Held',
  open: 'Undecided',
  saved: 'Saved',
  undone: 'Undone',
  dismissed: 'Dismissed',
  editing: 'Editing',
  unchanged: 'Unchanged',
} as const;

/** Row flags: the reason a change wants a look before it's opened. Amber asks, slate tells. */
export const FLAG = {
  review: 'Confirmation required',
  guess: 'Confirm the date',
  outOfSync: 'Out of sync',
  permanent: 'Permanent in Canvas',
  partial: 'Partly approved',
  empty: 'Nothing left to change',
  editing: 'Editing a saved change',
} as const;

/** Small tags on a value or a sentence: where it came from, or what happened to it. */
export const TAG = {
  requested: 'Requested',
  related: 'Related',
  added: 'Added by Bevel',
  guess: 'Bevel’s pick',
  confirmed: 'Confirmed',
  unchanged: 'Unchanged',
  notApplied: 'Not applied',
  notAffected: 'Not affected',
  deleted: 'Deleted with the module',
} as const;

/** What kind of thing a row changes, shown beside its icon. */
export const KIND = {
  assignment: 'Assignment',
  discussion: 'Discussion',
  page: 'Page',
  module: 'Module',
} as const;

/** Every button label. */
export const ACTION = {
  approve: 'Approve',
  hold: 'Not yet',
  reject: 'Reject',
  delete: 'Delete',
  keepModule: 'Don’t delete',
  use: 'Use this',
  leave: 'Leave as is',
  add: 'Add it',
  skip: 'Don’t add',
  matchToo: 'Update too',
  leaveToo: 'Leave as is too',
  edit: 'Edit',
  undo: 'Undo',
  redo: 'Redo',
  reopen: 'Reopen',
  cancel: 'Cancel',
  save: 'Save',
  dismiss: 'Dismiss',
  copy: 'Copy before and after',
  copied: 'Copied',
  copyNote: 'Note for the professor',
  copyRecord: 'Copy record',
  downloadRecord: 'Download record',
  details: 'Details',
  wholePage: 'Whole page',
  changesMarked: 'Changes marked',
  studentView: 'Student view',
  hide: 'Hide',
  history: 'History',
  hideHistory: 'Hide history',
} as const;

/** The two templates that name another thing. */
export const outOfSyncWith = (title: string) => `${FLAG.outOfSync} with ${title}`;
export const relatedTo = (title: string) => `${TAG.related} to ${title}`;

/** Fixed lines that explain where things go. */
export const LINE = {
  savesWhere: 'Saves in Bevel. Not sent to Canvas.',
  notInCanvas: 'Not in Canvas yet',
  nothingToSave: 'Nothing to save yet',
  noneSaved: 'No changes saved',
  allDecided: 'All decided',
  youAsked: 'You asked',
} as const;

/** The receipt's heading: how many changes are saved in Bevel right now. */
export const savedN = (n: number) => `${STATUS.saved} ${n} ${n === 1 ? 'change' : 'changes'}`;

/** The header's progress count, beside one mark per change: "2 of 4 decided", then "All decided". */
export const ofDecided = (of: number) => `of ${of} decided`;
