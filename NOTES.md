# NOTES

## What I changed and why

The review is now one card in the chat instead of a modal. It reads like the person's own request, checked off.

- **One plain line per change** ("50 points · due Fri, Feb 12 · students upload a file"), with details in place. Each opens with **You asked**, quoting the person's own sentence, so they check the work against what they said, not a diff.
- **Settings show as Now / After you save**, with a short gloss such as "1 week later". **Text edits look like Google Docs suggestions**, the editor designers already use: only changed sentences, with the whole page one click away.
- **Each sentence says where it came from** (*From your request*, *I changed this to match Lab Report 1*, *I added this*). Every sentence and every setting can be used or left as is, so "yes to the points, not the date yet" is possible.
- **Every change gets Approve, Not yet or Reject.** A change starts approved only if everything in it was asked for or follows directly from the request. Guesses, additions and deletes wait for the person, and pressing Approve on a change with a guess or an added sentence opens it and asks those questions first. "Not yet" holds a change for later while the rest are saved, the way Natalie held one back for the chair in transcript 2.
- **The save says what it does.** "Saving keeps these in Bevel. Students see nothing until you send PSY 210 to Canvas", answering transcript 2's "have I sent anything to Canvas?". The receipt checks the result against the request ("1 saved only in part"), shows the same before/after view, lets any saved change be adjusted or undone until it goes to Canvas, keeps a timed history ("Held Week 3 Discussion for later"), and can be downloaded for an accreditor.

## Whose needs came first, and the trade-offs

First, **the instructional designer carrying out a professor's request**, asking "did it do what I asked, and nothing else?" Fluent in Docs and the LMS, new to agents. Faculty come second: **Copy a note for the professor** writes the plan in plain prose with the open questions ("did you mean Wed, Feb 10 or Wed, Feb 3?"), and any single change can be copied as before-and-after text.

Trade-offs:
- **More words than today's card.** Rows start collapsed, so all four still fit at 1280×720.
- **No "approve all".** Only Lab Report 1 starts approved, and the button names exactly what it does ("Save 3 changes and mark 1 module for deletion"). Certainty over speed, given transcript 1's batch-count confusion.
- **Deliberate keyboard choices.** Each decision is one tab stop; arrows move focus and only Space or Enter chooses, so nothing is confirmed or deleted in passing.
- **Quiet motion.** Presses scale to 0.97 in 160ms and details fade in over 200ms with a strong ease-out; movement is dropped under reduced motion.
- **No HTML view.** Instead, the review says when headings, lists and links are unchanged (Tess's worry in transcript 1).

## Data I handled on purpose

- **Dates are shown in Central time**, the course's time zone, and the shift is worked out ("1 week later").
- **"Due that Wednesday" is a guess.** The agent chose Feb 10, but the overview's "by Wednesday" points to Feb 3. Both dates are offered, and the record notes which one was confirmed.
- **The page says "Rewritten", but only 2 sentences change.** Feb 5 → 12 wasn't requested; it matches the Lab Report, so the two are checked against each other both ways, with a one-click fix if they drift apart. "Email me for the link." was invented by the agent and is marked *I added this*.
- **Side effects are named.** The Lab Report instructions were reworded to match the file upload. The discussion prompt doesn't change, and the review says so.
- **The delete lists the three *(Fall 2026)* items** and says the spring items with the same names stay. It's only marked for deletion until the course is sent to Canvas.
- **Provenance is computed** from the request and the other changes; only the "that Wednesday" note is hand-written.

## With another day

- Have the agent return *asked / follows / added / guessed* with each change.
- Test with designers on a messier batch: a long rewrite, an `append`, and 20 changes at once.
- Let people edit values in place, and add an "Ask Bevel to change this" option.
- Confirm whether deleting a Canvas module removes its items. Canvas usually keeps them, but the data says they go.
