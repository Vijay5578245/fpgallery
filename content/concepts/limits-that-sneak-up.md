---
title: "Limits That Sneak Up"
summary: "Shrinking pieces can still add up to something real, like e."
tags: [limits, e, geometric series]
tweet: "(1 + 1/n)^n creeps up to e ≈ 2.718 and never passes it. And the geometric series trick: slide a copy one slot over, and everything cancels except 1 and an extra r^(n+1). {link}"
---
## The question

Why does $(1+\frac1n)^n$ stop at $e$ instead of growing forever? And where does the geometric series formula come from?

## Try it

::scene sneaky-limits

## What just happened

**Interest sliced finer.** 100% interest paid in $n$ slices gives $(1+\frac1n)^n$. More slices help, but less and less: \$2, \$2.25, \$2.61, \$2.71… It closes in on $e$.

Open up the brackets. Choosing $k$ of the $\frac1n$'s happens $\binom nk$ ways, so that piece is $\binom nk \frac{1}{n^k}$, which approaches $\frac{1}{k!}$. The pieces shrink fast, but they still add to $1 + 1 + \frac12 + \frac16 + \cdots = e$.

> [!tip] My aha
> *"So it's just saying the next term will always become smaller, but then that could give you a huge number too, like e."*

**The slide trick.** Let $S = 1 + r + \cdots + r^n$. Then $rS = r + \cdots + r^{n+1}$, every power moved one slot right. Subtract:

$$
S - rS = 1 - r^{n+1} \quad\Longrightarrow\quad S = \frac{1 - r^{n+1}}{1 - r}
$$

> [!question] The piece I caught
> *"Why, s will have an extra r to the power of n plus 1."*
