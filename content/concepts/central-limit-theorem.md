---
title: "Central Limit Theorem"
summary: "One bag gives one average. Many bags give many averages, and those make the bell."
tags: [sampling distribution, CLT, Normal]
tweet: "The bell curve isn't about your data. One bag of 74 gives one average; many bags give many averages, and THOSE pile into a bell, even when the data are lopsided. {link}"
---
## The question

Why does the bell curve show up everywhere, even when the data themselves look nothing like a bell?

## Try it

::scene sampling-bags

## What just happened

The bell isn't about the raw data. It's about **averages**.

1. Take one bag of 74 people and squash it into one number, its average $\bar y$.
2. Do it again with a new bag. And again.
3. Those averages pile up into a bell, centred on the true mean $\mu$, with spread $\frac{\sigma}{\sqrt{74}}$.

That pile is the **sampling distribution** of $\bar Y$: how the average *would* move if we redid the study.

$$
\frac{\bar Y - \mu}{\sigma / \sqrt n} \;\approx\; N(0, 1) \quad \text{for large } n
$$

> [!warning] Standardizing isn't what makes the bell
> Subtracting the mean and dividing by the spread only slides and squeezes. A lopsided shape stays lopsided. It's the **adding up of many independent pieces** that smooths everything into a bell.

> [!tip] My aha moments
> *"Does it mean a bunch of groups of 74?"*
>
> *"So if group one return 70/100, two 69/100, third 71/100…"*

## Why the shape gets forgotten

Adding independent pieces mixes their shapes together again and again (see [Adding Random Variables](/c/adding-random-variables)). Each round smooths away a little more of the original shape, until only the centre and the spread are left, and the only shape with nothing else to remember is the bell. (With MGFs: after rescaling, every term past $\frac{t^2}{2}$ shrinks to 0, leaving $e^{t^2/2}$, the Normal's MGF.)
