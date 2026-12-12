# NOTES

## What I changed and why

The review is one card in the chat instead of a modal. It reads like the person's own request, checked off. The visual rules are in `src/yours/DESIGN.md`.

- **One plain line per change** ("50 points · due Fri, Feb 12 · students upload a file"). Opening a change starts with **You asked**, quoting the person's own sentence, so they check the work against what they said.
- **Settings show as Now / After you save. Text edits look like Google Docs suggestions**, showing only the sentences that change. The whole page is one click away, with changes marked or as students will see it.
- **Each sentence says where it came from**: *From your request*, *I changed this to match Lab Report 1*, or *I added this*. Any sentence or setting can be used or left as is, so "yes to the points, not the date yet" works.
- **Every change gets Approve, Not yet or Reject.** Only a change that is entirely what was asked starts approved. If a change has a guess or an added sentence, pressing Approve opens it and asks about those first. "Not yet" holds a change back while the rest are saved, the way Natalie held one for the chair.
- **The save says what it does**: "Saving keeps these in Bevel. Students see nothing until you send PSY 210 to Canvas." The record that follows lets any saved change be adjusted or undone until it goes to Canvas. It keeps a timed history and downloads as text for an accreditor.

## Whose needs came first, and the trade-offs

I designed first for **the instructional designer carrying out a professor's request**, who asks "did it do what I asked, and nothing else?" Faculty come second. **Copy a note for the professor** writes the plan in plain prose and puts the open questions first, each with its reason.

Trade-offs:
- **More words than today's card.** Rows start collapsed, so all four fit at 1280×720.
- **No "approve all".** The Save button names exactly what it does ("Save 3 changes and mark 1 module for deletion"), because transcript 1 shows how a bare count confuses.
- **Deliberate keyboard.** Arrows move between Approve, Not yet and Reject, but only Space, Enter or a click chooses. That way nothing gets confirmed or deleted in passing.
- **Quiet motion.** Presses scale to 0.97 and details ease in over 200ms. Movement is dropped under reduced motion.

## Data I handled on purpose

- **Dates are in Central time**, the course's zone, and the shift is spelled out ("1 week later").
- **"Due that Wednesday" is a guess.** The agent chose Feb 10, but the overview's "by Wednesday" points to Feb 3. Both dates are offered, with reasons.
- **The page says "replace", but only 2 sentences change.** The Feb 5 → 12 edit wasn't asked for. It follows the Lab Report date, so the two are checked against each other, and a drift gets a one-click fix. The agent invented "Email me for the link.", so the review asks about it before it's saved.
- **Side effects are named.** The Lab Report instructions were reworded to match the upload. The discussion prompt stays the same, and the review says so.
- **The delete lists its three *(Fall 2026)* items** and says the spring items with the same names stay.

## With another day

- Have the agent return *asked / follows / added / guessed* with each change, instead of computing it.
- Test with designers on a messier batch, such as a long rewrite or 20 changes.
- Let people edit a value in place, or ask Bevel to redo one change.
- Confirm whether deleting a Canvas module removes its items. Canvas usually keeps them, but the data says they go.
