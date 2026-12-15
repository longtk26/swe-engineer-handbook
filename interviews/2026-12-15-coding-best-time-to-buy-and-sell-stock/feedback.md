# Coding: Best Time to Buy and Sell Stock

2026-12-15 · coding mode · agy · TypeScript · 45 min · hints allowed

## Verdict: lean no hire

This is a lean no hire. The candidate ultimately wrote a clean O(n) time, O(1) space TypeScript solution that passed all 9/9 test cases, accurately traced the tricky `[4, 9, 2, 6, 1, 5]` example, and correctly justified both time and space complexity. However, for an Easy problem, reaching the optimal approach took nearly 15 minutes and required Hint 1, debugging a loop-counter mutation bug (`right = left + 1` inside the `for` loop) required Hint 2 and 6 runs, and there were repeated 90+ second silences with no clarifying questions or edge cases proposed. Neither follow-up was solved—the candidate had no idea for unlimited transactions and missed the key subtlety of separating candidate `minDay` from winning `(bestBuyDay, bestSellDay)` in the streaming version.

Hidden tests: 9/9 passed · hints used: 2

## Skills

| Skill | Score | What you did | What was missing |
|---|---|---|---|
| communication | 2/4 | Explained the sliding-window/two-pointer plan before coding (at 14:40), walked through the finished code (26:28), traced the first example step by step when prompted, asked to clarify Follow-up 2 when confused, and proactively asked during wrap-up to hear the streaming solution. | Asked zero clarifying questions during the clarify phase (moving on after 0:19 without checking empty/single-day inputs, duplicates, or zero prices), went silent for 90+ seconds repeatedly across approach, coding, debugging, and follow-up instead of thinking aloud, gave terse initial descriptions of the brute-force loop, and waited to be asked before stating space complexity. |
| problem solving | 2/4 | Described the O(n²) pair-checking brute force with prompting, recognized its quadratic time complexity, and used Hint 1 to formulate a valid O(n) two-pointer algorithm without falling into the global-min-before-max trap. | Needed nearly 15 minutes and Hint 1 to reach the O(n) algorithm for an Easy problem, had no approach for Follow-up 1 (unlimited transactions via summing positive daily gains), and on Follow-up 2 (streaming with buy/sell indices) missed the key invariant of keeping candidate `minDay` separate from winning `(bestBuyDay, bestSellDay)` even after being probed on the late-low case. |
| coding | 2/4 | Produced clean, concise TypeScript that passed all 9/9 test cases (including hidden cases), safely handled single-day, empty, decreasing, duplicate, and zero-price inputs, and removed debug `console.log` statements before declaring done. | Took 17 minutes and 6 runs to finalize a 12-line solution due to mutating the `for`-loop counter (`right = left + 1`) inside the loop, which caused out-of-bounds `NaN` values and skipped indices; initially tried patching the return with `maxProfit ?? 0` rather than fixing the root cause; needed Hint 2 to locate the bug; and had minor TypeScript style rough edges (local `maxProfit` shadows the function name `maxProfit`, inconsistent semicolons and spacing). |
| verification | 2/4 | Accurately traced `[4, 9, 2, 6, 1, 5]` step by step when asked (aside from a brief slip mentioning profit `-1` when price `1` updated `left` to `right`), correctly stated O(n) time and justified O(1) space complexity using constant scalar variables, and used `console.log` to inspect `NaN` and skipped indices after Hint 2. | Did not dry-run code before running tests, tried a guess-and-patch fix (`maxProfit ?? 0`) instead of tracing the failing `[8, 6, 5, 3]` case until prompted twice, and proposed no edge cases when explicitly asked (skipping single-day, empty input, flat duplicates, zero price, and profit on the last day) before asking to move on to follow-ups. |

## Time per phase

| Phase | Spent | Planned |
|---|---|---|
| Problem and clarify | 0:19 | 4:00 |
| Approach | 9:21 | 8:00 |
| Code | 17:04 | 20:00 |
| Test | 6:15 | 5:00 |
| Follow-up | 6:19 | 5:00 |
| Wrap-up | 3:32 | 3:00 |

## Strengths

- Translated Hint 1 into a clean, optimal O(n) time / O(1) space two-pointer solution that passed all 9/9 test cases (including hidden cases) without falling into the global-min-before-max trap.
- Accurately walked through the non-trivial `[4, 9, 2, 6, 1, 5]` example step by step and clearly justified both O(n) time and O(1) space complexity.
- Stayed persistent and coachable—removed debug logs before finishing, returned in wrap-up to take a shot at the streaming follow-up, and asked to learn the key trick before ending.

## To improve

