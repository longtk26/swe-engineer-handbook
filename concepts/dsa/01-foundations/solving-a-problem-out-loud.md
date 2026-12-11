---
title: Solving a problem out loud
track: dsa
section: 01-foundations
group: Foundations
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Solving a problem out loud

> **TL;DR:** A coding interview grades how you solve the problem, not only whether you solve it: communication, problem solving, coding and testing. A fixed order of steps helps under pressure: restate and clarify, work through examples, give a brute force, improve it until the interviewer agrees, then code while explaining, test by hand, and state the complexity. Saying each step out loud lets the interviewer follow you and help you.

## Why it matters

Interviewers score more than the final code. A common rubric has four areas: **communication** (do they follow your thinking?), **problem solving** (do you reach a good approach, and can you explain why it works?), **technical competency** (is the code correct and clean?) and **testing** (do you find your own bugs?). A candidate who solves the problem in silence leaves the first two empty. A candidate who reaches only a good brute force but explains it clearly, finds its weak spot and tests it often does better than one who silently writes the optimal code with a bug.

## How it works

![The steps from hearing the problem to stating the complexity, with a loop back while the interviewer pushes for a better approach](diagrams/solve-out-loud.drawio.svg)

Only one step loops: improving the approach until the interviewer agrees. Coding starts after that agreement, not before.

| Step | Time (of 45 min) | What to say |
|---|---|---|
| 1. Restate and clarify | 3–5 min | "So I get a list of integers and a target, and I return the indexes of two values that add up to it. Can the list be empty? Can values repeat? Is there always exactly one answer?" |
| 2. Examples | 2–3 min | "Let me try `[3, 8, 12, 5]` with target 13: 8 and 5 work, so I return `[1, 3]`. And an edge case: `[5, 5]` with target 10." |
| 3. Brute force | 2 min | "The simplest way is to try every pair: two nested loops, O(n²) time, O(1) space." |
| 4. Improve | 3–8 min | "The slow part is the inner loop looking for `target − x`. If I remember every value I've seen in a hash map, that lookup is O(1), so the whole thing is O(n) time and O(n) space. Does that sound good?" |
| 5. Code | 10–15 min | Name each part as you write it: "I'll keep a map from value to index… for each number, first check whether its complement is in the map, then add the number." |
| 6. Test | 5 min | Walk an example through the code line by line, out loud, tracking the variables. Then the edge cases. Fix bugs you find, and say what you fixed. |
| 7. Complexity and follow-ups | 2–5 min | "O(n) time, O(n) space. If the list were sorted, two pointers would use O(1) space." |

### Clarifying questions worth asking

- **Size:** how many items, and how large are the values? (This tells you the target complexity: see [Big-O](big-o-time-and-space-complexity.md).)
- **Edge cases:** can the input be empty? Can there be duplicates, negatives, zeros?
- **Shape:** is the input sorted? Can I change it in place?
- **Output:** return indexes or values? Any order? What if there's no answer?

Ask the ones that change your solution; don't recite the whole list.

### Improving the brute force

Look at what the brute force repeats, then ask which tool removes it:

| The brute force keeps… | Try |
|---|---|
| searching for a value | a hash map or set |
| re-scanning a range it just scanned | a sliding window or prefix sums |
| comparing pairs in a sorted list | two pointers |
| looking for the smallest or largest item again and again | a heap |
| solving the same subproblem again | caching (dynamic programming) |
| searching a sorted range or a yes/no answer that flips once | binary search |

### When you're stuck

Say so, and keep thinking out loud: "I'm looking for a way to avoid the inner loop. What if I sort first?" Work a small example by hand and watch what you do. List the data structures and ask which fits. If the interviewer gives a hint, take it and build on it: hints cost far less than silence.

## In practice

The code for the example above, written while saying each comment out loud:

