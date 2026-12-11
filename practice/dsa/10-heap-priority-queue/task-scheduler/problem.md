---
title: Task Scheduler
section: 10-heap-priority-queue
level: Medium
core: false
pattern: Max-heap plus a cooldown queue
leetcode: https://leetcode.com/problems/task-scheduler/
---

# Task Scheduler

## Problem

A processor must run a list of `tasks`, each named by a capital letter. Every task takes one unit of time, and in each unit the processor either runs one task or sits idle. Two runs of the same letter must be at least `n` units apart: between them there must be `n` or more units of other tasks or idle time. The tasks can run in any order. Return the smallest number of time units needed to run all of them.

## Examples

1. Input: `tasks = ["X", "X", "X", "Y", "Y", "Z"], n = 2`
   Output: `7`
   One best order: X, Y, Z, X, Y, idle, X. The third X has to wait for two units after the second one.

2. Input: `tasks = ["P", "P", "Q", "Q", "R", "R"], n = 1`
   Output: `6`
   P, Q, R, P, Q, R needs no idle time at all.

3. Input: `tasks = ["A", "A", "A"], n = 3`
   Output: `9`
   A, idle, idle, idle, A, idle, idle, idle, A.

## Constraints

- 1 ≤ length of `tasks` ≤ 10⁴
- Each task is a capital letter from `A` to `Z`
- 0 ≤ `n` ≤ 100

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
