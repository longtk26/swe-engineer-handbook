---
title: "Database design patterns: SQL and NoSQL"
track: backend
section: 17-nosql-databases
group: NoSQL Databases
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed:
---

# Database design patterns: SQL and NoSQL

> **TL;DR:** Relational design starts from the data: split it into tables so each fact is stored once, link the tables with keys, and write any query later with joins. NoSQL design starts from the queries: list how the application reads and writes, store what is read together as one item, copy data where needed, and choose keys so each request touches one partition. Almost every pattern on either side trades one thing for another: duplication for faster reads, or flexibility for guarantees.

## Why it matters

The schema outlives the code. A table or a key layout that doesn't fit the way the app reads data makes every feature slower to build and every page slower to load, and changing it later means migrating live data. The two worlds also punish different mistakes. In a relational database the usual mistake is a clever but unchecked structure (a column that points to "any table", a table of attribute-value pairs) that the database can no longer protect. In a NoSQL database the usual mistake is designing it like a relational database: many small collections joined in application code, which makes every screen cost many round trips.

Interviewers ask about this as a design task: "model orders for a shop", "store a comment that can belong to a post or a photo", "design the table for a chat app on DynamoDB".

## How it works

### Two starting points

| | Relational (SQL) | NoSQL (key-value, document, wide-column) |
|---|---|---|
| Start from | The entities and how they relate | The list of access patterns (queries and writes) |
| Unit of storage | A row in a table; an object is spread over several tables | An *aggregate*: one item or document that holds everything read together |
| Duplication | Avoided: each fact is stored once (normalisation) | Accepted: the same data is copied into each item that needs it |
| Relationships | Foreign keys and joins at query time | Embedded inside the item, or a key stored in it and fetched by a second request |
| New query later | Usually just a new SQL statement, maybe an index | Often a new index, a new table, or copying data into a new shape |
| Integrity | Constraints in the database: types, `NOT NULL`, `UNIQUE`, `CHECK`, foreign keys | Mostly in application code; some engines offer optional schema validation |

Graph databases are a third way: they store the relationships themselves as data, so the design starts from the connections you need to follow. Time-series databases are designed around time: points arrive in order, get summarised, and expire.

![The same orders modelled three ways: normalised tables, one order document, and one DynamoDB item collection per customer](diagrams/one-order-three-models.drawio.svg)

Notice where the work happens. The relational version stores each fact once and joins at read time. The document version reads one order in one request, but copies the customer's name into it. The key-value version answers "this customer's profile and orders" in one query, because its keys were designed for exactly that question.

### Relational patterns

The default is a normalised schema: every table has a primary key, every non-key column depends on that key, and relationships are foreign keys. The patterns below are what you add when real data doesn't fit that shape neatly.

**Relationships**

| Pattern | What it is | Use it when |
|---|---|---|
| Foreign key (one-to-many) | `orders.customer_id` references `customers.id` | Always, for one-to-many. Index the referencing column yourself: PostgreSQL doesn't create that index for you |
| Junction table (many-to-many) | `order_items(order_id, product_id, qty, price)`, with both keys as the primary key | Any many-to-many. Extra facts about the link (quantity, price at the time, role) live here |
| Self-reference | `employees.manager_id` references `employees.id` | A row relates to another row of the same table: managers, replies, categories |

**Types and subtypes (inheritance)**

When several kinds of things share some fields (a payment can be a card, a bank transfer or a wallet), there are three classic mappings, named in Martin Fowler's *Patterns of Enterprise Application Architecture*:

| Pattern | Tables | Good | Bad |
|---|---|---|---|
| Single table inheritance | One `payments` table with a `type` column and the columns of every subtype | No joins; simple queries over all payments | Many columns are empty for most rows; subtype columns can't be `NOT NULL` without a `CHECK` per type |
| Class table inheritance | `payments` for shared fields, plus `card_payments`, `bank_payments` with the same key | Clean, every column constrained | A join for every read of a full payment |
| Concrete table inheritance | One full table per subtype, no shared table | Each table is simple and complete | Queries over all payments need `UNION`; IDs must be unique across tables |

