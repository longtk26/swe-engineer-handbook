---
title: Relational databases compared
track: backend
section: 05-relational-databases
group: Relational Databases
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed:
---

# Relational databases compared

> **TL;DR:** PostgreSQL is the usual default for new backends: free, feature-rich and extensible. MySQL and its fork MariaDB are widespread on the web. SQLite is a database in a single file with no server, ideal for local, mobile, embedded and test use. SQL Server and Oracle are commercial databases common in large companies. All speak SQL, with small differences.

## Why it matters

The database outlives most of the code around it, and moving to a different one later is expensive. Knowing what each is good at helps you pick well for a new project, and understand why an existing company uses what it uses.

## How it works

### The six side by side

| Database | Licence and cost | Runs as | Strengths | Typical use |
|---|---|---|---|---|
| PostgreSQL | Open source, free | A server | Standards-compliant, rich types (JSONB, arrays, ranges), strong extensions (PostGIS for maps, pgvector for embeddings), reliable | The default choice for new web backends |
| MySQL | Open-source Community Edition plus commercial editions, owned by Oracle | A server | Very widely deployed, simple to run, large hosting support | Web applications, especially older PHP stacks |
| MariaDB | Open source, free | A server | A community fork of MySQL by its original developers; mostly drop-in compatible | Linux distributions and teams that prefer a community-run MySQL |
| SQLite | Public domain, free | A library inside your app, one file on disk | No server to run, zero setup, tiny, very fast for local reads | Mobile and desktop apps, embedded devices, tests, small sites |
| SQL Server | Commercial, with free Express and Developer editions | A server, on Windows or Linux | Deep integration with .NET, Azure and Microsoft tools, strong reporting | Companies built on Microsoft technology |
| Oracle Database | Commercial, with a free edition | A server | Enterprise features for very large, critical systems; long track record | Banks, governments and large enterprises |

### How they differ in practice

- **SQL dialect.** Basic `SELECT`, `INSERT`, `UPDATE` and `DELETE` are the same. Auto-increment IDs, date functions, string functions, upserts and pagination syntax differ between them.
- **Concurrency.** Server databases handle many writers at once. SQLite allows many readers but only one writer at a time, which is fine for most single-app use and a limit for busy multi-user servers.
- **Features.** PostgreSQL and the commercial databases offer the most advanced SQL (window functions, rich JSON, custom types); all six cover what typical apps need.
- **Operations.** Server databases need running, backups and upgrades, often handled by a cloud provider's managed service. SQLite needs only a file.

### Choosing

1. **No strong reason otherwise?** PostgreSQL.
2. **Data lives with the app on one device, or in tests?** SQLite.
3. **The company already runs one?** Use it: the team's experience and tooling matter more than features.
4. **Microsoft or Oracle shop with licences and DBAs in place?** SQL Server or Oracle.

## In practice

The same "create a table with an auto-generated ID" in three dialects:

```sql
-- PostgreSQL
CREATE TABLE products (id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name TEXT NOT NULL);

-- MySQL / MariaDB
CREATE TABLE products (id BIGINT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(255) NOT NULL);

-- SQLite
CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
```

Small differences like these are why an ORM or a migration tool is usually written against one specific database.

## My experience

> _For the owner to fill in: where I've used this, what surprised me, what I'd do differently._

## Pitfalls

- **Testing on SQLite, running on PostgreSQL.** Differences in types and SQL can hide bugs; run integration tests against the same database as production.
- **Choosing by benchmark.** Real performance depends far more on schema, indexes and queries than on which product you picked.
- **Using SQLite for a busy multi-writer server.** Its single-writer design becomes the bottleneck.
- **Ignoring licence terms.** Check the licence and edition limits before relying on a commercial database's free tier.

## Self-check

1. Why is PostgreSQL a common default for new backends?
2. How is SQLite different from the other five in how it runs?
3. What's the relationship between MySQL and MariaDB?
4. Your tests use SQLite but production uses PostgreSQL. What can go wrong?

<details>
<summary>Answers</summary>

1. It's free and open source, follows the SQL standard closely, has rich types and extensions, and is reliable and widely supported by hosting providers.
2. It isn't a separate server: it's a library inside your application that reads and writes a single file.
3. MariaDB is a community-run fork of MySQL, started by MySQL's original developers, and is mostly compatible with it.
4. SQL and type differences mean queries that pass in tests can fail or behave differently in production, so bugs reach users.

</details>

## Related

- [Relational databases and SQL](relational-databases-and-sql.md): the concepts all six share.
- [Migrations](migrations.md): migration files are written for one database's dialect.
- NoSQL databases compared (section 21, not written yet): when a non-relational database fits better.

## References

- [PostgreSQL documentation](https://www.postgresql.org/docs/current/)
- [MariaDB documentation](https://mariadb.com/docs/): also a practical guide to MySQL-style SQL, since MariaDB is a MySQL fork.
- [Appropriate Uses For SQLite](https://www.sqlite.org/whentouse.html): SQLite's own guide to when it fits and when it doesn't.
- [SQLite Is Serverless](https://www.sqlite.org/serverless.html): what "no server" means.
- [SQL Server technical documentation](https://learn.microsoft.com/en-us/sql/sql-server/)
- [Oracle Database documentation](https://docs.oracle.com/en/database/)
- [DB-Engines ranking](https://db-engines.com/en/ranking): a monthly popularity ranking of database systems.
