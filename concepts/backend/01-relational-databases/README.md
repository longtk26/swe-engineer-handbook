---
title: 01 Relational Databases
track: backend
roadmap: https://roadmap.sh/backend
---

# 01 Relational Databases

Most backends store their core data in a relational database: tables of rows linked by keys, queried with SQL. The SQL looks the same from one product to the next, but underneath, PostgreSQL, MySQL, SQL Server, Oracle and SQLite store rows, keep old versions, lock and plan queries in different ways, and those differences decide how each behaves under load. This section explains them, then covers the most common performance mistake when code talks to a database.

![A small shop schema: customers place orders, and each order has items that point to products](diagrams/shop-schema.drawio.svg)

Each line is a relationship through a foreign key: one customer has many orders, and order items link orders to products. The examples in this section use tables like these.

## Concepts

### Relational Databases

| Concept | Status | In one line |
|---|---|---|
| [Relational databases compared](relational-databases-compared.md) | ✅ approved | How PostgreSQL, MySQL, MariaDB, SQL Server, Oracle and SQLite differ inside: storage, MVCC, isolation, locking and query planning |
| [The N+1 problem](n-plus-one-problem.md) | ✅ approved | One query per row instead of one query for all rows, and how to fix it |

Suggested reading order: relational databases compared → the N+1 problem.

## Before this section

- [Basics](../../basics/): how a request reaches your server.

## After this section

- 02 APIs (not written yet): exposing your data to clients.
