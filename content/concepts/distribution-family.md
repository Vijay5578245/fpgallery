---
title: "The Distribution Family"
summary: "A switch, a counter, many tiny chances, and 'miss, miss, score': one family."
tags: [Bernoulli, Binomial, Poisson, Geometric]
tweet: "Bernoulli is a switch. Count switches: Binomial. Lots of switches with tiny chances: Poisson. Wait for the first 'on': Geometric. One family. {link}"
---
## The question

Bernoulli, Binomial, Poisson, Geometric… are these unrelated, or one family?

## Try it

::scene family-tree

## What just happened

They're all built from the same **switch**:

| question about the switches | distribution |
|---|---|
| one switch: on or off? | Bernoulli($\pi$) |
| $n$ switches: how many on? | Binomial($n, \pi$) |
| huge $n$, tiny $\pi$, $n\pi = \mu$ fixed: how many on? | Poisson($\mu$) |
| how many tries until the first on? | Geometric($\pi$) |

The Poisson isn't a new idea, it's the Binomial when there are **lots of chances that each rarely happen** (calls per minute, typos per page).

$$
\binom{n}{y}\Big(\tfrac{\mu}{n}\Big)^y\Big(1-\tfrac{\mu}{n}\Big)^{n-y} \;\longrightarrow\; \frac{\mu^y e^{-\mu}}{y!}
$$

> [!tip] My aha
> *"Isn't our distribution bin? It's just look like poi in large n."*
