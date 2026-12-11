---
title: Math for coding interviews
track: dsa
section: 18-math-and-geometry
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Math for coding interviews

> **TL;DR:** A few small tools cover most math questions. **Digits:** `n % 10` is the last digit and `n // 10` drops it. **Carries:** add or multiply numbers stored as digits from the right, writing `total % 10` and carrying `total // 10`; in **long multiplication**, digit `i` of one number times digit `j` of the other lands in position `i + j + 1` of a result with room for `m + n` digits. **Fast exponentiation:** `xⁿ` is `(x^(n/2))²`, times one more `x` when `n` is odd, so it takes O(log n) multiplications instead of n. **Cycle detection:** applying the same function over and over to a value either reaches a fixed point or falls into a loop; a set of seen values, or Floyd's slow and fast pointers in O(1) space, tells which. Then know your numbers: Python's integers never overflow, a TypeScript `number` is exact only up to 2⁵³ − 1, and `%` treats negatives differently in the two languages.

## Why it matters

These problems look like arithmetic, so they seem easy, and then fail on the edges: the carry that runs off the front, the exponent of −2³¹, the product with 400 digits, the number that loops forever. Each tool below is a few lines long. What the interviewer checks is whether you know why it works and where it breaks: the cost (O(log n) for powers), the size of the result (m + n digits for a product), and the limits of the number types in your language.

## How it works

### Digits: `% 10` and `// 10`

In base 10, `n % 10` is the last digit of a non-negative `n`, and `n // 10` is `n` without it. Repeat until `n` is 0 to visit every digit from the right:

| n | n % 10 | n // 10 |
|---|---|---|
| 472 | 2 | 47 |
| 47 | 7 | 4 |
| 4 | 4 | 0 |

The other way round, `value = value * 10 + d` appends digit `d`. A number `n ≥ 1` has `⌊log₁₀ n⌋ + 1` digits, so a digit loop is O(log n), about 10 steps for any 32-bit number. Digits stored as characters convert with `int(ch)` in Python and `ch.charCodeAt(0) - 48` in TypeScript (48 is the code of `"0"`).

### Adding with a carry

Numbers too long for a built-in type, or given as strings or lists of digits, are added the way you learned at school: from the rightmost digit, add the two digits and the carry, write `total % 10`, carry `total // 10` to the next position. A carry left over at the end becomes a new first digit.

```
    carry:  1 1
            9 5 8
          +   6 7
          -------
          1 0 2 5
```

`8 + 7 = 15`: write 5, carry 1. `5 + 6 + 1 = 12`: write 2, carry 1. `9 + 1 = 10`: write 0, carry 1. The final carry makes a fourth digit. Adding two numbers gives at most one more digit than the longer one.

Adding 1 is the special case: a 9 turns into 0 and passes the carry on, anything else goes up by one and the work stops. Only a number made entirely of 9s gets longer.

### Long multiplication

Number the digits of `a` (length `m`) and `b` (length `n`) from the left, starting at 0. In the school method, digit `a[i]` times digit `b[j]` belongs to the place value of `10^((m − 1 − i) + (n − 1 − j))`. In a result array of `m + n` digits, also counted from the left, that place is index **`i + j + 1`**, and its carry goes to index **`i + j`**. The product of an m-digit and an n-digit number has at most `m + n` digits (99 × 99 = 9801), so the array is always big enough; strip leading zeros at the end, keeping one if the product is 0.

For `23 × 45`, with `out` of length 4:

| a[i] | b[j] | product | adds to index i + j + 1 |
|---|---|---|---|
| 3 (i = 1) | 5 (j = 1) | 15 | 3 |
| 3 (i = 1) | 4 (j = 0) | 12 | 2 |
| 2 (i = 0) | 5 (j = 1) | 10 | 2 |
| 2 (i = 0) | 4 (j = 0) | 8 | 1 |

