---
title: Migrations
track: backend
section: 05-relational-databases
group: Relational Databases
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed:
---

# Migrations

> **TL;DR:** A migration is a small, versioned file that changes the database schema: create a table, add a column, add an index. Migrations live in Git with the code, run in order, and a tracking table in the database records which ones have been applied, so every environment ends up with exactly the same schema.

## Why it matters

Without migrations, schema changes are made by hand, differ between laptops, staging and production, and get forgotten. With them, a new developer or a fresh test database gets the right schema with one command, every change is reviewed in a pull request, and deployments can update the database automatically.

## How it works

1. **Write a migration pair.** An `up` file makes the change; a `down` file reverses it. Each pair has a version: a sequence number or a timestamp.
2. **Commit it** with the code that needs it.
3. **Apply it.** The migration tool compares the files with its tracking table (for example `schema_migrations`) and runs, in order, every migration not yet applied.
4. **Record it.** After each successful migration, the tool stores its version in the tracking table, so it never runs twice.
5. **Roll back if needed.** Running `down` reverses the most recent migration.

### Changing a schema without downtime

Code and schema are deployed at different moments, so a change must work with both the old and the new code. The usual pattern is **expand, then contract**. For example, renaming `name` to `full_name`:

![Expand and contract: add the new column, move code and data across, then remove the old column](diagrams/expand-and-contract.drawio.svg)

At every step, the running code still works with the schema, so nothing breaks between deployments.

## In practice

With golang-migrate, migrations are pairs of plain SQL files:

```text
migrations/
├── 20260403163646_create_customers.up.sql
└── 20260403163646_create_customers.down.sql
```

```sql
-- 20260403163646_create_customers.up.sql
CREATE TABLE IF NOT EXISTS customers (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email      VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 20260403163646_create_customers.down.sql
DROP TABLE IF EXISTS customers;
```

```bash
migrate create -ext sql -dir migrations create_customers   # new up/down pair
migrate -path migrations -database "$DB_URL" up            # apply all pending
migrate -path migrations -database "$DB_URL" down 1        # roll back the last one
```

Test that each pair really reverses itself by running up, down, then up again on a disposable database.

## My experience

> _For the owner to fill in: where I've used this, what surprised me, what I'd do differently._

## Pitfalls

- **Editing a migration that has already run.** Environments that applied the old version won't rerun it, so schemas drift apart. Add a new migration instead.
- **Letting the ORM create the schema automatically in production.** Auto-migration hides what changes and can't express careful steps like expand and contract. Keep migrations as the only source of the schema.
- **Breaking running code.** Dropping or renaming a column in the same deploy as the code change breaks the old code still running. Expand first, contract later.
- **Long locks on big tables.** Some changes rewrite or lock a whole table. Check how your database handles the change, and add indexes in a way that doesn't block writes (PostgreSQL's `CREATE INDEX CONCURRENTLY`, for example).
- **Down migrations that don't work.** If you never test them, they won't save you when you need them.

## Self-check

1. How does a migration tool know which migrations still need to run?
2. Why should you never edit a migration that has been applied in a shared environment?
3. Describe the expand-and-contract steps for renaming a column.
4. What's the risk of letting an ORM auto-create the schema?

<details>
<summary>Answers</summary>

1. It keeps a tracking table in the database listing the versions already applied, and runs the files whose versions aren't in it, in order.
2. Environments that already ran it won't run it again, so they keep the old version while new environments get the edited one: the schemas drift apart.
3. Add the new column; deploy code that writes to both; copy existing data into the new column; deploy code that reads only the new one; drop the old column.
4. Changes happen implicitly, can't be reviewed as files, may not be reversible, and can't do careful multi-step changes, so production can end up with an unexpected schema.

</details>

## Related

- [Relational databases and SQL](relational-databases-and-sql.md): the tables and constraints migrations create.
- [Relational databases compared](relational-databases-compared.md): migrations are written in one database's SQL dialect.
- [Git](../04-version-control/git.md): migrations are versioned and reviewed with the code.
- [The N+1 problem](n-plus-one-problem.md): the other everyday database issue in application code, about queries rather than schema.

## References

- [golang-migrate](https://github.com/golang-migrate/migrate): a migration CLI and Go library used in the examples.
- [Evolutionary Database Design](https://martinfowler.com/articles/evodb.html): Martin Fowler and Pramod Sadalage on changing schemas in small, versioned steps.
- [ALTER TABLE (PostgreSQL docs)](https://www.postgresql.org/docs/current/sql-altertable.html): which schema changes lock or rewrite a table.
