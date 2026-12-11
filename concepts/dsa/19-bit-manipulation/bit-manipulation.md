---
title: Bit manipulation
track: dsa
section: 19-bit-manipulation
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Bit manipulation

> **TL;DR:** An integer is stored as a row of bits, and the bitwise operators (`&`, `|`, `^`, `~`, `<<`, `>>`) work on every bit at once, in one step. Three facts solve most interview problems: `x ^ x = 0`, so XOR cancels pairs; `n & (n - 1)` removes the lowest 1 bit; and `(x >> i) & 1` reads bit `i`. Negative numbers are stored in two's complement, and the width matters: Python integers never overflow, so you mask with `0xFFFFFFFF` to act like 32 bits, while JavaScript and TypeScript run every bitwise operator on signed 32-bit integers and offer `>>>` for unsigned ones.

## Why it matters

Some problems shrink to a few operations once you look at the bits: finding the one value without a partner in O(1) extra space, counting 1 bits, adding two numbers without `+`, or keeping up to 32 or 64 yes/no flags in one integer. Real code uses the same moves for permission flags, hash tables whose size is a power of two, bitsets and network masks. The tell in the wording: "binary", "bits", "unsigned 32-bit", "without using + or −", "every value appears twice except one" together with "constant extra space", or a set of at most about 20 items where every subset has to be tried.

## How it works

### Binary: one bit per power of two

Bit `i` (counted from 0 on the right) is worth 2ⁱ. A number is the sum of the powers of two whose bits are 1: 13 is 8 + 4 + 1, so it is `1101`.

```python
print(bin(13), int("1101", 2), format(13, "08b"), (13).bit_length())
# 0b1101 13 00001101 4
```

```typescript
console.log((13).toString(2), parseInt("1101", 2), (13).toString(2).padStart(8, "0"), 32 - Math.clz32(13));
// 1101 13 00001101 4
```

`bit_length()` is the number of bits needed to write the number; `Math.clz32` counts the leading zeros of its 32-bit form, so `32 - Math.clz32(x)` is the same thing for values from 0 to 2³² − 1.

### The operators

Each operator works on the bits in the same position, column by column. With `a = 12` (`1100`) and `b = 10` (`1010`):

