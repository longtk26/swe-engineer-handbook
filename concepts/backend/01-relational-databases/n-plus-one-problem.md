---
title: The N+1 problem
track: backend
section: 01-relational-databases
group: Relational Databases
roadmap: https://roadmap.sh/backend
status: approved
last_reviewed: 2026-12-06
---

# The N+1 problem

> **TL;DR:** The N+1 problem is when code runs one query to load a list of N rows, then one more query for each row to load related data: N+1 queries where one or two would do. It's easy to write by accident, especially with an ORM, and it makes pages slow as data grows. The fix is to load the related data in one go, with a join or a single batched `IN` query (eager loading).

## Why it matters

Each query is a round trip to the database, often taking a millisecond or more. With 10 rows nobody notices; with 1,000 rows a page makes 1,001 round trips and takes seconds. It's one of the most common causes of slow endpoints, and it rarely shows up in development, where tables are small.

## How it works

Say an endpoint lists the latest 50 orders with each customer's email:

1. One query loads the orders: `SELECT * FROM orders ... LIMIT 50`.
2. The code loops over the orders, and for each one loads its customer: `SELECT * FROM customers WHERE id = ?`.
3. That's 1 + 50 = 51 queries for one page.

ORMs make this easy to miss: accessing `order.Customer` in a loop can quietly run a query each time (*lazy loading*), or code calls a repository method per item.

![N+1 makes one round trip per row; eager loading makes two in total](diagrams/n-plus-one-vs-eager.drawio.svg)

The number of round trips on the right (N+1) grows with the number of rows; on the left (eager loading) it stays at two.

### The fixes

| Fix | How | Queries |
|---|---|---|
| Join | `SELECT ... FROM orders JOIN customers ON ...` | 1 |
| Batched `IN` query (eager loading) | Load orders, collect their `customer_id`s, then `SELECT ... FROM customers WHERE id IN (...)` | 2 |
| ORM preload | Ask the ORM to load the relation up front (GORM `Preload`, others call it `include` or `prefetch`) | Usually 2 |

A join is best when you need a few columns from each side; a batched query avoids repeating the parent's columns on every row and works well for one-to-many relations.

## In practice

The N+1 pattern and its fix with GORM, in a repository method that gets its database handle from the context (so it joins any surrounding transaction):

```go
type Customer struct {
	ID    uint
	Email string
}

type Order struct {
	ID         uint
	CustomerID uint
	Customer   Customer
	TotalCents int64
}

// N+1: one query for the orders, then one per order for its customer.
func (r *OrderRepository) ListLatestSlow(ctx context.Context) ([]Order, error) {
	db := database.GetDBFromContext(ctx, r.db)
	var orders []Order
	if err := db.Order("id DESC").Limit(50).Find(&orders).Error; err != nil {
		return nil, err
	}
	for i := range orders {
		db.First(&orders[i].Customer, orders[i].CustomerID) // runs 50 times
	}
	return orders, nil
}

// Fixed: GORM runs the orders query, then one IN query for all their customers.
func (r *OrderRepository) ListLatest(ctx context.Context) ([]Order, error) {
	var orders []Order
	err := database.GetDBFromContext(ctx, r.db).
		Preload("Customer").
		Order("id DESC").Limit(50).
		Find(&orders).Error
	return orders, err
}
```

The SQL the fixed version sends:

```sql
SELECT * FROM orders ORDER BY id DESC LIMIT 50;
SELECT * FROM customers WHERE id IN (7, 12, 31, ...);
```

**Spotting it:** turn on query logging in development and count the queries per request; look for the same statement repeated with different IDs. Tracing tools show it as a long ladder of identical database calls under one request.

## Pitfalls

- **Testing with tiny data.** Five rows hide the problem. Seed realistic amounts of data for performance checks.
- **Hidden loops.** A helper called per item, or a template that touches a relation, can run queries you don't see in the handler.
- **Overcorrecting.** Preloading every relation everywhere loads data you don't need. Load what the endpoint actually uses.
- **Huge `IN` lists.** Batching thousands of IDs into one query can hit limits; page the parent list or batch in chunks.

## Self-check

1. An endpoint shows 200 posts with their authors' names, and runs 201 queries. What's happening?
2. Name two ways to fix it, and how many queries each takes.
3. Why does the problem often go unnoticed in development?
4. How can you detect N+1 queries?

<details>
<summary>Answers</summary>

1. The N+1 problem: one query loads the 200 posts, then one query per post loads its author.
2. A join (1 query) or eager loading with a batched `IN` query on the authors (2 queries).
3. Development databases have few rows, so even N+1 queries finish quickly.
4. Turn on query logging and count queries per request, look for repeated statements with different IDs, or use tracing tools that show each database call within a request.

</details>

## Related

- [Relational databases compared](relational-databases-compared.md): how each database's planner picks a join strategy.
- ORMs (section 09, not written yet): where lazy loading and preloading come from.
- Profiling database performance (section 09, not written yet): finding slow queries in general.
- [REST](../02-apis/rest.md): list endpoints that load related data are where N+1 queries usually hide.
- [Caching basics](../04-caching/caching-basics.md): why you fix N+1 queries before adding a cache in front of the database.
- [Database indexes](../16-scaling-databases/database-indexes.md): indexing foreign keys and reading query plans once the N+1 round trips are removed.
- [Database design patterns: SQL and NoSQL](../17-nosql-databases/database-design-patterns.md): the same problem in document stores when related data is joined in application code.
- [Observability: instrumentation, monitoring and telemetry](../18-building-for-scale/observability.md): spotting N+1 queries in production as repeated database spans in a distributed trace.
- [APIs, caching and scaling traps](../19-interview-questions/apis-caching-and-scaling-traps.md): senior interview questions on query amplification, indexes and connection pools.

## References

- [Preloading (Eager Loading) in GORM](https://gorm.io/docs/preload.html): how `Preload` loads associations in a separate query.
- [GORM guides](https://gorm.io/docs/): the ORM used in the example.
- [Joins Between Tables (PostgreSQL docs)](https://www.postgresql.org/docs/current/tutorial-join.html): the single-query alternative.
- [Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html): checking how the database runs a query.
