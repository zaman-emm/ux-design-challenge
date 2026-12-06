import type { AgentTurn } from './types';

/**
 * The scenario: an instructional designer asked the agent to get Week 3 ready for the spring term,
 * passing on the professor's list of changes. The agent proposed four changes. Every view renders
 * this one turn.
 */
export const turn: AgentTurn = {
  course: {
    title: 'PSY 210: Research Methods in Psychology',
    timezone: 'America/Chicago',
  },

  request:
    'Getting Week 3 ready for spring. The professor wants Lab Report 1 worth 50 points and due a week later, with a file upload instead of the text box. Make the Week 3 discussion graded, 10 points, due that Wednesday. The professor\'s office hours moved to Tuesdays 2–3 on Zoom, so fix that on the Week 3 overview. And delete the old Week 3 module from last term.',

  steps: [
    { icon: 'structure', label: 'Course structure loaded' },
    { icon: 'search', label: 'Loaded 1 assignment', detail: 'Found 1 result' },
    { icon: 'search', label: 'Loaded 1 discussion', detail: 'Found 1 result' },
    { icon: 'page', label: 'Page content loaded' },
    { icon: 'search', label: 'Found the Fall 2026 module', detail: 'Found 1 result' },
    { icon: 'edit', label: 'Edits ready', detail: 'Editing 4 items' },
  ],

  replyHtml:
    'I drafted four changes for Week 3. <strong>Lab Report 1</strong> is now worth 50 points, due a week later, with a file upload. The <strong>Week 3 Discussion</strong> is graded at 10 points. I updated the professor&rsquo;s office hours on <strong>Week 3 Overview</strong> and proposed removing last term&rsquo;s <strong>Week 3 (Fall 2026)</strong> module.',

  workflowTitle: 'Week 3 updates for spring',

  changes: [
    {
      id: 'chg_assignment',
      kind: 'update_assignment',
      title: 'Lab Report 1',
      moduleName: 'Week 3: Experimental Design',
      fieldChanges: [
        { field: 'points_possible', from: 100, to: 50 },
        { field: 'due_at', from: '2027-02-06T05:59:00Z', to: '2027-02-13T05:59:00Z' },
        { field: 'submission_types', from: ['online_text_entry'], to: ['online_upload'] },
        { field: 'instructions', from: null, to: null },
      ],
      fields: {
        title: 'Lab Report 1',
        points_possible: 50,
        due_at: '2027-02-13T05:59:00Z',
        submission_types: ['online_upload'],
        published: true,
      },
      currentBodyHtml:
        '<p>Write a 4–6 page lab report on the Stroop experiment you ran in lab. Follow APA 7th edition format.</p><p>Paste your report into the text box below. Include your raw data as a table at the end.</p>',
      proposedBodyHtml:
        '<p>Write a 4–6 page lab report on the Stroop experiment you ran in lab. Follow APA 7th edition format.</p><p>Upload your report as a .docx or PDF file. Include your raw data as a table at the end.</p>',
    },
    {
      id: 'chg_discussion',
      kind: 'update_discussion',
      title: 'Week 3 Discussion: Ethics in Research',
      moduleName: 'Week 3: Experimental Design',
      fieldChanges: [
        { field: 'points_possible', from: null, to: 10 },
        { field: 'due_at', from: null, to: '2027-02-11T05:59:00Z' },
      ],
      fields: {
        title: 'Week 3 Discussion: Ethics in Research',
        points_possible: 10,
        due_at: '2027-02-11T05:59:00Z',
        require_initial_post: false,
        published: true,
      },
      currentBodyHtml:
        '<p>Read the summary of the 1971 Stanford Prison Experiment. Would an ethics board approve this study today? Name one change that would make it acceptable, then reply to two classmates.</p>',
      proposedBodyHtml:
        '<p>Read the summary of the 1971 Stanford Prison Experiment. Would an ethics board approve this study today? Name one change that would make it acceptable, then reply to two classmates.</p>',
    },
    {
      id: 'chg_page',
      kind: 'update_page',
      title: 'Week 3 Overview',
      moduleName: 'Week 3: Experimental Design',
      operation: 'replace',
      currentHtml: `<h2>Week 3: Experimental Design</h2>
<p>This week we move from asking questions to testing them. You will learn how psychologists design experiments that can support causal claims, and why so many published studies fail to replicate.</p>
<h3>Learning objectives</h3>
<ul>
<li>Distinguish independent, dependent and confounding variables.</li>
<li>Explain random assignment and why it matters.</li>
<li>Evaluate a published experiment for threats to internal validity.</li>
</ul>
<h3>This week's work</h3>
<ol>
<li>Read Chapter 5 (pp. 112–140) and the Stroop replication article.</li>
<li>Post in the Week 3 Discussion by Wednesday.</li>
<li>Submit Lab Report 1 by Friday, February 5 at 11:59 p.m.</li>
</ol>
<h3>Getting help</h3>
<p>Office hours are Mondays, 10:00–11:00 a.m., in Room 214 of the Science Hall. You can also post questions in the Q&amp;A forum; I check it every weekday.</p>
<p>If you need accommodations for this week's lab, contact the Accessibility Resource Center at least five days before the due date.</p>`,
      proposedHtml: `<h2>Week 3: Experimental Design</h2>
<p>This week we move from asking questions to testing them. You will learn how psychologists design experiments that can support causal claims, and why so many published studies fail to replicate.</p>
<h3>Learning objectives</h3>
<ul>
<li>Distinguish independent, dependent and confounding variables.</li>
<li>Explain random assignment and why it matters.</li>
<li>Evaluate a published experiment for threats to internal validity.</li>
</ul>
<h3>This week's work</h3>
<ol>
<li>Read Chapter 5 (pp. 112–140) and the Stroop replication article.</li>
<li>Post in the Week 3 Discussion by Wednesday.</li>
<li>Submit Lab Report 1 by Friday, February 12 at 11:59 p.m.</li>
</ol>
<h3>Getting help</h3>
<p>Office hours are Tuesdays, 2:00–3:00 p.m., on Zoom. Email me for the link. You can also post questions in the Q&amp;A forum; I check it every weekday.</p>
<p>If you need accommodations for this week's lab, contact the Accessibility Resource Center at least five days before the due date.</p>`,
    },
    {
      id: 'chg_delete_module',
      kind: 'delete_module',
      title: 'Week 3 (Fall 2026)',
      summary: 'Delete module "Week 3 (Fall 2026)"',
      items: [
        { type: 'page', title: 'Week 3 Overview (Fall 2026)' },
        { type: 'assignment', title: 'Lab Report 1 (Fall 2026)' },
        { type: 'quiz', title: 'Week 3 Check-in (Fall 2026)' },
      ],
    },
  ],
};