Settling the carries from the right gives `[1, 0, 3, 5]`: 23 × 45 = 1035. It costs O(m · n) time and O(m + n) space.

### Fast exponentiation

Computing `xⁿ` by multiplying `n` times is O(n), far too slow for n near 2³¹. Instead, halve the exponent:

- `xⁿ = (x^(n/2))²` when `n` is even;
- `xⁿ = x · (x^((n−1)/2))²` when `n` is odd;
- `x⁰ = 1`.

Each step halves `n`, so it takes O(log n) multiplications: about 31 squarings for any 32-bit exponent. The loop version reads the exponent's bits from the right. It keeps squaring the base (x, x², x⁴, x⁸, …) and multiplies into the result the powers whose bit is 1:

![Computing 3 to the power 13: the base is squared three times to get 3, 9, 81 and 6561; 13 is 1101 in binary, so the powers for bits 0, 2 and 3 are multiplied together to give 3 · 81 · 6561 = 1,594,323](diagrams/fast-power-by-squaring.drawio.svg)

13 = 8 + 4 + 1, so 3¹³ = 3⁸ · 3⁴ · 3¹: three squarings and three multiplications instead of twelve multiplications.

Two details:

- **A negative exponent** means one over the positive power: `x⁻ⁿ = (1/x)ⁿ`. Turn it around once, before the loop.
- **Modular powers** (`bᵉ mod m`, common when the answer "may be large") use the same loop and take `% m` after every multiplication, so the numbers never grow past m². Python has it built in as `pow(b, e, m)`.

### Cycle detection on a sequence

Some problems repeat a rule on a number: replace it with the sum of the squares of its digits, again and again. The question is whether it reaches a target such as 1, or never does. Two facts settle it:

1. **The values stay small.** A number with `d` digits has a digit-square sum of at most `81 · d`. For any number of 4 or more digits that is smaller than the number, and every 3-digit number maps to at most 3 × 81 = 243. So within a few steps, every value is at most 243.
2. **A rule on a finite set of values must repeat.** Once a value comes back, everything after it repeats too. Either the walk reaches 1 (which maps to itself) or it goes round a loop that never contains 1.

![Two walks under "sum of the squares of the digits": 3 goes 9, 81, 65, 61 and enters an eight-number loop at 37 (37, 58, 89, 145, 42, 20, 4, 16) that never reaches 1; 28 goes 68, 100 and then 1, which stays at 1](diagrams/happy-number-cycle.drawio.svg)

The shape from 3 is a tail leading into a loop, like the Greek letter ρ; from 28 the walk ends at 1, a loop of length one.

To detect the loop, either keep a **set of the values seen** and stop at the first repeat (O(number of steps) space), or use **Floyd's tortoise and hare**: a slow value that takes one step at a time and a fast one that takes two. If there is a loop, fast catches up with slow inside it; if the walk reaches 1, fast gets there first. It needs O(1) space and is the same algorithm as finding a cycle in a linked list ([Fast and slow pointers](../07-linked-list/fast-and-slow-pointers.md)), with "next node" replaced by "apply the rule".

### Points on a grid

Geometry questions in interviews mostly use integer points and shapes with sides parallel to the axes. The key observation for squares: an **axis-parallel square is fixed by one diagonal**. Given a corner `(x, y)` and a point `(px, py)` with `|px − x| = |py − y| ≠ 0`, the other two corners must be `(x, py)` and `(px, y)`.

So to count squares with a given corner, store every point in a **hash map from point to count**, try each stored point as the opposite corner, and multiply the counts of the two remaining corners (duplicates multiply the number of ways). For corner `(5, 3)` and stored points `(5, 6)`, `(8, 6)` and `(8, 3)`: `(8, 6)` is a diagonal of side 3, and both `(5, 6)` and `(8, 3)` are stored, so that's one square.

