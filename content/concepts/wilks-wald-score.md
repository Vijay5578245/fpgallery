---
title: "Wilks, Wald and Score Tests"
summary: "W = 2 × the drop from the peak. Squaring folds two Normal tails into one χ² tail."
tags: [likelihood ratio test, Wald test, score test, chi-square]
tweet: "Wilks: W = 2 × the drop in log-likelihood from the peak to the null. Near the top the hill is a parabola, so W ≈ z², and squaring folds ±1.96 into 3.84. {link}"
---
## The question

Why do so many tests end with "compare to $\chi^2_1$"? And why do Wald and score give different p-values for the same data?

## Try it

::scene wilks-wald

## What just happened

**Wilks (likelihood ratio).** Measure how far the log-likelihood **drops** from its peak $\tilde\pi$ down to the null value $\pi_0$:

$$
W = 2\big[\log L(\tilde\pi) - \log L(\pi_0)\big]
$$

If $\pi_0$ is the peak, $W = 0$.

**Why $\chi^2_1$.** Near the top the hill is a parabola, so $W \approx z^2$. Squaring folds the Normal's two tails onto one side: $\pm 1.96 \to 3.84$.

**Wald vs. score.** Both are $z = \frac{\tilde\pi - \pi_0}{SD}$, but:

- **Wald** plugs in the guess $\tilde\pi$ for the SD,
- **score** builds everything as if $H_0$ were true and plugs in $\pi_0$.

**Pearson's $X^2 = \sum \frac{(O-E)^2}{E}$** with two categories equals the score $z^2$ exactly.

> [!tip] My aha moments
> *"So 0 in chi means the best is exacttly the null."*
>
> *"Ok i see, so gamma is found in the s in joint likelihood, but the joint likelihood is not gamma."*
>
> From my own notes: **build every test as if $H_0$ were true.**
