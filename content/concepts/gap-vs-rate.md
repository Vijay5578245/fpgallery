---
title: "Gap vs. Rate"
summary: "Faster arrivals: gaps shrink while rates grow. So the rejection side flips."
tags: [hypothesis testing, Exponential, Gamma]
tweet: "Quakes come faster: the total gap S slides left, the rate r = n/S slides right. Same evidence, opposite tails. That's why the rejection region flips. {link}"
---
## The question

Testing "is the rate higher?", why do I reject in the **left** tail for the gaps but the **right** tail for the rate?

## Try it

::scene gap-vs-rate

## What just happened

The same data can be summarised two ways:

- the **total gap** $S$ between $n$ arrivals ($S \sim \text{Gamma}(n, \lambda)$),
- the **rate** $r = n / S$.

When $\lambda$ goes up, arrivals come faster: gaps get **shorter** and the rate gets **bigger**. One number moves left while the other moves right.

So "evidence for a higher rate" means **small $S$** but **large $r$**. Same 5%, same decision, opposite tails:

$$
S < c \quad\Longleftrightarrow\quad r > \frac{n}{c}
$$

> [!tip] My aha
> *"Here we compare different thing, gap and rate, so we need to change."*
