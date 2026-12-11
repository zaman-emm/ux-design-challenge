# NOTES

## What I changed and why

The review now happens in one card inside the chat, with no modal. Each change reads like a line in the person's request, checked off:

- **One line per change, in plain words.** For example, "50 points · due Fri, Feb 12, 11:59 PM · students upload a file". The details open in place.
- **"You asked" quotes the person's own sentence**, so they check the agent's work against what they said, not against a diff.
- **Settings show as Now / After you save.** Each one carries a short gloss, like "1 week later", "Half as much" or "Now counts toward the grade". Raw codes such as `online_upload` never appear.
- **Text edits look like Google Docs suggestions.** That's the editor designers already use. Only the changed sentences are shown, with the rest of the page one click away. The current UI calls the page "Rewritten", but only 2 lines actually changed.
- **Every changed sentence says where it came from:** *From your request*, *I changed this to match Lab Report 1* or *I added this*. The person can keep or skip each sentence on its own.
- **Three decisions per change: Approve, Not yet or Reject.** "Not yet" holds a change for later. Saving stores what's approved and leaves held changes in a "Still waiting on you" card. That's what Natalie did in transcript 2 while she waited to hear from the chair.
- **Saving is honest about where the changes go.** "Saving keeps these in Bevel. Nothing goes to Canvas or students until you send PSY 210 to Canvas." Transcript 2's "have I sent anything to Canvas?" is the question this answers.
- **The receipt is a record, not just a toast.** Saved changes can be put back. It also covers the edits the person turned down and any values they overrode, and it can be copied or downloaded. Martin wanted that record for the accreditor.

## Who I designed for first, and the trade-offs

I designed for the instructional designer, who carries out a professor's request and needs to be able to answer "did it do what I asked, and nothing else?". They're fluent in Google Docs and the LMS but new to agents. Faculty come second: every change can be copied out as plain before-and-after text, so the designer can send the exact wording instead of sharing their screen.

Trade-offs:
- **More text than today's card.** To keep it scannable at 1280×720, every change starts collapsed to one summary line plus flags, and the four fit on one screen.
- **Fewer one-click approvals.** A change starts approved only if every part of it traces back to the request. In this scenario only Lab Report 1 does. I chose being sure over saving a click.
- **No HTML view.** Instead, I state when headings, lists and links are unchanged (Tess's worry in transcript 1).

## Things in the data I handled on purpose

- **Dates are shown in the course's time zone (Central),** not the browser's. The due-date shift is worked out from the data: "1 week later".
- **"Due that Wednesday" is a guess.** The agent chose Feb 10, but the overview's own "by Wednesday" points to Feb 3. The design shows both, and the change waits until someone picks one.
- **The overview's "February 5 → 12" wasn't requested.** The agent made it to match the Lab Report. It's labeled that way and linked to the Lab Report: if the Lab Report is rejected or put back, the overview line is flagged as out of step, with a one-click fix.
- **"Email me for the link." was invented by the agent.** It's split out as its own sentence and marked *I added this*.
- **The Lab Report instructions were reworded as a side effect** of the change to file upload.
- **The delete starts undecided,** and saving it turns the button red and names what goes. The three items are listed with their *(Fall 2026)* suffix, and a note says the spring Lab Report 1 and Week 3 Overview with the same names stay.
- **The discussion prompt is unchanged** (`current == proposed`), so it says so instead of showing an empty comparison.
- **Where each line came from is computed, not written by hand.** It compares the request's words and the other changes' new values. The one thing written by hand is the "that Wednesday" note, which stands in for something the agent should send through the API.

## With another day

- Have the agent return *asked / follows / added / guessed* with each change, instead of working it out from the text.
- Usability-test it with 3 to 5 designers on a messier batch: a 40-sentence rewrite, an `append`, and 20 changes at once. I'd expect the page summary and grouping to need work at that size.
- Let people edit a value in place, such as typing a different date.
- Add an "Ask Bevel to change this" link that pre-fills the composer.
- Use the real export format the accreditation teams use.
- Confirm with engineering whether deleting a module in Canvas really removes its items. Canvas usually keeps them; the data says they go.
