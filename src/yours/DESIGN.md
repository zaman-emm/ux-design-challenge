# DESIGN.md

These are the rules for the review card in `src/yours`, with the reason for each. Colors and type come from Bevel's tokens in `src/index.css`.

## Surfaces

Cards are flat. Each one has a single 1px neutral border and four equal corners, with no gradient. Depth and blur are kept for things that float over content, and the brand comes through in the Bevel mark and the voice.

The card body is #fdfdfd, just off the white page. That's enough for the card to read as its own object in the chat, and it stays lighter than the `muted` fill on controls. White panels inside it sit one level up.

The header sits on a flat `primary-50` band with a `primary-100` line under it. It's the only tinted strip on the card, and the saved record's header uses the same one. The header describes the whole batch and how far along you are, so it gets its own layer in the same hue family as the rest.

There are four levels of container. Each level has a smaller radius than the one holding it, and every radius is on a 4px grid.

| Level | What | Radius | Surface |
| --- | --- | --- | --- |
| 1 | The card, the message box | 16 | #fdfdfd, 1px neutral-300 border |
| 2 | Panels inside a row: settings table, sentences, whole page, notes, record detail | 12 | White, 1px border-border; only an attention note gets a tint |
| 3 | Controls: buttons, segmented controls, date choices, type icons | 8 | Muted fill or white |
| 4 | Segments inside a control, inline marks, category chips | 4 | White chip with a thin ring, or the category's tint |

The "waiting on you" pills are 24px tall with a 12px radius. A segmented control has a 4px inset (3px padding plus its 1px border), so its 8px corner and the 4px segment inside it share a center. Segments sit 4px apart in every segmented control and toggle, so a hovered option's fill never touches the chosen chip. With these rules you can tell what holds what from the corners alone.

Progress works like a to-do list. The header shows one mark per change, in row order, with "N of 4 decided", and there's no legend of colored dots. Each mark is the icon for its state and jumps to its row when clicked. Its tooltip is the change's title. An earlier version said "1 to save · 3 not decided", and people had to decode two counts and then hunt for the rows.

The footer holds one line of text and the buttons. Anything else that shows up there has to be something that needs fixing, because every word next to Save competes with the decision.

When you hover a segmented option, it previews itself as a white chip with a thin ring, in the color that choice would take. Pressing scales it to 0.97. There's no grey pressed state.

All icons are Phosphor. Glyphs in text use the bold weight and the change-type icons use duotone. Stock line icons looked thin and generic next to 12 and 13px text.

Open details sit inside the row in no more than three blocks. The first quotes what you asked, the next shows what changes, and the last appears only when Bevel needs something from you. Reviewers once counted six stacked blocks on one open row, and it read as a wall.

Each date option is one line, and both options are the same height. Bevel's pick sits at the right end of its option, and nothing goes under a date. A second line on one option used to leave an empty gap in the other.

## Color

Normal states use one hue family, Bevel's sky `primary-*`. Amber is the one attention color, and it only means a change needs you. Red is only for deletion and Reject. Text edits and the category tints below are the two exceptions. When five colors share a card, none of them stands out.

Settled facts are plain text. Pills are only for things that need a decision, since a pill asks for attention and a fact that's already true shouldn't.

Every segmented control works the same way. The chosen option is a raised chip with a thin ring in medium weight, and the rest are muted text. Approve fills with the primary color. Reject settles in light red. Don't delete settles in light sky, because keeping the module is the safe choice. A pale chosen state didn't read as chosen, and one pattern is easier to learn.

Anything Bevel decided on its own is Bevel blue with a sparkle. That covers Bevel's pick on a date, Added by Bevel on a sentence, and the Bevel mark on the Confirmation required flag. The person learns this look once and then spots it everywhere.

Removed words have a light red highlight and a thin dark grey strikethrough. Added words have a light green highlight. The text stays near black, so both pass 12:1 contrast, and the highlights only appear inside a sentence. People already read red as removed and green as added. The tints are pale enough that they don't compete with the red on Reject and Delete. When edits were blue, Bevel's own additions got lost among them.

Each category has its own tint. Assignment is sky, Discussion is violet, Page is teal and Module is neutral. The icon tile and the chip after the title share it (a 50 background with 700 text), so they read as one label. A rejected row turns grey, and a module turns red once Delete is chosen. This lets the person tell kinds of change apart quickly, the way Bevel's own list tags them.

## Typography

The card uses Bevel's system sans in three sizes, 14 for content, 13 for summaries and 12 for meta. Weight 600 is only for titles and the Save button, and 500 is for emphasis in text and for chosen options. That gives a clear hierarchy without bringing in a new font.

Everything is in sentence case, with no uppercase labels. Uppercase micro-labels look like generic dashboard chrome.

## Spacing and layout

Nothing moves when state changes. Buttons keep their width and rows don't reflow when a choice is made, so the person never loses their place.

Blocks inside a row are at least 12px apart, and the card has 16px of padding at its edge.

## Motion

Motion uses ease-out `cubic-bezier(0.23,1,0.32,1)` and stays under 300ms. It runs as CSS transitions, so a second click reverses it from wherever it is. Under reduced motion only opacity changes. The glint is the one longer animation. It's decorative, it plays once and it never blocks anything. Motion should confirm an action and never delay one.

