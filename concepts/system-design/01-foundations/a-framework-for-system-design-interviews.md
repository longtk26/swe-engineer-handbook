---
title: A framework for system design interviews
track: system-design
section: 01-foundations
group: Foundations
source: System Design Interview, vol. 1, chapter 3
status: draft
last_reviewed:
---

# A framework for system design interviews

> **TL;DR:** A design interview is a 45-minute conversation about a vague problem, and it goes best in four steps: **understand the problem and set the scope** (3–10 min), **propose a high-level design and get buy-in** (10–15 min), **deep dive** into the hard parts (10–25 min), and **wrap up** (3–5 min). You drive: ask before you design, say your assumptions, compare options and give the reason for each choice. The interviewer grades how you think and work with them, not whether your design matches theirs.

## Why it matters

"Design a news feed" has no single right answer, and nobody builds one in 45 minutes. What the interviewer can see in that time is how you work: do you find out what's really needed, make a reasonable plan, know which part is hard, weigh options honestly, and listen when they push back? Those are the things a senior engineer does in a real design review.

Without a plan, candidates fall into the same traps: they start drawing before they know the requirements, spend half the time on the login screen, or run out of time before the interesting part. Four steps with a time budget keep the conversation on track.

## How it works

![The four steps of a 45-minute design interview, with their time budget and what each one leaves on the board: requirements and numbers, a diagram the interviewer agreed to, decisions with reasons, and a list of risks and next steps](diagrams/four-steps.drawio.svg)

Each step ends with something written down, and the next step builds on it; the deep dive is the longest step and the one that sets your level.

### Step 1. Understand the problem and set the scope (3–10 min)

The prompt is vague on purpose. Asking good questions is part of the test, and the answers change the design.

**Ask about:**

- **Features:** what must it do? Which two or three features matter most? Pick those and agree that the rest is out of scope.
- **Users and scale:** how many daily users? How fast is it growing? Mobile, web, or both?
- **Traffic shape:** reads or writes, which is heavier? Any spikes (a live event, a daily batch)?
- **Data:** how big is one item? How long is it kept? Can it be changed or deleted?
- **Quality needs:** how fast must it be? Can it lose data? Is slightly old data acceptable? Which matters more when a network splits: answering, or answering correctly?
- **Constraints:** an existing stack, a cloud provider, a deadline, a budget?

Then **estimate** the traffic and storage that matter ([Back-of-the-envelope estimation](back-of-the-envelope-estimation.md)), and write the requirements and numbers where the interviewer can see them.

> "So we need to post photos and see a feed of people you follow, for 50 million daily users, mostly reading. Likes, comments and search are out of scope for now. A feed may be a few seconds old, but a new post must never be lost. Is that right?"

### Step 2. Propose a high-level design and get buy-in (10–15 min)

1. **API:** the few endpoints the core features need, with their inputs and outputs.
2. **Diagram:** clients, load balancer, services, databases, caches, queues. Start from the usual shape ([Scaling from one server to millions of users](scaling-from-one-server-to-millions-of-users.md)) and add only what the requirements need.
3. **Walk through the main flows** on the diagram: "a user posts a photo: the request goes here, the file goes there, this row is written, this message goes on the queue…" Do the write path and the read path.
4. **Data model:** the main tables or keys, and which database holds them. How much API and schema detail belongs here depends on the problem: for a small, well-defined system (a rate limiter, a game's backend) it's expected; for a huge one (a search engine) boxes and flows are enough. Ask if unsure.
5. **Check it against the numbers:** can each part take the load from step 1?
6. **Ask for buy-in:** "Does this look reasonable before I go deeper? Which part would you like me to focus on?"

Treat the interviewer as a teammate. If they question a part, that's a hint worth taking.

### Step 3. Deep dive (10–25 min)

Pick the two or three parts that are hardest *for this problem*: the interviewer may choose, or you suggest them. For a URL shortener, that's how the short code is generated and how redirects stay fast; for a chat system, how messages reach someone who is online; for a news feed, how posts reach followers' feeds.

For each part:

1. Say what makes it hard ("a celebrity with 50 million followers posts").
2. Give two or three options, with what each one is good and bad at.
3. Choose one, and tie the reason to a requirement from step 1.
4. Say what happens when it fails, and how the system recovers.

Don't spend this time on parts any design has (the load balancer's algorithm, the login page) unless the interviewer asks.

### Step 4. Wrap up (3–5 min)

- **Recap** the design in a few sentences.
- **Bottlenecks:** what breaks first as traffic grows?
- **Failures:** what happens when a server, a database or a whole region goes down?
- **Operations:** what you would monitor and alert on, how you would roll out changes.
- **Next steps:** what you would change at ten times the scale, or with more time.

Never call the design perfect: there is always something to improve, and naming it shows judgement. The interview ends when the interviewer says so; until then, keep asking for feedback.

### What interviewers look for