Single table inheritance is the usual choice when the subtypes differ by a few columns. Class table inheritance fits when subtypes differ a lot and are often queried on their own.

**Polymorphic associations**

A comment that can belong to a post *or* a photo is often stored as `commentable_type = 'post', commentable_id = 7`. The database can't check that row 7 exists, because a foreign key can only point to one table. Two alternatives keep integrity:

- One nullable foreign key per parent, with a `CHECK` that exactly one is set:

  ```sql
  CREATE TABLE comments (
    id       bigint PRIMARY KEY,
    post_id  bigint REFERENCES posts(id),
    photo_id bigint REFERENCES photos(id),
    body     text NOT NULL,
    CHECK ((post_id IS NULL) <> (photo_id IS NULL))
  );
  ```

- A shared parent table (`commentable_items`) that both posts and photos point to, which is class table inheritance again.

**Flexible attributes**

Products in different categories have different attributes (a shirt has a size, a laptop has RAM). Three options:

| Option | Verdict |
|---|---|
| A column for every attribute | Fine while the list is short and stable |
| Entity-attribute-value (EAV): a table of `(entity_id, attribute, value)` rows | Usually a mistake: no types, no constraints, and every read needs one join per attribute |
| A JSON column next to normal columns | The modern choice. Keep fields you filter, join or constrain on as real columns; put the long tail in JSON |

PostgreSQL's `jsonb` stores JSON in a parsed binary form and can be indexed with GIN; its docs advise `jsonb` over `json` for most applications. MySQL's `JSON` type validates documents and can be indexed through a generated column or a multi-valued index on an array. Oracle also has a native JSON type. Changing one key still locks the whole row (PostgreSQL's docs point this out), so keep the JSON a manageable size.

```sql
CREATE TABLE products (
  id         bigint PRIMARY KEY,
  name       text NOT NULL,
  category   text NOT NULL,
  price      numeric(10,2) NOT NULL CHECK (price >= 0),
  attributes jsonb NOT NULL DEFAULT '{}'     -- size, colour, ram_gb ...
);
CREATE INDEX products_attributes_idx ON products USING GIN (attributes jsonb_path_ops);

SELECT id, name FROM products WHERE attributes @> '{"colour": "red"}';
```

**Trees and hierarchies**

| Pattern | How | Good at | Weak at |
|---|---|---|---|
| Adjacency list | `parent_id` column | Simple; moving a subtree is one update | Reading a whole subtree needs a recursive query |
| Materialised path | A `path` column such as `/1/4/9/` | Reading a subtree is a prefix search | Moving a subtree rewrites every path under it |
| Closure table | A separate table with one row per (ancestor, descendant) pair | Any ancestor or descendant query is one join | More rows and more writes on every insert or move |

Start with an adjacency list. PostgreSQL and MySQL read a subtree with `WITH RECURSIVE`; Oracle supports the same recursive `WITH` (without the `RECURSIVE` keyword and with a column list) and its older `CONNECT BY`:

```sql
WITH RECURSIVE subtree AS (
  SELECT id, parent_id, name, 1 AS depth FROM categories WHERE id = 1
  UNION ALL
  SELECT c.id, c.parent_id, c.name, s.depth + 1
  FROM categories c JOIN subtree s ON c.parent_id = s.id
)
SELECT * FROM subtree;
```

**Denormalising on purpose**

When a read is too slow and the data changes rarely, copy it. Common forms: a cached counter (`posts.comment_count`), a summary table refreshed by a job, a materialised view, or a value copied at the time of an event (`order_items.price` keeps the price the customer paid, even when `products.price` changes later). The last one isn't really duplication: it's a different fact. Every copy needs a rule for how it stays correct: the same transaction, a trigger, or a job that recomputes it.

**History and deletion**

| Pattern | What it is | Watch out for |
|---|---|---|
| Soft delete | A `deleted_at` column instead of `DELETE` | Every query must filter it, and `UNIQUE (email)` blocks re-registering. In PostgreSQL use a partial index: `CREATE UNIQUE INDEX ON users (email) WHERE deleted_at IS NULL` |
| Audit or history table | Every change is copied to `orders_history`, by trigger or by the application | Grows fast; partition or archive it |
| Append-only ledger | Balances are never updated in place: each movement is a new row, and the balance is their sum (or a checked snapshot) | Needs a snapshot or summary row once the ledger is long |

**Big tables**

Partitioning splits one large table into pieces by range (usually by month), list or hash. It helps when queries touch only recent partitions, and when old data is dropped a whole partition at a time instead of with a slow `DELETE`. PostgreSQL's docs say it is normally worth it only for very large tables (a rule of thumb: bigger than the server's memory), and in PostgreSQL a primary key or unique constraint must include the partition key.