The key for a point differs by language. A Python tuple `(x, y)` works as a dict key. In TypeScript, two arrays `[x, y]` are never equal as `Map` keys (they compare by reference), so use a string `` `${x},${y}` `` or a single number such as `x * 1001 + y` when coordinates are at most 1000.

### Numbers in Python and TypeScript

| | Python | TypeScript |
|---|---|---|
| Integer size | unlimited: `2 ** 100` is exact | `number` is a 64-bit float, exact only up to 2⁵³ − 1 = 9,007,199,254,740,991; `bigint` (`123n`) is unlimited |
| Integer division | `a // b` rounds down | `Math.floor(a / b)` rounds down, `Math.trunc(a / b)` towards zero |
| `%` with a negative | takes the sign of the divisor: `-7 % 3 == 2` | takes the sign of the dividend: `-7 % 3 === -1` |
| Bit operations | on unlimited integers | convert to 32-bit integers first: `2 ** 31 >> 1` is `-1073741824` |
| Power | `x ** n`, `pow(b, e, m)` | `x ** n`, `Math.pow` |
| Comparing floats | `math.isclose(a, b)` | `Math.abs(a - b) < 1e-9` |

### Other facts worth knowing

| Fact | Use |
|---|---|
| `gcd(a, b) = gcd(b, a % b)`, `gcd(a, 0) = a` (Euclid) | Simplifying fractions, `lcm(a, b) = a / gcd(a, b) · b`; `math.gcd` in Python |
| `1 + 2 + … + n = n(n + 1) / 2` | Finding a missing number, counting pairs (`n(n − 1) / 2`) |
| `n` is prime if no `d` with `2 ≤ d ≤ √n` divides it | Trial division in O(√n) |
| `(a + b) % m = ((a % m) + (b % m)) % m`, same for `·` | Keeping large counts small "modulo 10⁹ + 7" |

## In practice

**Adding two numbers stored as digit strings.** The carry loop, from the right, for strings of any length.

```python
def add_digit_strings(a: str, b: str) -> str:
    i, j, carry = len(a) - 1, len(b) - 1, 0
    out = []
    while i >= 0 or j >= 0 or carry:
        total = carry
        if i >= 0:
            total += int(a[i]); i -= 1
        if j >= 0:
            total += int(b[j]); j -= 1
        out.append(str(total % 10))       # write the last digit
        carry = total // 10               # carry the rest
    return "".join(reversed(out))

print(add_digit_strings("958", "67"))     # 1025
print(add_digit_strings("9" * 20, "1"))   # 100000000000000000000
```

```typescript
function addDigitStrings(a: string, b: string): string {
  let i = a.length - 1, j = b.length - 1, carry = 0;
  const out: number[] = [];
  while (i >= 0 || j >= 0 || carry > 0) {
    let total = carry;
    if (i >= 0) total += a.charCodeAt(i--) - 48;
    if (j >= 0) total += b.charCodeAt(j--) - 48;
    out.push(total % 10);                 // write the last digit
    carry = Math.floor(total / 10);       // carry the rest
  }
  return out.reverse().join("");
}

console.log(addDigitStrings("958", "67"));          // 1025
console.log(addDigitStrings("9".repeat(20), "1"));  // 100000000000000000000
```

The loop runs while either number has digits **or** a carry is left, so the final carry needs no special case.

**Long multiplication on digit lists.** Digits most significant first, as in the table above.

```python
def multiply_digits(a: list[int], b: list[int]) -> list[int]:
    m, n = len(a), len(b)
    out = [0] * (m + n)                   # the product has at most m + n digits
    for i in range(m - 1, -1, -1):
        for j in range(n - 1, -1, -1):
            total = a[i] * b[j] + out[i + j + 1]
            out[i + j + 1] = total % 10
            out[i + j] += total // 10     # settled when its own turn comes
    k = 0
    while k < len(out) - 1 and out[k] == 0:
        k += 1                            # strip leading zeros, keep one for 0
    return out[k:]

print(multiply_digits([2, 3], [4, 5]))    # [1, 0, 3, 5]
print(multiply_digits([9, 9], [0]))       # [0]
```