| Operator | Python and TypeScript | Each bit of the result is | `12` and `10` |
|---|---|---|---|
| AND | `a & b` | 1 only if both bits are 1 | `1000` = 8 |
| OR | `a \| b` | 1 if at least one bit is 1 | `1110` = 14 |
| XOR (exclusive or) | `a ^ b` | 1 if the two bits differ | `0110` = 6 |
| NOT | `~a` | the opposite bit: every bit flips | `~12` = −13 (see two's complement below) |
| Left shift | `a << k` | moved k places up, with 0s filled in on the right: times 2ᵏ | `12 << 2` = 48 |
| Right shift | `a >> k` | moved k places down, the lowest k bits dropped: divided by 2ᵏ, rounded down | `12 >> 2` = 3 |
| Unsigned right shift | `a >>> k`, TypeScript only | like `>>`, but 0s come in from the left, even for a negative number | `-1 >>> 28` = 15 |

### Masks: reading and changing one bit

A **mask** is a number with 1s only in the positions you want to act on. `1 << i` is the mask for bit `i` alone. With `x = 10` (`1010`):

| Task | Code | Result for x = 10 |
|---|---|---|
| Read bit i | `(x >> i) & 1` | i = 1: 1 |
| Set bit i to 1 | `x \| (1 << i)` | i = 0: `1011` = 11 |
| Clear bit i to 0 | `x & ~(1 << i)` | i = 3: `0010` = 2 |
| Flip bit i | `x ^ (1 << i)` | i = 2: `1110` = 14 |
| Is x odd? | `x & 1` | 0: even |
| Keep only the lowest k bits | `x & ((1 << k) - 1)` | k = 3: `010` = 2 |
| Keep only the lowest 1 bit | `x & -x` | `0010` = 2 |
| Remove the lowest 1 bit | `x & (x - 1)` | `1000` = 8 |
| Is x a power of two? | `x > 0 and x & (x - 1) == 0` (in TypeScript `x > 0 && (x & (x - 1)) === 0`) | False |

The last two rows are the ones to remember. Subtracting 1 turns the lowest 1 into a 0 and every 0 below it into a 1; nothing above it changes:

![n = 88 is 01011000, n − 1 = 87 is 01010111, and n & (n − 1) = 80 is 01010000: the lowest 1 and the zeros below it flip, and the AND removes exactly that bit](diagrams/drop-lowest-set-bit.drawio.svg)

The four bits on the right are the only ones that differ between `n` and `n − 1`, so the AND clears them all and leaves the higher bits as they were. A power of two has exactly one 1 bit, so removing it leaves 0.

### XOR: pairs cancel

XOR has three rules that make it useful:

- `x ^ 0 = x`: XOR with 0 changes nothing.
- `x ^ x = 0`: a value XORed with itself disappears.
- The order doesn't matter: `a ^ b ^ a` is `a ^ a ^ b`, which is `b`.

So when you XOR a whole list together, every value that appears twice cancels itself out, wherever the two copies are, and what is left is the XOR of the values that appear an odd number of times. With exactly one unpaired value, that value is the answer:

![The bits of 5, 3, 5, 6 and 3 in three columns: the columns hold 3, 3 and 2 ones, so the XOR of all five is 110, which is 6, the value without a partner](diagrams/xor-cancels-pairs.drawio.svg)

Look at one column at a time: XOR keeps a 1 only where the column has an odd number of 1s, and the pairs always add an even number.

```python
def lonely(nums: list[int]) -> int:
    x = 0
    for v in nums:
        x ^= v                   # pairs cancel, in any order
    return x

def missing(nums: list[int]) -> int:
    """nums holds n different values from 0..n; return the absent one."""
    x = len(nums)                # n has no index, so start with it
    for i, v in enumerate(nums):
        x ^= i ^ v               # each present value cancels against its own index
    return x

print(lonely([5, 3, 5, 6, 3]), missing([3, 0, 4, 1]))   # 6 2
```

```typescript
function lonely(nums: number[]): number {
  let x = 0;
  for (const v of nums) x ^= v;          // pairs cancel, in any order
  return x;
}

function missing(nums: number[]): number {
  let x = nums.length;                   // n has no index, so start with it
  nums.forEach((v, i) => { x ^= i ^ v; }); // each present value cancels against its own index
  return x;
}

console.log(lonely([5, 3, 5, 6, 3]), missing([3, 0, 4, 1])); // 6 2
```

For the missing value, put the indexes 0 to n and the values side by side: every value that is there meets its twin among the indexes, and only the absent one has no partner. The same answer comes from arithmetic, `n · (n + 1) / 2 − sum(nums)`; that is fine in Python and in TypeScript for these sizes, but in a language with fixed-width integers the sum can overflow, and XOR never does. A hash set also works, at the cost of O(n) extra space ([Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md)).

Two more uses: `a ^ b` has a 1 exactly where `a` and `b` differ, so counting its 1s gives the number of differing bits (the Hamming distance); and XOR with a mask flips the masked bits, so doing it twice gives back the original.

### Counting 1 bits

Three ways to count the 1 bits of a non-negative number:

1. **Check every bit:** add `x & 1`, then shift right, until `x` is 0. One turn per bit, up to 32.
2. **Remove the lowest 1 each turn:** `x &= x - 1` until `x` is 0, counting the turns. One turn per **1** bit, so a number with three 1s takes three turns.
3. **Built in:** Python's `bin(x).count("1")` works in every version; `x.bit_count()` does the same from Python 3.10. JavaScript has no built-in, so write the loop.

```python
def ones(x: int) -> int:
    count = 0
    while x:
        x &= x - 1               # remove the lowest 1 bit
        count += 1
    return count

print(ones(13), ones(2**32 - 1), bin(13).count("1"))   # 3 32 3
```

```typescript
function ones(x: number): number {
  let count = 0;
  while (x !== 0) {                      // not x > 0: values at or above 2³¹ turn negative after one &
    x &= x - 1;                          // remove the lowest 1 bit
    count++;
  }
  return count;
}

console.log(ones(13), ones(2 ** 32 - 1)); // 3 32
```

For every number from 0 to n at once, reuse earlier answers. `i >> 1` is `i` with its last bit dropped, so it is smaller and already counted; add back the bit that was dropped. This is a dynamic programming recurrence ([Dynamic programming basics](../14-1d-dynamic-programming/dynamic-programming-basics.md)), and it fills the list in O(n):

```python
def ones_up_to(n: int) -> list[int]:
    bits = [0] * (n + 1)
    for i in range(1, n + 1):
        bits[i] = bits[i >> 1] + (i & 1)     # i without its last bit, plus that bit
    return bits

print(ones_up_to(8))   # [0, 1, 1, 2, 1, 2, 2, 3, 1]
```

```typescript
function onesUpTo(n: number): number[] {
  const bits = new Array<number>(n + 1).fill(0);
  for (let i = 1; i <= n; i++) bits[i] = bits[i >> 1] + (i & 1); // i without its last bit, plus that bit
  return bits;
}

console.log(onesUpTo(8)); // [0, 1, 1, 2, 1, 2, 2, 3, 1]
```

`bits[i & (i - 1)] + 1` works too: `i` has one more 1 than `i` with its lowest 1 removed.

### Two's complement: how negative numbers are stored

A signed integer of w bits gives its top bit the weight −2^(w−1) instead of +2^(w−1); every other bit keeps its usual positive weight. This is **two's complement**, the format almost every machine uses. With 8 bits, to keep the rows short (32 bits work the same way):

| Bits | Value | Why |
|---|---|---|
| `0000 0101` | 5 | 4 + 1 |
| `0111 1111` | 127 | the largest: every bit but the top one |
| `1000 0000` | −128 | the smallest: only the top bit, worth −128 |
| `1111 1111` | −1 | −128 + 127 |
| `1111 1011` | −5 | −128 + 123 |

Three facts follow:

- **To negate, flip every bit and add 1:** `-x == ~x + 1`. So `~x` is `-x - 1`, which is why `~12` is −13 in both languages.
- **Adding needs no special case.** The same column-by-column addition gives the right answer for negative and positive numbers, as long as the carry out of the top bit is thrown away. That is why the add-with-XOR loop below works for negatives too.
- **The same bits can be read two ways.** In 32 bits, signed values run from −2³¹ = −2,147,483,648 to 2³¹ − 1 = 2,147,483,647; unsigned ones from 0 to 2³² − 1 = 4,294,967,295. A pattern with the top bit set is `u` read as unsigned and `u − 2³²` read as signed: all 32 ones are 4,294,967,295 or −1.

### 32 bits in Python and in TypeScript

The two languages fail in opposite ways, and most bit bugs in interviews come from here.

**Python integers have no width.** They grow as needed, and a negative number behaves as if it had infinitely many 1s on the left. So `-1 >> 1` is still −1, `~5` is −6 (not 4,294,967,290), and `bin(-5)` prints `'-0b101'`, a minus sign and not the stored bits. To work like a 32-bit machine:

- `x & 0xFFFFFFFF` keeps the low 32 bits and gives them as an unsigned number: `-5 & 0xFFFFFFFF` is 4,294,967,291, and `bin` of it shows 29 ones and `011`.
- Read a 32-bit pattern back as signed with `x - 2**32 if x >= 2**31 else x`.
- A left shift never loses bits (`1 << 40` is fine), so mask after shifting when the problem is about 32 bits.

**JavaScript and TypeScript numbers are 64-bit floats**, but every bitwise operator first turns its operands into a **signed 32-bit integer** (the ECMAScript step ToInt32: drop the fraction, keep the low 32 bits) and returns a signed 32-bit result. `>>>` uses an unsigned 32-bit integer instead (ToUint32) and returns an unsigned result.

| Expression | Result | What happened |
|---|---|---|
| `1 << 31` | −2147483648 | bit 31 is the sign bit |
| `4294967295 \| 0` | −1 | all 32 ones, read as signed |
| `3000000000 >> 1` | −647483648 | the value was read as negative before the shift |
| `3000000000 >>> 1` | 1500000000 | unsigned shift: correct |
| `-1 >>> 0` | 4294967295 | `>>> 0` reads the 32 bits as unsigned |
| `1 << 32` | 1 | the shift count is taken modulo 32, so this is `1 << 0` |
| `2 ** 32 \| 0` | 0 | only the low 32 bits are kept |

So in TypeScript, return `result >>> 0` when the answer is an unsigned 32-bit value, loop with `!== 0` instead of `> 0`, and use `>>>` to shift a value that may have bit 31 set. For more than 32 bits, use `BigInt` (`1n << 40n`), which has no width limit, like Python's integers.

### Adding without `+`

Adding two bits gives a sum bit and a carry bit: 1 + 1 is 0, carry 1. Across a whole number:

- `a ^ b` is the sum of every column **without** the carries.
- `(a & b) << 1` is the carries: a column carries when both bits are 1, and the carry belongs one column to the left.

The real sum is those two numbers added together, so repeat the same step on them until there are no carries left. Adding 7 and 5:

![Adding 7 (0111) and 5 (0101): round 1 gives 2 without carries and 10 as carries; round 2 gives 8 and 4; round 3 gives 12 and no carries, so the answer is 12](diagrams/add-with-xor-and-carry.drawio.svg)

Each round the XOR row becomes the new `a` and the carry row the new `b`, and the carries move left until they run out.

```python
MASK = 0xFFFFFFFF                    # 32 ones

def add(a: int, b: int) -> int:
    a, b = a & MASK, b & MASK        # work on 32-bit patterns
    while b:
        a, b = (a ^ b) & MASK, ((a & b) << 1) & MASK
    return a - 2**32 if a >= 2**31 else a   # read the pattern back as signed

print(add(7, 5), add(-9, 4), add(-6, -10))   # 12 -5 -16
```

```typescript
function add(a: number, b: number): number {
  while (b !== 0) {
    const carry = (a & b) << 1;      // already 32-bit: the carry out of bit 31 is dropped
    a = a ^ b;
    b = carry;
  }
  return a;
}

console.log(add(7, 5), add(-9, 4), add(-6, -10)); // 12 -5 -16
```

The loop runs at most 32 rounds for 32-bit numbers. In Python the masks are what makes it stop: without them, adding a negative number sends a carry left through the endless 1s forever. TypeScript needs no mask, because each operator already cuts to 32 bits. Subtraction needs no new loop: `a - b` is `add(a, add(~b, 1))`, since `~b + 1` is `-b`.

### Reversing bits, and reversing digits with a 32-bit limit

To reverse the 32 bits of a number, take its lowest bit, push it onto the result from the right, and shift the number down, 32 times:

```python
def reverse32(n: int) -> int:
    r = 0
    for _ in range(32):
        r = (r << 1) | (n & 1)       # make room on the right, then add n's lowest bit
        n >>= 1
    return r

print(reverse32(1), reverse32(6))    # 2147483648 1610612736
```

```typescript
function reverse32(n: number): number {
  let r = 0;
  for (let i = 0; i < 32; i++) {
    r = (r << 1) | (n & 1);          // make room on the right, then add n's lowest bit
    n >>>= 1;                        // unsigned: n may have bit 31 set
  }
  return r >>> 0;                    // r << 1 can set the sign bit; read it as unsigned
}

console.log(reverse32(1), reverse32(6)); // 2147483648 1610612736
```

The loop must run all 32 times even when `n` becomes 0 early: the zeros at the top of `n` become zeros at the bottom of the result. When the function is called many times, reverse each byte with a 256-entry table and put the four bytes in reverse order, or swap halves, then quarters, and so on with masks such as `0x55555555`.

Reversing the **decimal digits** of a 32-bit integer is not a bit trick, but it tests the same limit: the result must stay between −2³¹ and 2³¹ − 1, and on a machine with only 32-bit integers you have to notice an overflow **before** it happens. Build the result one digit at a time, and before `r * 10 + d` check that `r` is not already past 214,748,364 (2³¹ − 1 without its last digit), or equal to it with a last digit over 7 (over 8 for a negative result, since the limit there is 2³¹). Get the digits from the absolute value: Python's `%` on a negative number gives a positive remainder (`-123 % 10` is 7), and TypeScript's keeps the sign (`-123 % 10` is −3) but needs `Math.trunc` for the division.

### What it costs

Let w be the width of the integers (32 or 64) and k the number of 1 bits.

| Task | Time |
|---|---|
| One bitwise operator on a fixed-width integer | O(1) |
| Count 1s by checking every bit | O(w), which counts as O(1) for fixed w |
| Count 1s with `x & (x - 1)` | O(k) |
| Count 1s for every number from 0 to n | O(n) with the recurrence, O(n log n) number by number |
| Single value or missing value with XOR | O(n) time, O(1) extra space |
| Add with XOR and carry | O(w) rounds |
| Every subset of n items as a bitmask | O(2ⁿ · n) |

Python's integers of any size are slower than fixed ones: an operation on a number of b bits costs about O(b / 30), which matters only for very large bitsets.

## In practice

**Subsets as bitmasks.** With n items, each integer from 0 to 2ⁿ − 1 is one subset: bit `i` says whether item `i` is in it. A plain loop lists every subset, with no recursion, which works well for n up to about 20 ([Subsets, combinations and permutations](../11-backtracking/subsets-combinations-and-permutations.md) builds the same lists by backtracking).

```python
items = ["a", "b", "c"]
for mask in range(1 << len(items)):
    print(format(mask, "03b"), [items[i] for i in range(len(items)) if (mask >> i) & 1])
# 000 []   001 ['a']   010 ['b']   011 ['a', 'b']   ...   111 ['a', 'b', 'c']
```

```typescript
const items = ["a", "b", "c"];
for (let mask = 0; mask < 1 << items.length; mask++) {
  console.log(mask.toString(2).padStart(3, "0"), items.filter((_, i) => ((mask >> i) & 1) === 1));
}
// 000 []   001 ["a"]   010 ["b"]   011 ["a", "b"]   ...   111 ["a", "b", "c"]
```

The same mask can be the state of a DP over subsets, such as "the cheapest way to visit this set of cities", for small n.

Other places the same moves show up:

- **Flags in one integer.** Unix file permissions are bits: mode `0o754` is `111 101 100`, read-write-execute for the owner, read-execute for the group, read for others, and `mode & 0o100` checks whether the owner may execute. Feature flags and option sets in many APIs use the same idea: OR flags together to combine them, AND with a flag to test it.
- **Table sizes that are powers of two.** When a hash table has 2ᵏ slots, `hash & (size - 1)` gives the same slot as `hash % size`, without a division; CPython's `dict` keeps its table size a power of two for this reason ([Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md)).
- **Bitsets.** One integer, or an array of them, as an array of booleans: Python's big integers and JavaScript's `BigInt` can hold thousands of flags, and one shift updates all of them at once, as in the subset-sum trick in [1-D dynamic programming patterns](../14-1d-dynamic-programming/1-d-dynamic-programming-patterns.md). Bloom filters, which answer "maybe seen" or "definitely not seen", are bit arrays too ([Web crawler](../../system-design/03-case-studies/web-crawler.md)).
- **Network masks.** An IPv4 address is a 32-bit number, and a network such as `192.168.1.0/24` is its first 24 bits: an address belongs to it when `address & mask == network`, with `mask` being 24 ones followed by 8 zeros.

## Pitfalls

- **Operator precedence.** In TypeScript, `===` binds tighter than `&`, so `x & 1 === 0` means `x & (1 === 0)`, which is always 0. Python puts `&` above `==`, so the same line happens to work there. In both languages `+` and `-` bind tighter than `<<` and `&`: `1 << i + 1` is `1 << (i + 1)`, and `x & x - 1` is `x & (x - 1)`. Put parentheses around every bitwise expression, and you never have to remember the table.
- **Shifting a negative number in Python.** `x >> 1` rounds down, so a negative `x` never reaches 0: `-1 >> 1` is −1, and `while x: x >>= 1` loops forever. Mask with `0xFFFFFFFF` first when the problem means 32 bits.
- **Reading Python's `~` and `bin` as 32-bit.** `~5` is −6, and `bin(-5)` is `'-0b101'`. To flip only the low 32 bits, use `x ^ 0xFFFFFFFF`; to see the stored bits, use `bin(x & 0xFFFFFFFF)`.
- **Large values turning negative in TypeScript.** Any value of 2³¹ or more becomes negative after one bitwise operator. Loop with `!== 0`, shift with `>>>`, and return `>>> 0` when the answer is unsigned. Don't use `>> 1` or `| 0` to halve or round a number that can exceed 2³¹ ([Binary search](../06-binary-search/binary-search.md) shows this bug in a midpoint).
- **Shift counts of 32 or more in TypeScript.** `1 << 32` is 1 and `x >> 32` is `x`, because only the low 5 bits of the count are used. Shifting a 32-bit value all the way out needs `BigInt` or a special case.
- **Stopping a bit loop too early.** Reversing bits must run all 32 rounds. Stopping when the number becomes 0 leaves the result too small: the remaining rounds were the ones that shift the collected bits up to the top.

## Self-check

1. What is `40 & 39`, and what does the answer say about 40's bits?
2. Why does XOR of `[2, 9, 2, 4, 9]` give 4? Would XOR still find the lonely value if every other value appeared three times?
3. In Python, what is `-8 >> 1`, and why does `while n: n >>= 1` never end for `n = -8`?
4. In TypeScript, is `(1 << 31) > 0`? What does `(1 << 31) >>> 0` give?
5. Add 6 and 3 with XOR and carry. How many rounds does it take, and what are `a` and `b` after each one?
6. Why does the power-of-two check need `x > 0` in front of `x & (x - 1) == 0`?

<details>
<summary>Answers</summary>

1. 32. 40 is `101000`, and 39 is `100111`: subtracting 1 flipped the lowest 1 and the zeros below it, so the AND keeps `100000`. 40 has two 1 bits, so one is left.
2. The two 2s and the two 9s cancel (`x ^ x = 0`, in any order), leaving `0 ^ 4 = 4`. With triples, no: three copies XOR to the value itself, not to 0. That variant counts the 1s in each bit column and keeps the columns whose count isn't a multiple of 3.
3. −4: `>>` rounds down, like `// 2`. Shifting again gives −2, then −1, and `-1 >> 1` is −1 again, so `n` never becomes 0. Mask with `0xFFFFFFFF` first if the problem means 32 bits.
4. No: `1 << 31` is −2147483648, because bit 31 is the sign bit of a signed 32-bit result. `>>> 0` reads the same 32 bits as unsigned: 2147483648.
5. Three rounds. 6 is `0110` and 3 is `0011`. Round 1: `a ^ b` = `0101` (5), carries `(0010) << 1` = `0100` (4). Round 2: `0101 ^ 0100` = `0001` (1), carries `(0100) << 1` = `1000` (8). Round 3: `0001 ^ 1000` = `1001` (9), carries 0. The answer is 9.
6. Because `0 & -1` is 0, so without it 0 would pass as a power of two. It also keeps out −2³¹: in 32 bits it is a single 1 bit (the sign bit), so in TypeScript it would pass the AND test.

</details>

## Related

- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): why a loop over 32 bits counts as O(1), and extra space versus input.
- [Python and TypeScript for coding interviews](../01-foundations/python-and-typescript-for-coding-interviews.md): the rest of each language's interview toolkit, beyond how its integers behave.
- [Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md): the O(n)-space way to find a lonely or missing value, and table sizes that are powers of two.
- [Binary search](../06-binary-search/binary-search.md): the midpoint written with `>> 1`, and why it breaks above 2³¹ in JavaScript.
- [Subsets, combinations and permutations](../11-backtracking/subsets-combinations-and-permutations.md): listing subsets by backtracking, where a bitmask lists them with one loop.
- [Dynamic programming basics](../14-1d-dynamic-programming/dynamic-programming-basics.md): the recurrence that counts the bits of every number from 0 to n.
- [1-D dynamic programming patterns](../14-1d-dynamic-programming/1-d-dynamic-programming-patterns.md): a big integer used as a bitset for subset sums.
- [Web crawler](../../system-design/03-case-studies/web-crawler.md): a Bloom filter, an array of bits, as the "URL seen?" check at scale.
- [Math for coding interviews](../18-math-and-geometry/math-for-coding-interviews.md): digit-by-digit arithmetic and overflow checks, as in Reverse Integer.

