# DESIGN.md

Rules for the review card in `src/yours`. Read before any UI change. Each rule has its reason.
Rules come from MZ's own corrections in earlier work (quoted in comments) and from Bevel's
tokens in `src/index.css`. Where a reason is my inference, it says *inferred*.

## Surfaces

**Cards stay flat: one 1px neutral border, no gradients, no tinted headers. The one decorative touch is the cut corner, the bevel the company is named for.**
Why: depth and translucency are kept for things that float over content.
<!-- 2026-10-26, Lumeria: "cards stay flat"; glass only on floating layers, "please keep the translucent layer consistent" -->

**Open details sit inside the row, in at most three blocks: what you asked, what changes, what Bevel needs from you.**
Why: more than that reads as a wall. Reviewers counted six stacked blocks on one open row.
<!-- 2026-12-12, persona review: "an open row stacks a lot… it's a wall"; MZ: "its too cramped" -->

## Color

**One hue family (Bevel's sky `primary-*`) for everything that's normal. One attention color, amber, only for "this needs you". Red only for the deletion.**
Why: color should mean something. When five colors share a card, none of them stands out.
<!-- 2026-10-27, Lumeria defense: "avoided red and green on purpose… Clay is saved for real attention." -->

**Settled facts are plain text, not pills.** Pills are only for what needs a decision.

**Every segmented control looks the same: the chosen option is a white, raised chip with a thin ring, in medium weight; the rest are muted text.** The one exception is Approve, which fills with the primary color.
Why: one pattern to learn. Reviewers said the pale "Use this" state didn't read as chosen.
Why: a pill asks for attention. A fact that's already true shouldn't.

**Insertions and deletions in text use the Google Docs suggestion colors, and only inside the sentence.**
Why: designers already read that convention. *inferred*

## Typography

**Bevel's system sans. Three sizes on the card: 14 for content, 13 for summaries, 12 for meta. Weight 600 only for titles and the Save button; 500 for emphasis inside text and for chosen options.**
Why: a clear hierarchy without a new font. Matching Bevel matters more than taste here. *inferred*

**Sentence case everywhere, no uppercase labels.**
Why: uppercase micro-labels read as generic dashboard chrome.

## Spacing & layout

**Nothing moves when state changes.** Buttons keep their width, and rows don't reflow when a choice is made.
Why: the person should never lose their place.
<!-- 2026-10-27, Lumeria: "make sure the things in the app are state consistent and dont move around" -->

**Leave room.** At least 12px between blocks inside a row and 16px of padding on the card edge.
<!-- "its too cramped", "proportions are off… it seems too pushed in" -->

## Motion

**Ease-out `cubic-bezier(0.23,1,0.32,1)`, under 300ms. Press scales to 0.97. No motion on keyboard actions. Opacity only under reduced motion.**
Why: emil-design-eng. Motion confirms an action and never delays one.

**One entrance per container, no staggered lists in the card.**
Why: the card is read dozens of times a session, so choreography would slow it down. (choreograph)

## Interaction

**Every decision is undoable until the course goes to Canvas, and the screen always says so.**
Why: Bevel promises "Stay in control of every change".

## Copy

**Bevel speaks in first person, plain and kind: say what happened, then what's needed. Never clinical, never a summary at the end.**
Why: MZ checks for "AI slop": the rhythm of three, and endings that sum up.
<!-- 2026-10-27, Lumeria: "kind, plain, never clinical"; "is this big sister energy level writing? or ai slop?" -->

**Lead with the story, not the number.** "1 is straight from your request; 3 need a look" beats "4 changes".
<!-- Lumeria: "lead with the story, not the number" -->

## Process

**Verify with screenshots at 1280×720 before calling anything done. Report fixes as a table.**
<!-- "always always verify before saying its done"; "form a table and let me know the issue and fix done" -->