```typescript
function multiplyDigits(a: number[], b: number[]): number[] {
  const m = a.length, n = b.length;
  const out = new Array<number>(m + n).fill(0);  // the product has at most m + n digits
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      const total = a[i] * b[j] + out[i + j + 1];
      out[i + j + 1] = total % 10;
      out[i + j] += Math.floor(total / 10);      // settled when its own turn comes
    }
  }
  let k = 0;
  while (k < out.length - 1 && out[k] === 0) k++; // strip leading zeros, keep one for 0
  return out.slice(k);
}

console.log(multiplyDigits([2, 3], [4, 5])); // [ 1, 0, 3, 5 ]
console.log(multiplyDigits([9, 9], [0]));    // [ 0 ]
```

`out[i + j]` can briefly hold more than 9, but it is position `i + j + 1` for a later pair (or the first digit), and that later step folds it into a single digit.

**Modular power by squaring.** The loop from the diagram, with `% m` after each multiplication. In TypeScript the product of two numbers below 10⁹ + 7 is about 10¹⁸, past 2⁵³, so it uses `bigint`.

```python
def mod_pow(base: int, exp: int, m: int) -> int:
    result = 1
    base %= m
    while exp > 0:
        if exp % 2 == 1:                  # this bit of exp is 1: multiply this power in
            result = result * base % m
        base = base * base % m            # x, x², x⁴, x⁸, …
        exp //= 2
    return result

MOD = 10**9 + 7
print(mod_pow(3, 13, MOD))                # 1594323
print(mod_pow(2, 10**18, MOD) == pow(2, 10**18, MOD))   # True
```

```typescript
function modPow(base: bigint, exp: bigint, m: bigint): bigint {
  let result = 1n;
  base %= m;
  while (exp > 0n) {
    if (exp % 2n === 1n) result = (result * base) % m;  // this bit is 1: multiply it in
    base = (base * base) % m;                           // x, x², x⁴, x⁸, …
    exp /= 2n;                                          // bigint division truncates
  }
  return result;
}

const MOD = 1_000_000_007n;
console.log(modPow(3n, 13n, MOD));            // 1594323n
console.log(modPow(2n, 10n ** 18n, MOD));     // 719476260n
```

For a plain floating-point power with a negative exponent, start with `if n < 0: x, n = 1 / x, -n` and keep the same loop without `% m`. In TypeScript, halve with `Math.floor(n / 2)`, not `n >> 1`: the shift turns 2³¹ into a negative 32-bit number.

**Floyd's cycle finding on a sequence.** It works for any rule `f` on a finite set of values. Phase 1 finds a meeting point inside the loop; phase 2 finds where the tail joins the loop and how long the loop is.

```python
from typing import Callable

def find_cycle(f: Callable[[int], int], x0: int) -> tuple[int, int]:
    """Returns (tail length, loop length) of the walk x0, f(x0), f(f(x0)), …"""
    slow, fast = f(x0), f(f(x0))
    while slow != fast:                   # phase 1: fast gains one step per round
        slow, fast = f(slow), f(f(fast))
    tail, slow = 0, x0
    while slow != fast:                   # phase 2: both one step; they meet at the loop's start
        slow, fast = f(slow), f(fast)
        tail += 1
    length, fast = 1, f(slow)
    while fast != slow:                   # walk round the loop once to measure it
        fast = f(fast)
        length += 1
    return tail, length

def digit_squares(n: int) -> int:
    total = 0
    while n > 0:
        n, d = divmod(n, 10)
        total += d * d
    return total

print(find_cycle(digit_squares, 3))       # (5, 8): 3 9 81 65 61, then a loop of 8 from 37
print(find_cycle(digit_squares, 28))      # (3, 1): 28 68 100, then 1 forever
```

