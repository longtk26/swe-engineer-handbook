---
title: Relational databases and SQL
track: backend
section: 03-relational-databases
group: Relational Databases
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed:
---

# Relational databases and SQL

> **TL;DR:** A relational database stores data in tables made of rows and columns, and links tables through keys. You describe what data you want in SQL, and the database works out how to get it. Constraints (primary keys, foreign keys, `NOT NULL`, `UNIQUE`) make the database itself guard the correctness of your data.

## Why it matters

Users, orders, payments, permissions: the data most applications can't afford to lose or corrupt usually lives in a relational database. SQL is one of the few skills that has stayed useful for decades and works across PostgreSQL, MySQL, SQLite, SQL Server and Oracle with only small differences.

## How it works

### Tables, rows and keys

| Term | Meaning | Example |
|---|---|---|
| Table | A set of records of one kind | `customers`, `orders` |
| Row | One record | One customer |
| Column | One field, with a type | `email TEXT` |
| Primary key | A column (or columns) that uniquely identifies each row | `customers.id` |
| Foreign key | A column that refers to another table's primary key | `orders.customer_id` → `customers.id` |
| Schema | The definition of all tables, columns and constraints | |

Relationships come from foreign keys:

- **One-to-many:** one customer has many orders (`orders.customer_id`).
- **Many-to-many:** orders and products, through a joining table (`order_items` with `order_id` and `product_id`).

![A small shop schema: customers place orders, and each order has items that point to products](diagrams/shop-schema.drawio.svg)

Each line is a relationship through a foreign key: one customer has many orders, and order items link orders to products.

### Constraints

Constraints are rules the database enforces on every write, no matter which code does it:

- `PRIMARY KEY`: unique and not null.
- `FOREIGN KEY ... REFERENCES`: the referenced row must exist.
- `NOT NULL`, `UNIQUE`, `CHECK (price >= 0)`, `DEFAULT now()`.

Checking a rule only in application code isn't enough: two requests at the same moment can both pass the check. A `UNIQUE` constraint can't be raced past.

### SQL in four verbs

| Verb | Does |
|---|---|
| `SELECT` | Reads rows, optionally filtering, joining, grouping and sorting |
| `INSERT` | Adds rows |
| `UPDATE` | Changes rows |
| `DELETE` | Removes rows |

SQL is *declarative*: you say what you want, and the database's query planner decides how (which index to use, which join order). `EXPLAIN` shows the plan it chose.

## In practice

Creating two related tables (PostgreSQL syntax):

```sql
CREATE TABLE customers (
    id         BIGSERIAL PRIMARY KEY,
    email      TEXT NOT NULL UNIQUE,
    name       TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE orders (
    id          BIGSERIAL PRIMARY KEY,
    customer_id BIGINT NOT NULL REFERENCES customers (id),
    total_cents BIGINT NOT NULL CHECK (total_cents >= 0),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

Reading across both with a join, then summarising:

```sql
-- Each order with its customer's email
SELECT o.id, o.total_cents, c.email
FROM orders o
JOIN customers c ON c.id = o.customer_id
WHERE o.created_at >= now() - interval '7 days';

-- Revenue per customer, biggest first
SELECT c.email, SUM(o.total_cents) AS revenue_cents
FROM customers c
JOIN orders o ON o.customer_id = c.id
GROUP BY c.email
ORDER BY revenue_cents DESC
LIMIT 10;
```

Money is stored as whole cents in an integer column, which avoids the rounding errors of floating-point numbers.

## Pitfalls

- **Rules only in code.** Uniqueness and references checked only in the application break under concurrent requests. Use constraints.
- **Building SQL from strings.** Concatenating user input into SQL allows SQL injection. Always use parameters (`WHERE id = $1`).
- **`SELECT *` everywhere.** It fetches columns you don't need and breaks when columns change. Name the columns.
- **Floats for money.** Use integer cents or a `NUMERIC` type.
- **No index on foreign keys you filter by.** Joins and lookups on `orders.customer_id` get slow as the table grows (indexes are covered in section 18, Scaling Databases).

## Self-check

1. What's the difference between a primary key and a foreign key?
2. How do you model a many-to-many relationship between orders and products?
3. Why is a `UNIQUE` constraint safer than checking for duplicates in application code?
4. What does it mean that SQL is declarative?

<details>
<summary>Answers</summary>

1. A primary key uniquely identifies each row in its own table; a foreign key is a column that points to a primary key in another (or the same) table.
2. With a joining table, such as `order_items`, that has a foreign key to `orders` and a foreign key to `products`, one row per pair.
3. Two requests can check at the same moment, both see no duplicate, and both insert. The database enforces a constraint on every write, so the second insert fails.
4. You describe the result you want, not the steps; the database's planner chooses how to execute it.

</details>

## Related

- [Relational databases compared](relational-databases-compared.md): which database to pick.
- [Migrations](migrations.md): how the schema above is created and changed over time.
- [The N+1 problem](n-plus-one-problem.md): what happens when code runs one query per row instead of a join.
- [Choosing a backend language](../02-backend-languages/choosing-a-backend-language.md): the code that sends these queries.

## References

- [PostgreSQL tutorial](https://www.postgresql.org/docs/current/tutorial.html): the official introduction to SQL and PostgreSQL.
- [Joins Between Tables](https://www.postgresql.org/docs/current/tutorial-join.html): how joins work, with examples.
- [Constraints (PostgreSQL docs)](https://www.postgresql.org/docs/current/ddl-constraints.html): primary keys, foreign keys, unique and check constraints.
- [Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html): reading the query planner's choices.
