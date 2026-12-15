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