```typescript
function findCycle(f: (x: number) => number, x0: number): [number, number] {
  let slow = f(x0), fast = f(f(x0));
  while (slow !== fast) { slow = f(slow); fast = f(f(fast)); }   // phase 1
  let tail = 0;
  slow = x0;
  while (slow !== fast) { slow = f(slow); fast = f(fast); tail++; } // phase 2
  let length = 1;
  for (fast = f(slow); fast !== slow; fast = f(fast)) length++;    // measure the loop
  return [tail, length];
}

const digitSquares = (n: number): number => {
  let total = 0;
  for (; n > 0; n = Math.floor(n / 10)) total += (n % 10) ** 2;
  return total;
};

console.log(findCycle(digitSquares, 3));  // [ 5, 8 ]
console.log(findCycle(digitSquares, 28)); // [ 3, 1 ]
```

A walk that ends at 1 is a loop of length 1 that starts at 1, so "does it reach 1?" is the same as "is the loop's value 1?", and only phase 1 is needed for that: check whether the meeting value is 1.

### Which problems use it

| Problem | Tool |
|---|---|
| Plus One | A carry from the right that stops at the first digit below 9 |
| Multiply Strings | Long multiplication into `m + n` slots |
| Pow(x, n) | Fast exponentiation, with a negative exponent turned around first |
| Happy Number | Cycle detection on the digit-square sequence |
| Detect Squares | A hash map of point counts and the diagonal of each square |

## Pitfalls

- **Turning digits into a `number` in TypeScript.** `Number("9007199254740993")` is `9007199254740992`: past 2⁵³ − 1 a `number` can't hold every integer, so `+ 1` or `*` on a long digit string gives wrong digits without any error. Work digit by digit, or use `BigInt`. Python's integers grow as needed, which hides the problem until you write the same code in another language.
- **`%` on negatives.** Python's `-7 % 3` is `2`; TypeScript's is `-1`. For a remainder in `0 … m − 1` in TypeScript, write `((a % m) + m) % m`. Integer division differs the same way: Python's `-7 // 2` is `-4`, and `Math.trunc(-7 / 2)` is `-3`.
- **Halving with a shift in TypeScript.** `n >> 1` and `n & 1` convert `n` to a 32-bit signed integer, so they break for `n ≥ 2³¹`, which is exactly what `-n` gives for `n = −2³¹`. Use `Math.floor(n / 2)` and `n % 2`. (In languages with 32-bit `int`, `-n` itself overflows there; store it in a 64-bit variable.)
- **Comparing floats with `==`.** `0.1 + 0.2 == 0.3` is false in both languages, because neither 0.1 nor 0.2 is exact in binary. Compare with a tolerance (`math.isclose`, or `Math.abs(a - b) < 1e-9`) or keep the arithmetic in integers.
- **Modular products past 2⁵³.** In TypeScript, `a * b % m` with `a, b` near 10⁹ multiplies to about 10¹⁸ before the `%`, which is already rounded. Use `bigint` for the product.
- **Forgetting the zero case.** A product with a factor of 0 must be `"0"`, not a string of zeros, and stripping leading zeros must keep one digit.

## Self-check

1. How many digits can the product of a 7-digit and a 5-digit number have? Where does the product of `a[2]` and `b[4]` go in the result array?
2. How many multiplications does fast exponentiation need for `x^1000`, roughly, and why?
3. Why must the digit-square sequence of any starting number end in a loop, even if it is never 1?
4. In TypeScript, what is `-13 % 5`, and how do you get the remainder in the range 0 to 4?
5. Why can't a TypeScript solution for Plus One just do `Number(digits.join("")) + 1`?
6. Points `(2, 2)`, `(2, 7)` and `(7, 2)` are each stored twice. How many squares does a query at `(7, 7)` count?

<details>
<summary>Answers</summary>