Each container has one entrance, and lists in the card don't stagger. People read the card dozens of times in a session, and choreography would slow them down.

Each animation has one job.

| What moves | How | Why |
| --- | --- | --- |
| Details, whole page, record, history | Measured height grows in 300ms on the iOS sheet curve `cubic-bezier(0.32,0.72,0,1)` and closes in 220ms. The content fades and drops 6px into place with it. A closed row's flag line folds away in step | Rows below glide down, so you keep your place. Nothing shrinks first, so the chat never jolts. Closing is quicker because you're done with it |
| Chosen option's chip | Slides to the new choice in 200ms and changes color on the way. Approve pressed with a question still open slides there too, in a light tint, and fills once it's answered | When one chip moves, it reads as one decision changing |
| Progress mark, flag | Settles in from 90% in 160ms when its state changes, and a flag that no longer applies fades out in 160ms | The same mark updates in place, and nothing around it shifts |
| A saved row, the whole card once everything is saved, history | Folds closed or open on the same height curve as details. Anything taller than 400px folds over 300ms on a softer ease-out, `cubic-bezier(0.25,0.46,0.45,0.94)` | A saved row leaves the card where you can see it go, and Undo brings it back the same way. The softer curve keeps the record from racing up when the whole card folds |
| The chat's scroll | Glides 300ms on the same sheet curve as the height. It grows with a row that opens low, and waits for anything folding above to finish first. Scrolling by hand stops it | Whatever you opened or saved lands fully in view, and the chat never lurches past it and back |
| Bevel's pick, Added by Bevel | Bevel blue with a sparkle. A light glint crosses the words once, 1.1s ease-out, when they appear and again on hover, never on a loop | It marks what Bevel decided on its own, and nothing moves while you read |
| Buttons | Scale to 0.97 on press | It confirms the press |
| Mark tooltips | Wait 300ms the first time, then show at once along the row | A passing cursor doesn't flash them, and once you're reading you don't wait |
| A new card | Rises 6px and fades in over 240ms | It shows where the reply came in |

Arrow keys never trigger motion.

## Interaction

Every decision can be undone until the course goes to Canvas, and the screen always says so. Bevel promises "Stay in control of every change", and this is how the card keeps that promise.

Approve never skips a question. On a change with an open question, pressing Approve replaces any earlier choice, opens the row, scrolls the question into view and waits in a light tint. Answering the question fills Approve in. A guess or an added sentence only goes through when the person says yes.

Only one option is ever chosen. Every choice is the same sliding chip, including Approve while it waits on a question.

Arrow keys move focus between options. Only Space, Enter or a click makes a choice, because approving can confirm a guess or mark a deletion and shouldn't happen by accident.

Everything clickable in the review shows the hand cursor, whether the row is open or closed.

## Copy

All labels come from one fixed vocabulary in `model/copy.ts`, and no sentence is written for one particular change. The only filled-in parts are data the API returns, such as a title, a field label, a value or a quote from the request. An engineer codes each state once and it works for any proposal.

| Kind | Labels | Where |
|---|---|---|
| Status | Approved · Marked for deletion · Rejected · Kept · Held · Undecided · Saved · Undone · Dismissed · Editing | Mark labels, record, history, note |
| Flag (row) | Confirmation required (with Bevel's mark, for any guess, added sentence or out-of-sync value) · Permanent in Canvas · Partly approved · Nothing left to change · Editing a saved change | Under the row summary. Amber asks and opens the row, where the details say what to confirm; slate tells; red only for Permanent in Canvas |
| Tag | Requested · Related to *title* · Added by Bevel · Bevel's pick · Confirmed · Unchanged · Not applied · Not affected · Deleted with the module | On a value or a sentence, and in brackets in exported text |
| Kind | Assignment · Discussion · Page · Module | A chip after the row title, tinted like the row's icon tile |
| Heading (inside details) | Confirm the date · Out of sync with *title* · Confirmed | On the note that holds the question |
| Action | Approve · Not yet · Reject · Delete · Don't delete · Use this · Leave as is · Add it · Don't add · Update too · Leave as is too · Edit · Undo · Redo · Reopen · Cancel · Save *n* changes · Dismiss · Copy before and after · Note for the professor · Copy record · Download record · Details / Hide · History (*n*) / Hide history · Whole page | Buttons |
| Line | Saves in Bevel. Not sent to Canvas. · Nothing to save yet · Not in Canvas yet · You asked · *n* of *n* decided · All decided | Footer, record header, request quote, progress count |
| Heading | Saved *n* changes · No changes saved | Record header, with a check when anything saved; time, Canvas state and course sit under it |

Rows and exports follow templates. A row summary is `Label: value · Label: value`, and text changes read `n edits · n additions`. History is `Status: titles · Status: titles`. Exported text is `Title · Label: before → after [Tag]`, under fixed headings (To confirm, Changes, Not changing).

A tooltip names the thing and nothing more. A progress mark's tooltip is the change's title, and the icon shows the state.
