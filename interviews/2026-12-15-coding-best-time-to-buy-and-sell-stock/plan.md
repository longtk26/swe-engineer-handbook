# Coding: Best Time to Buy and Sell Stock

2026-12-15 · coding mode · agy · TypeScript · 45 min · hints allowed

## Brief

The interviewer's private brief, written before the interview and shown only after it.

Pattern: Single pass with running minimum. Phases: Problem and clarify 4 min, Approach 8 min, Code 20 min, Test 5 min, Follow-up 5 min, Wrap-up 3 min. Tests: `practice/dsa/04-sliding-window/best-time-to-buy-and-sell-stock/tests.json`, 9 cases, the first 2 shown as examples; the reference solution passed all of them (attempt 1).

## Approach

- **Brute force:** Try every pair of days (buy, sell) with buy < sell, compute prices[sell] - prices[buy], and track the highest profit (floored at 0). This takes O(n²) time and O(1) space, which times out for n up to 10⁵.
- **Optimal:** Scan prices once from left to right while tracking two values: the lowest price seen so far (minPrice) and the largest profit found so far (bestProfit). If you sell on day i, the best possible buy day must be the cheapest day before i, so price - minPrice is the only candidate profit needed for day i. Whenever today's price is cheaper than minPrice, update minPrice for all future days (selling today would lose money anyway); otherwise update bestProfit if price - minPrice improves it. Because every valid buy-then-sell pair (b, s) has b < s, the optimal sell day s will always see a minPrice at most prices[b] (and equal to prices[b] for the true optimal buy day).
- **Complexity:** O(n) — one linear pass through prices doing O(1) work per day. time, O(1) — only two scalar variables (minPrice and bestProfit) are maintained regardless of input size. space

## Clarifications

- **(open)** Can prices contain duplicate values or floating-point numbers, and can a price be 0? Duplicates are allowed (e.g., [3, 3, 3] returns 0), and all prices are integers in [0, 10⁴]. Note that 0 is a valid price, so avoid falsy checks or initializing a minimum price to 0.
- **(open)** Could the input array be empty or contain only a single day? The constraints guarantee at least 1 day, so length 1 is definitely possible and must return 0. Guarding against an empty array by returning 0 is also good defensive practice.
- Is short-selling allowed (selling before buying)? No—you must buy first and sell on a strictly later day, so short-selling is not allowed.
- Can I complete multiple buy-and-sell transactions? At most one buy and one sell. You can also make zero transactions if no profitable trade exists.
- If prices only decrease, should I return the smallest loss (a negative number) or 0? Return 0, because you can choose not to trade at all rather than take a loss.

## Hints

1. In the brute-force approach, for each sell day you re-scan every earlier day to test possible buy prices. If you already know you are selling on day j, which single earlier day actually matters?
2. You only ever need the lowest price that appeared before day j. How can you keep track of that lowest earlier price in O(1) time as you sweep j forward from left to right?
3. Do one pass from left to right keeping two variables: the running minimum price seen so far and the best profit seen so far. On each day, either update the running minimum if today's price is cheaper, or check whether selling today against that running minimum improves the best profit.

## Follow-ups

- What if you are allowed to make as many buy-and-sell transactions as you want (holding at most one share at a time)? Sum every positive day-to-day increase: whenever prices[i] > prices[i - 1], add prices[i] - prices[i - 1] to total profit. Any multi-day upward move telescopes into the sum of its daily gains (e.g., buying at 1 and selling at 5 equals (3 - 1) + (5 - 3)), so this greedy single pass is optimal in O(n) time and O(1) space.
- Suppose prices arrive as an unbounded stream (you cannot store the array) and we want both the maximum profit so far and the (buyDay, sellDay) indices that produced it. How would you adapt your solution? The running-minimum algorithm already works in O(1) space over a stream: maintain a day counter, minPrice, and minDay. The key subtlety is keeping the candidate buy day (minDay) separate from the winning trade (bestBuyDay, bestSellDay)—update minDay whenever a new low arrives, and only copy (minDay, currentDay) into (bestBuyDay, bestSellDay) when price - minPrice strictly beats bestProfit. Otherwise a late low like 1 in [4, 9, 2, 6, 1, 5] would overwrite the winning buy day.

## Rubric

| Skill | Strong looks like |
|---|---|
| coding | Writes clean, idiomatic TypeScript matching the exact signature, uses descriptive names (minPrice, bestProfit), initializes safely from prices[0] (or Infinity) rather than 0, handles length < 2 cleanly, and avoids unnecessary arrays or off-by-one bugs. |
| communication | Restates the problem concisely, asks targeted clarifying questions before coding (such as single-day/empty input, duplicates, and zero prices), explains the loop invariant aloud before typing, and clearly contrasts the O(n²) baseline with the O(n) solution. |
| problem solving | Quickly identifies the O(n²) brute force and spots its wasted work (recomputing the minimum earlier price per sell day); arrives at the running-minimum invariant (or equivalent sliding window) without falling into the global-min-before-max trap demonstrated by [4, 9, 2, 6, 1, 5]. |
| verification | Traces the code step-by-step on a non-trivial case where the global minimum comes after the optimal sell ([4, 9, 2, 6, 1, 5]) plus edge cases (single day, strictly decreasing, flat duplicates, price of 0, profit on the last day), and accurately proves O(n) time and O(1) space. |

## Reference solution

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
