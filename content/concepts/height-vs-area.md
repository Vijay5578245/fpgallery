---
title: "Height vs. Area"
summary: "A curve's height isn't a chance. Area is, and it must add up to exactly one."
tags: [density, normalization, Beta]
tweet: "A probability curve is a pile of sand that must hold exactly one cup. Height isn't a chance; area is. B(a,b) is just how much sand the raw shape holds. {link}"
---
## The question

Where do the strange constants like $\frac{1}{\sqrt{2\pi}}$ or $\frac{1}{B(a,b)}$ come from? And how can a curve be taller than 1 if chances can't be?

## Try it

::scene normalize-sand

## What just happened

Think of a probability curve as **sand piled under a line**.

1. **The chance of landing somewhere is the sand there**, the area. Not the height.
2. **All the sand together must be exactly one cup**, because *something* has to happen.

So if a shape holds the wrong amount, we **stretch it up or down** until it holds one cup. That stretch is the constant in front:

| raw shape | sand it holds | divide by |
|---|---|---|
| $\pi$ on $[0,1]$ | $\tfrac12$ | $\tfrac12$ (so $2\pi$) |
| $e^{-x^2/2}$ | $\sqrt{2\pi} \approx 2.51$ | $\sqrt{2\pi}$ |
| $\pi^{a-1}(1-\pi)^{b-1}$ | $B(a,b)$ | $B(a,b)$ |

> [!warning] The picture I had wrong
> $B(a,b)$ is not the curve. It's a single number: **how much sand the raw shape holds**.

A height can be bigger than 1 because the curve is narrow. A tall, thin pile can still hold just one cup.

> [!tip] My aha
> *"We don't do additional algebra outside that, because the process of changing beta function to distribution already included normalization."*
