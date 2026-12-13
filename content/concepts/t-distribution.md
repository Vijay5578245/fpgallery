---
title: "The t Distribution"
summary: "Divide by a wobbly S and you get fatter tails than the bell."
tags: [t distribution, degrees of freedom]
tweet: "Why t instead of Normal? We divide by S, and with little data S wobbles. A tiny S throws T far out, so the tails get fat. And n−1: the last gap from the mean is forced. {link}"
---
## The question

Why do we switch from the Normal to the $t$ distribution when $\sigma$ is unknown? And why $n - 1$?

## Try it

::scene t-dist

## What just happened

$$
T = \frac{\bar Y - \mu}{S / \sqrt n}
$$

The top wobbles, and now the **bottom wobbles too**, because $S$ is computed from the same small sample. When $S$ comes out small by bad luck, $T$ gets thrown far out. That makes the tails fatter than the Normal's.

With more data, $S$ settles down and $t$ slims into the Normal.

**Degrees of freedom.** The gaps from the sample mean must add up to 0. Pick $n - 1$ of them freely and the last one is forced. So the spread is built from only $n - 1$ free pieces: $t_{n-1}$.