For reporting, analytics teams often use a *star schema*: a large fact table (one row per sale) surrounded by small dimension tables (date, product, store). It's denormalised on purpose, for read-heavy aggregate queries, not for an app's day-to-day writes.

### NoSQL patterns

Every aggregate-oriented store (key-value, document, wide-column) follows the same steps:

1. **List the access patterns** before designing anything: "get an order by ID", "list a customer's orders, newest first", "find open orders older than an hour". Include rough volumes and sizes.
2. **Group what is read together** into one item, document or partition.
3. **Choose keys** so each access pattern is one lookup or one range read on one partition, and so traffic spreads evenly over many partitions.
4. **Copy data** into every shape that needs it, and decide how each copy stays up to date.
5. **Add secondary indexes** for the few extra patterns the main key can't serve.

#### Document databases (MongoDB)

The central decision is to **embed or reference**. MongoDB's guidance, in short:

| Embed the child data in the parent document when | Store a reference (an ID) when |
|---|---|
| It "belongs to" the parent (an order's lines, a user's addresses) | The child side has many items, or can grow without limit |
| It's read together with the parent | Copies would be too hard to keep correct |
| It's updated together with the parent | The children are written at different times in a write-heavy workload |
| It's archived together with the parent | The child exists on its own, without the parent |

A document must be smaller than 16 MiB, and a write to one document is atomic. Multi-document transactions exist but cost more, so a good model keeps the data that changes together in one document.

Patterns from MongoDB's docs and common practice:

| Pattern | What it does | Example |
|---|---|---|
| Extended reference | Store the ID *and* the few fields you always display | An order holds `customer: { id, name }`, so listing orders needs no second read |
| Computed values | Calculate on write and store the result | `rating_avg` and `rating_count` on a product, updated with each review |
| Bucket (group data) | One document per group of small records instead of one per record | One document per sensor per hour holding all its readings |
| Outlier | Handle the rare huge case separately | Most books embed their buyers; a bestseller spills extra buyers into overflow documents |
| Polymorphic | Different shapes in one collection, told apart by a field | `type: "card"` and `type: "bank"` payments in one `payments` collection |
| Schema versioning | A `schemaVersion` field, so old and new shapes can live together while the app migrates them | Version 2 splits `name` into `firstName` and `lastName` |
| Archive | Move old documents to another collection or cheaper storage | Orders older than two years |
| Single collection | Keep related documents of different types in one collection, tied by a shared key | A product and its reviews, read together with one query |

#### Key-value databases (DynamoDB, Redis)

**DynamoDB** keys have two parts: a *partition key*, which picks the partition, and an optional *sort key*, which orders items inside it. A query reads one partition, optionally a range of sort keys.

| Pattern | How |
|---|---|
| Single-table design | All entity types share one table; generic key names `PK` and `SK` hold values like `CUSTOMER#42` and `ORDER#2026-12-01#9001` |
| Item collection | All items with the same partition key are read in one query: a customer's profile and orders together |
| Hierarchical sort key | `country#region#city` in the sort key, then `begins_with` reads any level |
| Adjacency list (many-to-many) | One item per relationship, with the target's ID as the sort key; a global secondary index on the sort key answers the reverse question |
| Index overloading | One global secondary index whose key attribute holds different kinds of values for different item types |
| Version items | A `v0_` item always holds the latest version; `v1_`, `v2_` items keep the history |
| Write sharding | Add a suffix (`DATE#2026-12-07#3`) to spread one hot key over several partitions |

