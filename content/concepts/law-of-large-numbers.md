---
title: Law of Large Numbers
summary: Averages of more draws wobble less, and settle on the mean.
tags: [probability, convergence]
tweet: "Why do averages settle down? Var of a mean of n independent draws is σ²/n. The spread shrinks like 1/√n, so the average gets pinned to the true mean. {link}"
---

## The question

Roll a die over and over and keep a running average. Why does it stop wandering and settle on $3.5$?

## Build it up

Let $\bar X_n = \frac1n \sum_{i=1}^n X_i$ with independent draws, mean $\mu$ and variance $\sigma^2$.

1. Expectation is linear, so $E[\bar X_n] = \mu$. The average is aimed at the right place.
2. Variances of independent things add, and scaling by $\frac1n$ scales variance by $\frac1{n^2}$:
$$\operatorname{Var}(\bar X_n) = \frac{1}{n^2}\cdot n\sigma^2 = \frac{\sigma^2}{n}$$
3. Chebyshev's inequality turns small variance into a small chance of being far away:
$$P\big(|\bar X_n - \mu| \ge \varepsilon\big) \le \frac{\sigma^2}{n\varepsilon^2} \to 0$$

So for any tolerance $\varepsilon$, being off by more than that becomes as unlikely as you like.
