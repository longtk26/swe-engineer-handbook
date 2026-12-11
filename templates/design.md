---
title: <Design name, e.g. URL shortener>
track: system-design
section: <02-building-blocks | 03-case-studies>
group: <Building block | Case study>
source: <System Design Interview, vol. 1, chapter N>
status: draft
last_reviewed: <YYYY-MM-DD, set by the owner on approval>
---

# <Design name>

> **TL;DR:** <The design in three sentences: the main parts, how a request flows through them, and the one decision that matters most.>

## Requirements

<Write each requirement as the question you would ask to find it, then the answer you agree on.>

**Functional**

- <"Do short links expire?" Yes, after a year by default.>
- <…>

**Non-functional**

| Need | Target |
|---|---|
| Scale | <daily active users, requests per day> |
| Latency | <e.g. a redirect in under 50 ms> |
| Availability | <e.g. 99.9%> |
| Consistency | <strong or eventual, and where> |

**Out of scope:** <what you agree not to build, so the time goes to what matters.>

## Estimation

<The assumed numbers first, then each result worked out in one or two lines. Round freely: the order of magnitude is what counts.>

| Assumption | Value |
|---|---|
| <Daily active users> | <…> |
| <Writes per user per day> | <…> |
| <Read-to-write ratio> | <…> |
| <Size of one record> | <…> |
| <How long data is kept> | <…> |

- **QPS:** <writes per day ÷ 86,400 ≈ …; peak ≈ 2 × average>
- **Storage:** <records per day × size × days kept ≈ …>
- **Bandwidth:** <QPS × response size ≈ …>

## API and data model

<The main endpoints, then the tables or keys. Only what the design needs.>

```http
POST /api/v1/<resource>
GET  /api/v1/<resource>/{id}
```

| Table or key | Fields | Notes |
|---|---|---|
| <…> | <…> | <the access pattern it serves> |

## High-level design

![<Short description>](diagrams/<name>.drawio.svg)

<One sentence on what to notice in the diagram.>

<Walk through the main flows as numbered steps: the write path, then the read path.>

1. <…>
2. <…>

## Deep dives

<Two to four hard parts. For each one: the options in a table, the choice, and why.>

### <Hard part, e.g. generating the short code>

| Option | How it works | Good | Bad |
|---|---|---|---|
| <…> | <…> | <…> | <…> |

**Choice:** <the option, and the reason in one or two sentences, tied to the requirements above.>

### <…>

## Bottlenecks and trade-offs

- **What breaks first:** <…>
- **What fails, and what happens then:** <a server, a cache node, a whole region>
- **At ten times the scale:** <what changes in the design>

## In 45 minutes

| Step | Time | What to cover for this problem |
|---|---|---|
| 1. Understand the problem and set the scope | 3–10 min | <the questions that change the design most, and the estimate> |
| 2. Propose a high-level design and get buy-in | 10–15 min | <the boxes to draw, the flows to walk through> |
| 3. Deep dive | 10–25 min | <which deep dive to offer first, and why> |
| 4. Wrap up | 3–5 min | <the bottlenecks and failure cases to name> |

## Follow-up questions

<What interviewers ask next. Short answers in the fold-out.>

1. <…>
2. <…>

<details>
<summary>Answers</summary>

1. <…>
2. <…>

</details>

## Self-check

1. <A question that checks understanding of a decision, not memory of the diagram.>
2. <…>
3. <…>

<details>
<summary>Answers</summary>

1. <…>
2. <…>
3. <…>

</details>

## Related

- [<Concept or design>](<relative/path.md>): <how it is used in this design, in a few words>

## References

- System Design Interview – An Insider's Guide, vol. 1 (Alex Xu), chapter <N>: <the chapter this page follows>
- [<Title>](<URL>): <an official doc, paper or engineering blog post, opened before citing>