AWS recommends as few tables as possible. Single-table design keeps related data together and gives fewer tables to run, but it is harder to learn and every entity shares one backup, encryption and stream setup. One table per entity type is simpler, but a screen that needs several entities makes several requests and joins them in code. Use single-table design when your queries often fetch several entity types together.

**Redis** is modelled around its data structures, not tables. Name keys by entity and ID (`user:42:cart`), pick the structure that matches the operation (a hash for an object, a sorted set for a leaderboard, a list or stream for a queue, a set for unique members), and give data that can be rebuilt a time to live (TTL), so cache entries and sessions expire.

#### Wide-column databases (Cassandra)

Cassandra's docs teach query-first design:

1. Write down the queries the application runs.
2. Create **one table per query**, named after what it returns and how: `hotels_by_poi`, `messages_by_conversation`.
3. The **partition key** comes from what the query filters on; it decides which node holds the data. **Clustering columns** make each row unique and set the order inside the partition.
4. Copy the same data into several tables with different keys. Cassandra has no joins, no foreign keys and no transactions across partitions, so this copying is the design, not a shortcut.

Time series data gets a time bucket in the partition key, such as `(sensor_id, day)`, so one partition doesn't grow forever. Columns shared by every row of a partition can be *static columns*. A well-known anti-pattern is using Cassandra as a queue: deleted rows leave tombstones that later reads must skip, so reads get slower over time.

#### Graph databases (Neo4j)

A graph stores *nodes* (things), *relationships* (typed, directed links between nodes) and *properties* (key-value pairs on both). Nodes have *labels* such as `:Person` or `:Product`. Neo4j's modelling process starts from use cases, builds a first model from the entities and how they connect, then tests the use cases against it with sample data and refactors.

Rules of thumb: if you follow it, make it a relationship, not a property; name relationships as verbs (`(:Person)-[:BOUGHT]->(:Product)`); put facts about a link on the relationship (`BOUGHT {at, qty}`). Graphs pay off when queries follow several hops ("friends of friends who bought this"), which would be many joins in SQL.

#### Time-series databases

Data arrives as timestamped points and is almost never updated. Design for three things: how points are grouped (a series per sensor or per metric, with tags for filtering), how they roll up (keep raw points for days, minute or hour summaries for longer), and when they expire (a retention policy).

### Patterns that cross both worlds

| Pattern | What it is | Use it when |
|---|---|---|
| Polyglot persistence | Different stores for different data in one system: orders in PostgreSQL, sessions in Redis, search in Elasticsearch | A store's strengths clearly match a need; each store adds operations and skills to learn |
| CQRS (command query responsibility segregation) | Separate models, and sometimes separate stores, for writes and reads | Reads and writes need very different shapes or scale; Martin Fowler warns it adds risky complexity for most systems |
| Read model (materialised view) | A copy of data shaped for one screen, rebuilt from the source of truth | A screen needs data from many places, fast |
| Event sourcing | Store every change as an event; current state is derived by replaying them | You need full history and the ability to rebuild state; it's hard to add later |
| Transactional outbox | Write the change and an "event to publish" row in one transaction, publish later | A database change must reliably notify other services |

## In practice

The same shop, three ways, for two access patterns: "show order 9001 with its lines" and "list customer 42's orders, newest first".

**Relational (PostgreSQL, MySQL, Oracle):**

```sql
-- order 9001 with its lines: one query, joins at read time
SELECT o.id, o.status, i.product_id, i.qty, i.price
FROM orders o JOIN order_items i ON i.order_id = o.id
WHERE o.id = 9001;

-- customer 42's orders: served by an index on (customer_id, created_at)
SELECT id, status, created_at FROM orders
WHERE customer_id = 42 ORDER BY created_at DESC LIMIT 20;
```

A new question next month ("best-selling products in Hanoi") is just another query.

**Document (MongoDB):** an `orders` collection, one document per order with the lines embedded, and an index on `{ "customer.id": 1, createdAt: -1 }` for the list.

