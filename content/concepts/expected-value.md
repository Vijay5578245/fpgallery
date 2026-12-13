---
title: Expected Value
summary: The mean is the balance point of a distribution.
tags: [probability, foundations]
tweet: "Expected value from first principles: put probability mass p(x) at each x on a seesaw. The pivot where it balances is E[X] = Σ x·p(x). {link}"
---

## Start from nothing

Put a weight of size $p(x)$ at each position $x$ on a weightless rod. Where do you put the pivot so the rod does not tip?

The rod balances when the turning effects on each side cancel. A weight at distance $x - c$ from a pivot at $c$ turns the rod by $(x - c)\,p(x)$. Balance means these sum to zero:

$$\sum_x (x - c)\,p(x) = 0 \quad\Longrightarrow\quad c = \sum_x x\,p(x)$$

using $\sum_x p(x) = 1$. That pivot is the **expected value** $E[X]$.

## Why it matters

- It is *linear*: $E[aX + bY] = aE[X] + bE[Y]$, with no independence needed, because sums can be split.
- It is the long-run average of repeated draws. That claim is the [law of large numbers](/c/law-of-large-numbers).