1. At most 7 + 5 = 12 digits (it may be 11). `a[2] · b[4]` adds to index 2 + 4 + 1 = 7, and its carry to index 6.
2. About 16, against 999 the slow way. 1000 has 10 bits (1111101000), so the loop squares the base 9 or 10 times and multiplies one power in for each of the six 1 bits: O(log n).
3. Every value of 4 or more digits maps to a smaller one, and every value up to 999 maps to at most 243, so the walk is soon trapped in the numbers 1 to 243. A rule on a finite set must repeat a value, and from the first repeat on, the walk goes round the same loop forever. Reaching 1 is a loop of length one.
4. `-3`, because JavaScript's `%` keeps the sign of the dividend. `((-13 % 5) + 5) % 5` gives `2`.
5. The list can have up to 100 digits, and a `number` is exact only up to 2⁵³ − 1 (16 digits). The conversion rounds silently, so the digits that come back are wrong. Add the carry digit by digit instead.
6. The diagonal is `(2, 2)`, at distance 5 in both directions. The other two corners are `(2, 7)` and `(7, 2)`. Each of the three is stored twice, so there are 2 · 2 · 2 = 8 ways.

</details>

## Related

- [Matrix techniques](matrix-techniques.md): the other half of this topic: rotating, spiral walks and in-place markers.
- [Fast and slow pointers](../07-linked-list/fast-and-slow-pointers.md): Floyd's algorithm on linked lists, and the proof of where the two pointers meet.
- [Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md): the set of seen values for cycle detection, and the map of point counts.
- [Linked lists](../07-linked-list/linked-lists.md): adding two numbers stored as lists of digits is the same carry loop.
- [Recursion and the call stack](../01-foundations/recursion-and-the-call-stack.md): fast exponentiation is a natural recursion that halves its input, so its depth is only O(log n).
- [Python and TypeScript for coding interviews](../01-foundations/python-and-typescript-for-coding-interviews.md): integer division, `%`, and the safe-integer limit side by side.
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): why halving gives O(log n) and why a number has O(log n) digits.
- [Bit manipulation](../19-bit-manipulation/bit-manipulation.md): reading the exponent's bits in fast exponentiation, and the 32-bit limits of shifts in TypeScript.

## References

- [Numeric types (Python docs)](https://docs.python.org/3/library/stdtypes.html#numeric-types-int-float-complex): integers have unlimited precision; `//` rounds down and `%` follows it.
- [Binary arithmetic operations (Python reference)](https://docs.python.org/3/reference/expressions.html#binary-arithmetic-operations): the result of `%` has the same sign as its second operand.
- [pow (Python docs)](https://docs.python.org/3/library/functions.html#pow): the three-argument form computes a modular power efficiently.
- [Floating-point arithmetic: issues and limitations (Python tutorial)](https://docs.python.org/3/tutorial/floatingpoint.html): why `0.1 + 0.1 + 0.1` isn't `0.3`, and how to compare floats.
- [math.isclose (Python docs)](https://docs.python.org/3/library/math.html#math.isclose): comparing floats with a relative and an absolute tolerance.
- [Number.MAX_SAFE_INTEGER (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER): the largest integer a `number` holds exactly, 2⁵³ − 1.
- [BigInt (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/BigInt): integers of any size in JavaScript and TypeScript, and how their division truncates.
- [Remainder (%) (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Remainder): `%` takes the sign of the dividend, and how to get a non-negative modulo.
- [Number.EPSILON (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/EPSILON): float precision and testing equality with a tolerance.
- [Right shift (>>) (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Right_shift): shifts convert their operand to a 32-bit integer.
- [CPSC 467 Lecture Notes 9 (Yale, M. J. Fischer)](https://zoo.cs.yale.edu/classes/cs467/2008f/attach/ln09.html): section "Exponentiation: speeding up the computation", modular powers by repeated squaring.
- [Cycle-Finding (VisuAlgo, NUS)](https://visualgo.net/en/cyclefinding): Floyd's tortoise and hare on a function iterated from a start value, finding the tail length and the loop length.
