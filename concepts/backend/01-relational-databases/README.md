---
title: 03 Relational Databases
track: backend
roadmap: https://roadmap.sh/backend
---

# 03 Relational Databases

Most backends store their core data in a relational database: tables of rows linked by keys, queried with SQL. This section covers how they work, how the main products compare, how to change a schema safely with migrations, and the most common performance mistake when code talks to a database.

![A small shop schema: customers place orders, and each order has items that point to products](diagrams/shop-schema.drawio.svg)

Each line is a relationship through a foreign key: one customer has many orders, and order items link orders to products.

## Concepts

### Relational Databases

| Concept | Status | In one line |
|---|---|---|
| [Relational databases and SQL](relational-databases-and-sql.md) | 📝 draft | Tables, keys, constraints and the SQL to query them |
| [Relational databases compared](relational-databases-compared.md) | 📝 draft | PostgreSQL, MySQL, MariaDB, SQLite, SQL Server and Oracle |
| [Migrations](migrations.md) | 📝 draft | Versioned, repeatable changes to the database schema |
| [The N+1 problem](n-plus-one-problem.md) | 📝 draft | One query per row instead of one query for all rows, and how to fix it |

Suggested reading order: relational databases and SQL → compared → migrations → the N+1 problem.

## Before this section

- [02 Backend Languages](../02-backend-languages/): the code that talks to the database.
- [Version control](../../basics/02-version-control/): migrations live in Git with the code.

## After this section

- 04 APIs (not written yet): exposing your data to clients.