```python
def two_sum(nums: list[int], target: int) -> list[int]:
    seen = {}                       # value -> index, for everything left of i
    for i, x in enumerate(nums):
        if target - x in seen:      # its partner came earlier
            return [seen[target - x], i]
        seen[x] = i                 # add after checking, so x can't pair with itself
    return []

print(two_sum([3, 8, 12, 5], 13))   # [1, 3]
print(two_sum([5, 5], 10))          # [0, 1]
```

```typescript
function twoSum(nums: number[], target: number): number[] {
  const seen = new Map<number, number>();   // value -> index, for everything left of i
  for (let i = 0; i < nums.length; i++) {
    const j = seen.get(target - nums[i]);   // its partner came earlier?
    if (j !== undefined) return [j, i];
    seen.set(nums[i], i);                   // add after checking, so it can't pair with itself
  }
  return [];
}
console.log(twoSum([3, 8, 12, 5], 13), twoSum([5, 5], 10)); // [ 1, 3 ] [ 0, 1 ]
```

The test walk-through for `[3, 8, 12, 5]`, target 13, sounds like: "i = 0, x = 3, need 10, not seen; store 3 → 0. i = 1, x = 8, need 5, not seen; store 8 → 1. i = 2, x = 12, need 1, no. i = 3, x = 5, need 8, seen at 1: return `[1, 3]`." Then: "for `[5, 5]`, the first 5 isn't in the map yet when I check, so it doesn't pair with itself; the second finds it."

To practise, solve problems with a timer and talk the whole time, even alone, or with a partner who plays the interviewer and pushes back.

## Pitfalls

- **Coding in silence.** The interviewer can't give credit for thinking they can't hear, or help you when you go the wrong way.
- **Coding before agreeing on the approach.** A wrong approach found after 15 minutes of code leaves no time to recover. Get a "sounds good" first.
- **Skipping the brute force.** Saying it takes a minute, proves you understood the problem, and gives you something to improve and to fall back on.
- **Declaring "done" without testing.** Interviewers expect you to find your own bugs. Walk through an example before they ask.
- **Ignoring or arguing with a hint.** A hint is the interviewer telling you where the points are.
- **Asking every clarifying question you know.** Ask the ones that change the solution, then move on.

## Self-check

1. Why give a brute force solution if you already see a faster one?
2. When should you start writing code, and why not earlier?
3. Your brute force searches the list again for each item. Which tool usually removes that, and what does it cost in space?
4. You finish the code with ten minutes left. What do you do before saying you're done?

<details>
<summary>Answers</summary>

1. It shows you understand the problem, gives a correct baseline and its complexity, and makes the improvement easy to explain as "removing the slow part". It is also a fallback if the faster idea doesn't work.
2. After the interviewer agrees with the approach. Coding a wrong or too-slow approach wastes the time you need to fix it.
3. A hash map or set: O(1) average lookups instead of an O(n) search, at the cost of O(n) extra space.
4. Walk an example through the code out loud, tracking the variables; then check edge cases (empty input, one item, duplicates); fix what you find; then state the time and space complexity.

</details>

## Related

- [Big-O: time and space complexity](big-o-time-and-space-complexity.md): stating the complexity, and reading the target from the constraints.
- [Python and TypeScript for coding interviews](python-and-typescript-for-coding-interviews.md): the tools to write the code quickly.
- [Recursion and the call stack](recursion-and-the-call-stack.md): explaining a recursive solution and its stack space.
- [Sorting algorithms](sorting-algorithms.md): "sort first" as a way to improve a brute force.
- [A framework for system design interviews](../../system-design/01-foundations/a-framework-for-system-design-interviews.md): the same clarify-propose-check-in habit for design interviews.
- [Binary search on the answer](../06-binary-search/binary-search-on-the-answer.md): spotting a yes/no answer that flips once.

## References

- [How candidates are evaluated in coding interviews (Tech Interview Handbook)](https://www.techinterviewhandbook.org/coding-interview-rubrics/): the four rubric areas and what each band looks like.
- [Top techniques to approach and solve coding interview questions (Tech Interview Handbook)](https://www.techinterviewhandbook.org/coding-interview-techniques/): clarifying, solving by hand, and optimising time and space.