```json
{
  "_id": 9001,
  "status": "paid",
  "createdAt": "2026-12-01T10:15:00Z",
  "customer": { "id": 42, "name": "An Nguyen" },
  "items": [
    { "productId": 7, "name": "Kettle", "qty": 1, "price": 25.0 },
    { "productId": 3, "name": "Mug", "qty": 2, "price": 6.5 }
  ],
  "total": 38.0
}
```

The customer's name is copied in. If a customer renames themselves, decide whether old orders should show the old name (often yes, like the price) or be updated.

**Key-value (DynamoDB single table):**

| PK | SK | Attributes |
|---|---|---|
| `CUSTOMER#42` | `PROFILE` | name, email |
| `CUSTOMER#42` | `ORDER#2026-12-05#9002` | status, total |
| `CUSTOMER#42` | `ORDER#2026-12-01#9001` | status, total |
| `ORDER#9001` | `ITEM#7` | name, qty, price |
| `ORDER#9001` | `ITEM#3` | name, qty, price |

"Customer 42's orders, newest first" is a query on `PK = CUSTOMER#42` and `begins_with(SK, "ORDER#")`, read in reverse sort-key order. "Order 9001 with its lines" is a query on `PK = ORDER#9001`. "Best-selling products in Hanoi" needs a new index or an export to an analytics store.

## Pitfalls

