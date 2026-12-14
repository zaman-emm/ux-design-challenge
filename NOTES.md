# Notes

I designed for an instructional designer who is carrying out a professor's request. When they open the review, they want to know whether Bevel did what they asked and nothing else. The visual rules are in `src/yours/DESIGN.md`, and every label is in `src/yours/model/copy.ts`. The only change outside `src/yours` is the chat's message box, which I narrowed to the width of the chat.

## Decisions

### Where the review sits

Today's review opens in a modal that covers the request the person is checking against. I kept it in the chat as one card instead, so the request stays right above the changes. All four changes fit on a 1280×720 screen.

### How a change reads

Each change is one line, like "Worth: 50 points · Due: Fri, Feb 12, 11:59 PM". A small chip next to the title says what kind of change it is (Assignment, Discussion, Page or Module), in the same tint as its icon. Every status, flag and button comes from one short list of words, so an engineer builds each state once and it works for any proposal. In transcript 1 a bare "8 changes" count confused people, so the header shows one mark per change instead, and clicking a mark jumps to that row.

### What was asked

An open change starts by quoting what you asked. Each value and sentence under it has a tag that says Requested, Related to Lab Report 1, or Added by Bevel. Nobody asked for "Email me for the link.", and that tag is how the person finds it.

### Text edits

The persona edits in Google Docs every day, so text edits look like Docs suggestions. Only the sentences that changed show up. Old wording is struck through on a light red highlight and new wording sits on a light green one. I kept edits off Bevel blue so that blue only means something Bevel did on its own. In transcript 1, people missed removed sentences because the new page "looks fine on its own", so a removal always shows. The full page is one click away.

### Deciding

Each change has Approve, Not yet and Reject. Designers in the brief held some items back to check with faculty, and Not yet lets them do that. The change stays in the card while the rest get saved. A change starts approved only when it's exactly what was asked, and everything else waits for the person to look at it. If you press Approve on a change that still has an open question, it takes you to the question and approves once you answer.

### When Bevel guessed

The request says the discussion is due "that Wednesday", which could mean Feb 10 or Feb 3. The details ask you to "Confirm the date" and show both dates, one per line. Bevel's pick is in Bevel blue with a sparkle, the same as Added by Bevel, so anything Bevel decided alone looks the same. A closed row shows one flag, "Confirmation required", whenever Bevel needs a yes. If the date the guess depends on changes later, the details say "Out of sync". The delete's flag says "Permanent in Canvas", because a saved delete can still be undone inside Bevel.

### Color

Bevel's sky blue is for normal states, and each kind of change has its own tint for its icon and chip. Amber means a change needs you. Red is only for Delete and Reject. Don't delete is blue, because keeping the module is the safe choice.

### Saving

People in the brief kept asking "have I sent anything to Canvas?" The footer says "Saves in Bevel. Not sent to Canvas." After you save, the card turns into a record that starts with "Saved 3 changes" and "Not in Canvas yet". You can still edit or undo any saved change.

### Motion

When a change opens, its height grows and the rows below slide down, so you don't lose your place. When you pick an option, the chip slides over to it. A saved row folds out of the card, and Undo folds it back. If you click again halfway, the motion reverses from where it is. With reduced motion turned on, only the fades are left.

### Sharing

"Note for the professor" copies the plan under fixed headings with open questions at the top. The record also downloads as a text file with a timed history, which helps with accreditation.

## How I checked it

- I read the whole brief and both transcripts and wrote down every quirk in the data.
- I measured the layout at 1280×720 with every row closed and then with every row open.
- After each round I ran 25 scripted flows. They include holding a change, undoing after save, a guess going out of sync, and using only the keyboard.
- I stepped through every animation frame by frame, here and on a laptop, to catch any jump or scroll lurch.
- Each round I scored visual craft and how easily a designer new to agents could use it, then fixed that round's issues together.

## Trade-offs

- It uses more words than today's card, so rows start closed.
- There's no "approve all". Each change needs its own press, and Save says how many.
- Arrow keys only move between options. Choosing takes Space, Enter or a click, so nothing gets deleted by accident.

## Data I handled on purpose

- Dates show in Central time, the course's time zone, and shifts are spelled out, like "1 week later".
- The page edit is labeled "replace", but only two sentences change, so only those two show.
- Nobody asked for the overview's due date to move from Feb 5 to Feb 12. It follows the Lab Report date, so the card checks the two against each other.
- The delete lists its three Fall 2026 items and says the spring items with the same names stay.

## With another day

- Have the agent send back, for each change, whether it was asked, related, added or guessed.
- Test with designers on a messier batch, like 20 changes or a long rewrite.
- Check whether deleting a Canvas module removes its items. Canvas usually keeps them, but the data says they go.
