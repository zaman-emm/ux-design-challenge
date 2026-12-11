# NOTES

## What I changed and why

The review is now one card in the chat instead of a modal. It reads like the person's own request, checked off.

- **One plain line per change**, like "50 points · due Fri, Feb 12, 11:59 PM · students upload a file". Details open in place. Each change starts with **You asked**, quoting the person's own sentence, so they check the agent's work against what they said, not against a diff.
- **Settings show as Now / After you save**, with a short gloss such as "1 week later". **Text edits look like Google Docs suggestions**, the editor designers already use. Only the changed sentences are shown, and the whole page is one click away.
- **Each sentence says where it came from**: *From your request*, *I changed this to match Lab Report 1*, or *I added this*. It can be kept or left as is.
- **Every change gets Approve, Not yet or Reject.** A change starts approved only if everything in it was asked for or follows directly from the request. Guesses, additions and deletes wait for the person. "Not yet" holds a change for later while the rest are saved, the way Natalie held one back for the chair in transcript 2.
- **The save says what it does.** "Saving keeps these in Bevel. Nothing goes to Canvas or students until you send PSY 210 to Canvas." This answers transcript 2's "have I sent anything to Canvas?". The receipt records every decision: what was turned down, overridden, accepted and dismissed. Any of them can be reversed from there, and the receipt can be copied or downloaded for an accreditor.

## Whose needs came first, and the trade-offs

I designed first for **the instructional designer carrying out a professor's request**. Their question is "did it do what I asked, and nothing else?" They're fluent in Docs and the LMS, but new to agents. Faculty come second: any change can be copied out as plain before-and-after text to send to them.

Trade-offs:
- **More words than today's card.** Rows start collapsed, so all four still fit at 1280×720.
- **Fewer one-click approvals.** Only Lab Report 1 starts approved. I chose certainty over speed.
- **No HTML view.** Instead, the review says when headings, lists and links are unchanged (Tess's worry in transcript 1).

## Data I handled on purpose

- **Dates are shown in Central time**, the course's time zone, and the shift is worked out ("1 week later").
- **"Due that Wednesday" is a guess.** The agent chose Feb 10, but the overview's "by Wednesday" points to Feb 3. Both dates are offered, and the record notes which one was confirmed.
- **The page is labeled "Rewritten", but only 2 sentences change.** The change from Feb 5 to Feb 12 wasn't requested. It matches the Lab Report's new date, so it's linked to that change: rejecting the Lab Report flags it, with a one-click fix. "Email me for the link." was invented by the agent and is marked *I added this*.
- **Side effects are named.** The Lab Report instructions were reworded to match the file upload. The discussion prompt doesn't change, and the review says so.
- **The delete lists the three *(Fall 2026)* items** and says the spring items with the same names stay. It's only marked for deletion until the course is sent to Canvas.
- **Where each sentence came from is computed** from the request and the other changes. Only the "that Wednesday" note is written by hand.

## With another day

- Have the agent return *asked / follows / added / guessed* with each change.
- Test with designers on a messier batch: a long rewrite, an `append`, and 20 changes at once.
- Let people edit values in place, and add an "Ask Bevel to change this" option.
- Confirm whether deleting a Canvas module removes its items. Canvas usually keeps them, but the data says they go.
