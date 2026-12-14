# Notes

## Who I designed for first

I designed for the instructional designer who is carrying out a professor's request. They're at home in Google Docs and their LMS but new to agents, and they open the review to check that Bevel did what they asked and nothing else. Faculty come second. They get a short note to approve.

## What I changed and why

- The review stays in the chat as one card. Today's modal covers the request the person is checking against. In the chat, the request sits right above the changes, and all four changes fit on a 1280×720 screen.
- Each change is one line, with a tinted chip for its kind (Assignment, Discussion, Page or Module). Every label comes from one fixed list in `src/yours/model/copy.ts`, so an engineer builds each state once. The header shows one mark per change, because a bare "8 changes" count confused people in transcript 1.
- An open change quotes what you asked first. Every value under it is tagged Requested, Related to Lab Report 1, or Added by Bevel. That tag is how the person finds "Email me for the link.", which nobody asked for.
- Text edits look like Google Docs suggestions. Removed words are struck through on light red and added words sit on light green. Removals always show, because in transcript 1 people missed them when the new page "looks fine on its own".
- Each change gets Approve, Not yet or Reject. Not yet holds an item back to check with faculty while the rest are saved. A change starts approved only when it's exactly what was asked.
- When Bevel guessed, the row says "Confirmation required" and the details show both dates, with Bevel's pick in Bevel blue. Blue only ever marks something Bevel did on its own.
- Saving says where it went. The footer reads "Saves in Bevel. Not sent to Canvas.", because people kept asking whether they'd sent anything. After saving, the card becomes a record where any change can still be edited or undone. The record also copies as a note for the professor and downloads for accreditation.
- When details open, the rows below slide down so you keep your place, and a saved row folds away where you can see it go. With reduced motion on, only the fades remain.

Outside `src/yours`, I only narrowed the chat's message box to the width of the chat. The visual rules are in `src/yours/DESIGN.md`.

## What I traded off

- The card uses more words than today's, so rows start closed.
- There's no "approve all". Each change needs its own press. It's slower, but nothing gets approved unseen.
- Arrow keys only move between options. Choosing takes Space, Enter or a click, so nothing gets deleted by accident.
- I kept color to a minimum. Bevel blue covers normal states, amber means a change needs you, and red is only for Delete and Reject.

## Data I handled on purpose

- "Due that Wednesday" could mean Feb 10 or Feb 3, so I show both and ask the person to pick.
- Dates show in Central time, the course's time zone, and shifts are spelled out, like "1 week later".
- The page edit is labeled "replace", but only two sentences change, so only those two show.
- Nobody asked for the overview's due date to move from Feb 5 to Feb 12. It follows the Lab Report date, so the card checks the two against each other.
- The delete lists its three Fall 2026 items, says the spring items with the same names stay, and is flagged "Permanent in Canvas".

## With another day

- Have the agent send back, for each change, whether it was asked, related, added or guessed.
- Test with designers on a messier batch, like 20 changes or a long rewrite.
- Check whether deleting a Canvas module removes its items. Canvas usually keeps them, but the data says they go.
