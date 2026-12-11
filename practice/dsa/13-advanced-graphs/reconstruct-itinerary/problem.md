---
title: Reconstruct Itinerary
section: 13-advanced-graphs
level: Hard
core: false
pattern: Eulerian path (Hierholzer)
leetcode: https://leetcode.com/problems/reconstruct-itinerary/
---

# Reconstruct Itinerary

## Problem

A traveller left from the airport `"JFK"` and flew on every ticket in a pile exactly once. Each ticket is `[from, to]`, with three-letter airport codes. Rebuild the trip as the list of airports in the order they were visited, starting with `"JFK"`. Several trips may use all the tickets; return the one that comes first in alphabetical order when the lists are compared airport by airport. The same route can appear on more than one ticket, and at least one trip always uses every ticket.

## Examples

1. Input: `tickets = [["JFK", "SEA"], ["SEA", "LAX"], ["LAX", "JFK"], ["JFK", "ATL"]]`
   Output: `["JFK", "SEA", "LAX", "JFK", "ATL"]`
   `"ATL"` comes before `"SEA"` alphabetically, but flying to Atlanta first leaves three tickets that can never be used. The only full trip goes round the loop first.

2. Input: `tickets = [["JFK", "BOS"], ["BOS", "JFK"], ["JFK", "AUS"], ["AUS", "JFK"]]`
   Output: `["JFK", "AUS", "JFK", "BOS", "JFK"]`
   Both loops can go first; Austin first is earlier alphabetically.

## Constraints

- 1 ≤ number of tickets ≤ 300
- Each code is three capital letters, and `from` ≠ `to`
- The tickets always form at least one trip from `"JFK"` that uses all of them

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