- Ask targeted clarifying questions before jumping into the approach and narrate your thinking continuously rather than sitting silent for 90+ seconds during approach, coding, and follow-ups.
- Debug failed runs by hand-tracing the failing input through your variables instead of patching symptoms (like adding `?? 0` for a `NaN`), and avoid mutating a `for`-loop index inside the loop body.
- Proactively enumerate and verify edge cases (single-day or empty array, strictly decreasing prices, flat duplicates, zero prices, profit on the final day) before moving on from testing.
- Practice common greedy and streaming extensions—such as summing positive daily deltas for unlimited transactions and separating candidate state (`minDay`) from committed best state (`bestBuyDay`, `bestSellDay`).

## Say it like this

**clarify:** Before I jump in, I want to double-check a few constraints. Can prices contain duplicate values or zero, and are all prices guaranteed to be integers? Also, since the input can have just one day—or defensively even be empty—returning zero whenever no profitable trade exists is right, correct? And just to confirm, we can only make at most one buy and one sell on a strictly later day.

**approach:** A brute-force solution checks every pair of buy and sell days in quadratic time, which is too slow for a hundred thousand days. Notice that if we decide to sell on a particular day, the only earlier day that matters is the cheapest day before it. So we can scan the array once from left to right while tracking the lowest price seen so far and the best profit found so far. That brings the runtime down to linear time with constant extra space.

**code:** I will maintain two variables: the best profit starting at zero and a buy pointer starting at day zero. As my sell pointer moves through each day in a single loop, if today's price is cheaper than our current buy price, I move the buy pointer to today because a lower price can only improve future sales. Otherwise, I compute today's profit against that buy price and update the best profit if it is higher. I will leave the loop counter untouched inside the loop body so every day is visited cleanly once.

**test:** Let me trace four, nine, two, six, one, five step by step. Day zero sets the buy price to four, day one gives a profit of five, day two lowers the buy price to two, day three gives a profit of four which does not beat five, day four lowers the buy price to one, and day five gives four, so we return five. Beyond the examples, I want to check edge cases: strictly decreasing prices like eight, six, five, three should return zero, a single-day or empty array should return zero, flat duplicates like three, three, three should return zero, and a price of zero should work without any falsy-value bugs.

**follow-up:** If we can make unlimited transactions while holding one share at a time, we can greedily add every positive day-to-day price increase, because any multi-day gain equals the sum of its daily increases. For an unbounded stream where we also need the winning buy and sell days, we still need only constant space by keeping a day counter, the lowest price so far, and the day that low appeared. The key detail is storing the winning buy and sell days separately and updating them only when a new profit strictly beats our best profit, so a late low like one in our first example does not overwrite the winning trade.

## Your final code

```typescript
export function maxProfit(prices: number[]): number {
  let maxProfit: number = 0;
  let left = 0;
  for (let right = 0; right < prices.length; right++) {
      if (prices[left] > prices[right]) {
        left = right
      }
      const profit = prices[right] - prices[left]
      maxProfit = Math.max(maxProfit, profit)
  }
  return  maxProfit 
}
```

## Model solution

```typescript
export function maxProfit(prices: number[]): number {
  // Fewer than two days means no valid buy-then-sell pair exists.
  if (prices.length < 2) {
    return 0;
  }

  let minPrice = prices[0];
  let bestProfit = 0;

  for (let day = 1; day < prices.length; day++) {
    const price = prices[day];
    if (price < minPrice) {
      // A new low cannot yield a positive profit today, but it is strictly
      // better as a buy price for every later day.
      minPrice = price;
    } else {
      // The best trade selling today pairs with the lowest earlier price.
      const profit = price - minPrice;
      if (profit > bestProfit) {
        bestProfit = profit;
      }
    }
  }

  return bestProfit;
}
```

## Review

- [solving a problem out loud](../../concepts/dsa/01-foundations/solving-a-problem-out-loud.md)
- [sliding window](../../concepts/dsa/04-sliding-window/sliding-window.md)
- [greedy algorithms](../../concepts/dsa/16-greedy/greedy-algorithms.md)
- [python and typescript for coding interviews](../../concepts/dsa/01-foundations/python-and-typescript-for-coding-interviews.md)

## Problems to try next

- `make dsa p=longest-substring-without-repeating-characters`
- `make dsa p=container-with-most-water`
- `make dsa p=maximum-product-subarray`

## Next steps

1. Run a 60-second opening routine on every practice problem: restate the goal, ask 2–3 clarifying questions (bounds, zeros, duplicates, empty/single-element inputs), and practice speaking a brief update every 20–30 seconds so long silences don't build up.
1. Practice dry-running code with a small table of loop variables (`left`, `right`, `profit`, `maxProfit`) before hitting Run and whenever a test fails, keeping `for`-loop counters unmodified inside the loop body.
1. After getting examples to pass, always list 4–5 edge cases aloud and spend 5 extra minutes practicing one greedy and one streaming/index-tracking variation of the same problem.
