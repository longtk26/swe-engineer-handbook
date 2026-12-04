# PRODUCT.md Template & Capability Grounding

PRODUCT.md is the **strategy** half of the design standard. It tells any agent who the product serves, what it can really do, and how it should feel, so that visual decisions in DESIGN.md have something to answer to.

**Boundary rule:** no colors, no font names, no sizes, no component specs. "Calm and trustworthy" belongs here; "slate-900 background" belongs in DESIGN.md.

---

## Capability Grounding (do this before writing section 4)

Design only what the system can support. A typical app in the same category is not evidence.

### Where evidence comes from (strongest first)

1. **Backend implementation:** routes and controllers, handlers, DTO validation, entities, migrations, enums, auth guards and roles.
2. **API contracts:** OpenAPI or Swagger files, GraphQL schemas, Postman collections.
3. **Existing frontend:** pages, API clients, feature folders already calling the backend.
4. **Documentation:** README, `/docs`, PRDs, ADRs, user stories. Docs describe intent; code describes reality.

### Status values

| Status | Meaning | Design consequence |
|---|---|---|
| `Confirmed` | Implementation exists (cite file or endpoint) | Design it |
| `Inferred` | Strong indirect evidence (for example nullable `userId` on orders implies guest checkout) | Design it, flag it for the user to confirm |
| `Planned` | Only in docs or roadmap | Do not design it now; list it under open questions |
| `Absent` | Looked for it, found nothing | Do not design it |
| `Unknown` | Could not inspect (no backend access, private service) | Do not design it; ask |

### New projects (no backend yet)

When the product is being built from scratch, the user's agreed scope is the evidence. A capability the user explicitly confirms for the first release is `Confirmed` with evidence `User scope, <YYYY-MM-DD>`. Ideas the user mentions but does not commit to stay `Planned`. Revisit the table once the backend exists and swap scope evidence for code paths.

### Conflict rule

When docs and code disagree, never silently pick one. Ground the design in the code, record the mismatch in section 11, and ask the user.

### Common traps

Do not add these unless evidence exists: wishlists, reviews and ratings, coupons, multi-currency, loyalty points, recommendations, social login, chat, notifications center, dark-pattern urgency (stock counters, countdown timers).

---

## Template

Copy the structure below. Keep headings and order. Mark anything not supplied by the user or the code as `Inferred`, and put facts you cannot know behind `TODO(user):`.

```markdown
# PRODUCT.md: <Product name>

> Strategy for design decisions. Visual values live in DESIGN.md.
> Last reviewed: <YYYY-MM-DD>

## 1. Product in one line
<What it is, for whom, and the outcome it delivers. One sentence.>

## 2. Users
| Role | Who they are | Context of use | Expertise | Frequency |
|---|---|---|---|---|
| Customer | ... | Mobile, on the move, one hand | Low | Weekly |
| Admin | ... | Desktop, at work, long sessions | High | Daily |

Primary user: <role>. When needs conflict, this role wins.

## 3. Core journeys
Ranked by business importance. Each line: trigger -> steps -> success state.
1. <Browse -> product detail -> add to cart -> checkout -> order confirmed>
2. ...

## 4. Capabilities
| Capability | Status | Evidence | Notes |
|---|---|---|---|
| Product catalog with pagination | Confirmed | `GET /api/v1/products` (src/products/products.controller.ts) | Sort by price, date |
| Guest checkout | Inferred | `orders.user_id` nullable (migrations/003_orders.sql) | Confirm with user |
| Product reviews | Absent | No table, no endpoint | Do not design |

## 5. Surfaces & register
| Surface | Stack | Register | Primary role | Priority |
|---|---|---|---|---|
| Marketing site | Next.js | brand | Prospect | 3 |
| Customer app | Flutter | product | Customer | 1 |
| Admin panel | Next.js | product | Admin | 2 |

`brand` = persuasion and first impression; expressive. `product` = getting a task done repeatedly; calm, dense, predictable.

## 6. Personality
Three to five adjectives, each with what it does **not** mean.
| Is | Is not |
|---|---|
| Confident | Loud, salesy |
| Warm | Cute, childish |
| Precise | Cold, technical jargon |

## 7. References & anti-references
| Learn from | What exactly |
|---|---|
| <Product> | <The specific quality: checkout clarity, density of tables, tone of empty states> |

| Avoid | Why |
|---|---|
| <Product or pattern> | <What would go wrong for our users> |

## 8. Design principles
Three to five, ranked. Each names the trade-off it wins.
1. **<Principle>**: <one sentence>. Wins over <competing value> when they conflict.
2. ...

## 9. Constraints
- Accessibility: <WCAG 2.2 AA minimum, or stricter>
- Locales: <languages, RTL, currency and date formats>
- Regulation and trust: <payments, health, finance, minors, public sector>
- Platforms and performance: <low-end Android, slow networks, offline>
- Existing brand: <assets that must be kept and where they live>

## 10. Content facts
Real numbers, quotes, customer names and legal text the UI may show, each with its source. Anything not listed here must not appear in the UI.
- TODO(user): <fact needed>

## 11. Open questions & mismatches
- <Docs say X, code does Y (paths). Design follows code until resolved.>
- <Planned capability waiting on backend.>
```

---

## Quality bar

- A new teammate can read it in five minutes and predict what the UI should prioritise.
- Every principle could settle a real design argument; "be user-friendly" settles nothing.
- The capability table is the contract: DESIGN.md and later UI work may not exceed it.
