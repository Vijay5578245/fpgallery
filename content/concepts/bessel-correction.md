---
title: Why n − 1?
summary: Measuring spread around the sample's own mean makes it look too small, by exactly a factor (n−1)/n.
tags: [estimation, variance]
tweet: "Why divide by n−1 for sample variance? The sample mean sits closer to its own data than the true mean does, so dividing by n undershoots σ² by exactly (n−1)/n. {link}"
---

## The trap

The obvious estimate of variance is the average squared distance to the mean. But we do not know $\mu$, so we measure from $\bar X$, and $\bar X$ is *fitted to this very sample*: it is the point that makes $\sum (X_i - c)^2$ as small as possible.

## How much too small

Split each distance through the true mean:

$$\sum_i (X_i - \bar X)^2 = \sum_i (X_i - \mu)^2 - n(\bar X - \mu)^2$$

Take expectations. The first term is $n\sigma^2$. The second is $n \cdot \operatorname{Var}(\bar X) = n\cdot\frac{\sigma^2}{n} = \sigma^2$. So

$$E\Big[\sum_i (X_i - \bar X)^2\Big] = (n-1)\,\sigma^2$$

Dividing by $n - 1$ instead of $n$ makes the estimate right on average. One "degree of freedom" was spent estimating $\bar X$.
