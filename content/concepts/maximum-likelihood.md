---
title: "Maximum Likelihood"
summary: "Climb the likelihood hill; the top is where the slope is zero."
tags: [MLE, Poisson, least squares]
tweet: "MLE: slide the parameter until the likelihood is highest. At the top the slope is 0, so set the derivative to zero. With bell-shaped errors it picks exactly the least-squares line. {link}"
---
## The question

How do we actually find the top of the likelihood? And why does least squares keep giving the same answer as maximum likelihood?

## Try it

::scene mle-climb

## What just happened

**Climb the hill.** For counts $2, 0, 1$ from a Poisson rate $\lambda$:

$$
L(\lambda) = \prod_i \frac{e^{-\lambda}\lambda^{y_i}}{y_i!}, \qquad \log L = -3\lambda + 3\log\lambda + \text{const}
$$

At the top the hill is flat, so the slope is 0:

$$
\frac{d}{d\lambda}\log L = -3 + \frac{3}{\lambda} = 0 \;\Rightarrow\; \hat\lambda = 1 = \bar y
$$

**Same line, two games.** If errors are bell-shaped with spread $\sigma$, the likelihood of a line is

$$
L \propto \exp\!\Big(-\frac{\sum (y_i - \hat y_i)^2}{2\sigma^2}\Big)
$$

Fewer squared misses means a higher likelihood, so the line with the smallest sum of squares *is* the maximum-likelihood line.

> [!tip] My aha
> *"So we find the derivitive… where lambda is v/y."*
