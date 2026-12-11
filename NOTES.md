# NOTES

## What I changed and why

The review now happens in one card in the chat, not a modal. It reads like the person's own request, checked off.

- **One plain line per change.** For example: "50 points · due Fri, Feb 12, 11:59 PM · students upload a file". The details open in place. Each one starts with **You asked**, quoting the person's own sentence, so they check the agent's work against what they said, not against a diff.
- **Settings show as Now / After you save**, with a short gloss such as "1 week later" or "Now counts toward the grade". **Text edits look like Google Docs suggestions**, because that's the editor designers already use. Only the changed sentences are shown, and the whole page is one click away.
- **Each sentence says where it came from**: *From your request*, *I changed this to match Lab Report 1*, or *I added this*. The person can keep each one or leave the original.
- **Every change gets Approve, Not yet or Reject.** A change starts approved only if everything in it was asked for or follows directly from the request. Anything the agent guessed or added, and anything that deletes, waits for the person. Saving stores what's approved and keeps the "Not yet" changes in a "Still waiting on you" card. That's what Natalie did in transcript 2 while she checked with the chair.
- **The save is honest about what it does.** "Saving keeps these in Bevel. Nothing goes to Canvas or students until you send PSY 210 to Canvas." This answers transcript 2's question, "have I sent anything to Canvas?". The receipt records every decision: what you turned down, values you overrode, guesses you accepted and anything you dismissed. Any decision can be reversed from it, and it can be copied or downloaded for an accreditor (Martin's ask).

## Whose needs came first, and the trade-offs

I designed first for the **instructional designer** carrying out a professor's request: "did it do what I asked, and nothing else?". They're fluent in Docs and the LMS, but new to agents. Faculty come second: any change can be copied as plain before/after text to send them, instead of sharing a screen.

Trade-offs:
- **More words than today's card.** Rows start collapsed, so all four still fit at 1280×720.
- **Fewer one-click approvals.** Only Lab Report 1 starts approved. I chose certainty over speed.
- **No HTML view.** Instead I say when headings, lists and links are unchanged (Tess's worry in transcript 1).

## Things in the data I handled on purpose

- **Dates** are shown in Central time, the course's time zone, with the shift worked out ("1 week later").
- **"Due that Wednesday" is a guess.** The agent chose Feb 10, but the overview's "by Wednesday" points to Feb 3. Both dates are offered, and approving counts as confirming one, which the record notes.
- **The page is labeled "Rewritten" (`replace`), but only 2 sentences changed.** One change wasn't requested: the due date "Feb 5 → 12", which matches the Lab Report. It's linked to that change, so rejecting or putting back the Lab Report flags it, with a one-click fix. "Email me for the link." was invented by the agent and is split out as *I added this*.
- **Side effects are named.** The Lab Report instructions were reworded to match the file upload. The discussion prompt is unchanged, and the review says so.
- **The delete** lists the three *(Fall 2026)* items and says the spring items with the same names stay. It's only marked for deletion until the course is sent to Canvas.
- **Where each sentence came from is computed** from the request and the other changes. Only the "that Wednesday" note is written by hand.

## With another day

- Have the agent return *asked / follows / added / guessed* with each change.
- Test with 3 to 5 designers on a messier batch: a long rewrite, an `append`, and 20 changes at once. Grouping and summaries will need work at that scale.
- Let people edit a value in place, and add an "Ask Bevel to change this" link that pre-fills the composer.
- Check with engineering whether deleting a Canvas module really removes its items. Canvas normally keeps them, but the data says they go.