## References

- [Bitwise operations on integer types (Python docs)](https://docs.python.org/3/library/stdtypes.html#bitwise-operations-on-integer-types): the operators, and how negative numbers act as if they had infinitely many sign bits.
- [int.bit_count (Python docs)](https://docs.python.org/3/library/stdtypes.html#int.bit_count): the built-in count of 1 bits, from Python 3.10; `int.bit_length` is next to it.
- [Operator precedence (Python reference)](https://docs.python.org/3/reference/expressions.html#operator-precedence): where `&`, `^`, `|` and the shifts sit relative to comparisons and arithmetic.
- [Unsigned right shift (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Unsigned_right_shift): `>>>`, and `x >>> 0` to read a value as unsigned.
- [Left shift (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Left_shift): the conversion to 32 bits and the shift count taken modulo 32.
- [Bitwise XOR (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Bitwise_XOR): XOR on 32-bit integers and on BigInts.
- [Bitwise NOT (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Bitwise_NOT): why `~x` is `-x - 1`.
- [Operator precedence (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Operator_precedence): why `x & 1 === 0` doesn't mean what it looks like.
- [Math.clz32 (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/clz32): leading zeros of a 32-bit value.
- [BigInt (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/BigInt): integers of any size, for more than 32 bits.
- [ToInt32 (ECMAScript specification)](https://tc39.es/ecma262/multipage/abstract-operations.html#sec-toint32): the exact rule that turns a number into a signed 32-bit integer before a bitwise operator; [ToUint32](https://tc39.es/ecma262/multipage/abstract-operations.html#sec-touint32) is the unsigned version.
- [Bit Twiddling Hacks (Sean Eron Anderson, Stanford)](https://graphics.stanford.edu/~seander/bithacks.html): a catalogue of bit tricks, including [counting bits by clearing the lowest one](https://graphics.stanford.edu/~seander/bithacks.html#CountBitsSetKernighan), [the power-of-two test](https://graphics.stanford.edu/~seander/bithacks.html#DetermineIfPowerOf2) and [reversing bits](https://graphics.stanford.edu/~seander/bithacks.html#BitReverseObvious).
- [NeetCode roadmap](https://neetcode.io/roadmap): the topic order and the problems for this topic.