- **Designing NoSQL like SQL.** One collection per entity and joins in application code turn each screen into many requests: the [N+1 problem](../01-relational-databases/n-plus-one-problem.md) moved into your code. Model around the access patterns instead.
- **Starting a NoSQL design without the access patterns.** A key layout chosen before the queries are known can rarely serve them later without migrating data.
- **Unbounded embedded arrays.** Comments, events or followers embedded in one document grow until reads slow down and the 16 MiB limit is hit. Embed only what is bounded; reference or bucket the rest.
- **Hot partitions.** A partition key with few values (a status, today's date) sends all traffic to one partition. Choose high-cardinality keys, or shard the hot key.
- **Copies without an owner.** Every duplicated field needs a rule for who updates it and when. Without one, copies drift apart.
- **EAV and "any table" columns in SQL.** They look flexible but give up types, constraints and simple queries. Use JSON columns or proper subtype tables.
- **Forgetting soft-deleted rows.** Unique constraints, counts and joins quietly include them unless every query and index accounts for `deleted_at`.
- **Missing indexes on foreign keys.** Joins and cascading deletes scan the child table. Index the referencing columns.

## Self-check

1. In one sentence each, how does the starting point of relational design differ from NoSQL design?
2. A comment can belong to a post or a photo. Why is `commentable_type` + `commentable_id` risky, and what are two safer designs?
3. Products in 40 categories each have their own attributes. Compare EAV with a JSON column. What stays a normal column?
4. In MongoDB, would you embed a blog post's comments? What about an order's lines? Why the difference?
5. Why does `order_items.price` copy the product's price, and why isn't that the same kind of duplication normalisation removes?
6. Design DynamoDB keys so one query returns a customer's profile and their orders, newest first.
7. Your Cassandra table `messages_by_conversation` has partition key `conversation_id`. Busy group chats are getting slow. What do you change?
8. When is single table inheritance a better fit than class table inheritance?

<details>
<summary>Answers</summary>

1. Relational design starts from the entities and their relationships, stores each fact once, and lets any query be written later; NoSQL design starts from the list of queries and shapes items and keys so each query is one cheap request.
2. The database can't enforce a foreign key to "one of several tables", so comments can point to rows that don't exist. Safer: one nullable foreign key per parent with a `CHECK` that exactly one is set, or a shared parent table that both posts and photos reference.
3. EAV gives up types and constraints and needs one join per attribute; a JSON column keeps each product in one row, can be indexed (GIN on `jsonb`, generated columns or multi-valued indexes in MySQL), and is easy to read. Keep fields you filter, sort, join or constrain on (name, category, price) as normal columns.
4. Not usually the comments: they can grow without limit and are often read separately (paged). An order's lines, yes: there are few, they're always read and written with the order, and they belong to it.
5. It records the price the customer actually paid at that moment, which is a different fact from the product's current price. Normalisation removes copies of the *same* fact.
6. `PK = CUSTOMER#<id>`; the profile has `SK = PROFILE`, each order has `SK = ORDER#<date>#<orderId>`. Query the partition (with `begins_with(SK, "ORDER#")` for orders only) and read in reverse sort-key order for newest first.
7. The partition for a busy chat grows without limit. Add a time bucket to the partition key, such as `(conversation_id, month)`, and read the latest bucket first.
8. When subtypes differ by only a few columns and are usually queried together: one table, no joins. Class table inheritance is better when subtypes have many distinct, required fields.

</details>

## Related

- [SQL vs NoSQL: when to use which](sql-vs-nosql.md): choosing the kind of database before designing inside it.
- [Relational databases compared](../01-relational-databases/relational-databases-compared.md): how PostgreSQL, MySQL and Oracle store rows and index them.
- [The N+1 problem](../01-relational-databases/n-plus-one-problem.md): the cost of fetching related data one item at a time, in SQL or in a document store.
- [Transactions and ACID](../09-more-about-databases/transactions-and-acid.md): what a transaction guarantees, and why NoSQL designs keep changes inside one item.
- [Message brokers: queues and event streams](../12-message-brokers/message-brokers-queues-and-event-streams.md): the transactional outbox and event-driven read models.
- Normalisation (section 09, not written yet): the normal forms behind the relational default.
- Types of NoSQL databases (this section, not written yet): each NoSQL family in more depth.
- Database indexes and sharding (section 16, not written yet): how secondary indexes and partition keys work underneath.

## References

- PostgreSQL: [JSON types (`json` vs `jsonb`, GIN indexing)](https://www.postgresql.org/docs/current/datatype-json.html), [WITH queries and recursive CTEs](https://www.postgresql.org/docs/current/queries-with.html), [Table partitioning](https://www.postgresql.org/docs/current/ddl-partitioning.html), [Constraints (foreign keys, `CHECK`)](https://www.postgresql.org/docs/current/ddl-constraints.html).
- MySQL 8.4: [The JSON data type](https://dev.mysql.com/doc/refman/8.4/en/json.html): validation, generated-column and multi-valued indexes, partial updates.
- Martin Fowler, *Patterns of Enterprise Application Architecture* catalog: [Single table inheritance](https://martinfowler.com/eaaCatalog/singleTableInheritance.html), [Class table inheritance](https://martinfowler.com/eaaCatalog/classTableInheritance.html), [Concrete table inheritance](https://martinfowler.com/eaaCatalog/concreteTableInheritance.html).
- Martin Fowler's bliki: [Aggregate oriented database](https://martinfowler.com/bliki/AggregateOrientedDatabase.html), [Polyglot persistence](https://martinfowler.com/bliki/PolyglotPersistence.html), [CQRS](https://martinfowler.com/bliki/CQRS.html), [Event sourcing](https://martinfowler.com/eaaDev/EventSourcing.html).
- MongoDB: [Schema design patterns](https://www.mongodb.com/docs/manual/data-modeling/design-patterns/), [Embedding vs references](https://www.mongodb.com/docs/manual/data-modeling/concepts/embedding-vs-references/), [Embedded data and the 16 MiB limit](https://www.mongodb.com/docs/manual/data-modeling/embedding/).
- Amazon DynamoDB: [NoSQL design](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-general-nosql-design.html), [Data modelling foundations (single vs multi-table)](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/data-modeling-foundations.html), [Modelling relational data](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-relational-modeling.html), [Many-to-many and adjacency lists](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-adjacency-graphs.html), [Sort keys](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-sort-keys.html).
- Apache Cassandra: [Defining application queries](https://cassandra.apache.org/doc/latest/cassandra/developing/data-modeling/data-modeling_queries.html), [Logical data modelling](https://cassandra.apache.org/doc/latest/cassandra/developing/data-modeling/data-modeling_logical.html).
- [What is graph data modelling? (Neo4j)](https://neo4j.com/docs/getting-started/data-modeling/): nodes, relationships, properties, labels and the modelling process.
- [Redis data types](https://redis.io/docs/latest/develop/data-types/): the data structures Redis designs are built from.
