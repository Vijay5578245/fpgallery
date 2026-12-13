---
title: "p-values and α"
summary: "α is a fence built before playing. The p-value is how far out your ball landed."
tags: [hypothesis testing, p-value, significance]
tweet: "α is a fence you build before you play. The p-value is how far out your ball landed: the area from it outward, if H₀ were true. Past the fence ⇔ p < α ⇔ reject. {link}"
---
## The question

What's the difference between $\alpha$ and the p-value? And why does "extreme" run from my $T$ all the way to the end?

## Try it

::scene p-value-fences

## What just happened

Everything happens **under $H_0$**: we pretend it's true and ask where $T$ would land.

- **$\alpha$** is the fence, chosen **before** seeing data: the far 5% of $H_0$'s curve. It never moves.
- **The p-value** is computed **after**: the area from $T_{obs}$ outward,

$$
p = P_{H_0}\big(\,T \text{ at least as extreme as } T_{obs}\big)
$$

"At least as extreme" means everything past the ball, which is why the area runs to the end.

**Two-sided:** the fence splits into 2.5% + 2.5%, and the p-value counts both tails (it doubles).

**Decision:** ball past the fence ⇔ $p < \alpha$ ⇔ reject $H_0$.

> [!tip] My aha moments
> *"If we are not measuring extreme to our T, then why does the extreme goes from our T to the end."*
>
> *"If we find that the probability to go extreme is lower than what we set for a… we reject."*