| Good signals | Red flags |
|---|---|
| Asks questions before designing; writes down the requirements | Starts drawing boxes in the first minute |
| States assumptions and numbers, and uses them | Designs for no particular scale, or a scale nobody asked for |
| Explains why each part is there | Lists technologies without reasons ("we'll use Kafka") |
| Gives options and trade-offs before choosing | Presents one way as the only way |
| Drives the conversation, checks in at the end of each step | Waits to be led, or ignores the interviewer's hints |
| Spends the most time on the hard part of this problem | Spends the most time on parts every system has |
| Names weak spots and failures in their own design | Defends the design against every question |
| Keeps an eye on the time | Runs out of time before the deep dive |

### Mid-level and senior

The steps are the same; the expectations grow.

| | Mid-level | Senior |
|---|---|---|
| Scope | Asks the main questions | Finds the questions that change the design, and sets the scope themselves |
| High-level design | A sound design that works | A sound design reached quickly, with the main risks already named |
| Deep dive | Goes deep on what the interviewer picks | Chooses the right parts to go deep on, compares options in detail, and handles failures without being asked |
| Driving | Follows the structure with some help | Runs the whole interview; the interviewer mostly follows |

## In practice

- **Talk while you draw.** Silence while drawing loses the interviewer. Say what each box is as you add it.
- **Keep the board tidy:** requirements and numbers in one corner, the diagram in the middle, open questions in another corner. You'll point back to them.
- **Check the time at each step.** If scoping is at 12 minutes, say "let me move on to the design" yourself.
- **When you don't know something,** say what you'd need to find out and make a reasonable assumption. "I'm not sure of Redis's exact limits; I'll assume one node handles about 100,000 simple operations per second and check that in a load test."
- **If you're stuck, ask for a hint.** A hint costs far less than ten silent minutes.
- **Use the interviewer's hints.** "What happens if this cache goes down?" usually means that part needs attention.

## Pitfalls

- **Designing for Google scale by default.** Sharding, multiple regions and a dozen services for 10,000 users is over-engineering. Size the design to the numbers you agreed on.
- **Going deep too early.** Choosing the database's index structure before the high-level design is agreed means you may optimise the wrong thing. Breadth first, then depth.
- **Treating it as a test with one answer.** There's no hidden correct diagram. A different choice, well argued, scores better than the "standard" one repeated without reasons.
- **Ignoring the non-functional requirements.** A design that does everything but loses data or takes five seconds per request doesn't meet the brief. Come back to the latency, availability and consistency needs in the deep dive.

## Self-check

1. The interviewer says only "Design a ride-hailing app." List five questions you would ask first, and say how one of the answers would change the design.
2. Why should you agree on the high-level design before going into the deep dive?
3. You're 25 minutes in and still discussing the data model. What do you do?
4. In the deep dive, the interviewer asks: "Why not use a relational database here?" How do you answer well?
5. Give two things a senior candidate does that a mid-level candidate usually doesn't.
6. What belongs in the wrap-up, and why does it matter if the design is already done?

<details>
<summary>Answers</summary>

1. For example: which features are in scope (request a ride, match a driver, track the trip, payment)? How many riders and drivers, and in which cities? How often do drivers send their location? How fast must a match happen? What happens to a ride when a server fails? The location update rate decides a lot: a million drivers sending a location every 4 seconds is 250,000 writes per second, which rules out writing each update to a relational database and calls for an in-memory location store.
2. So you and the interviewer agree on what you're building and where the hard part is. Going deep first risks spending the time optimising a part that turns out to be wrong or unimportant, and leaves no time to fix the overall design.
3. Say so and move on: "I'm spending too long here; let me put down the main tables and come back if needed." Then finish the high-level design and move to the deep dive. Managing your own time is part of the grade.
4. Treat it as a real question, not an attack. Compare both options against the requirements: what a relational database would give (transactions, joins) and what it would cost here (write throughput, scaling), then either keep your choice with the reason, or change it if the comparison favours the other option.
5. For example: they find the questions that change the design without prompting, they pick the parts worth a deep dive themselves, and they talk about failures, monitoring and the next order of scale without being asked.
6. A recap, the bottlenecks, failure cases, monitoring and what changes at ten times the scale. It shows you can judge your own design's limits, which matters as much as the design itself, and it leaves the interviewer with a clear summary.

</details>

## Related

- [Back-of-the-envelope estimation](back-of-the-envelope-estimation.md): the numbers for step 1.
- [Scaling from one server to millions of users](scaling-from-one-server-to-millions-of-users.md): the usual starting shape for step 2.
- [Solving a problem out loud](../../dsa/01-foundations/solving-a-problem-out-loud.md): the same habit of clarifying, proposing and checking in, for coding interviews.
- [Rate limiter](../02-building-blocks/rate-limiter.md): the framework applied to a full design.

## References

- System Design Interview – An Insider's Guide, vol. 1 (Alex Xu), chapter 3: A framework for system design interviews.
