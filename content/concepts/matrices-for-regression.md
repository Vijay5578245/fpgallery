---
title: "Matrices for Regression"
summary: "Row × column, the transpose flip, and the covariance grid that's always n × n."
tags: [matrices, covariance, transpose]
tweet: "Matrix multiplication: row × column, inner sizes click together and vanish. A 2×3 matrix gives AᵀA as 3×3 and AAᵀ as 2×2. And Cov(X) = E[(X−μ)(X−μ)ᵀ] is always n × n. {link}"
---
## The question

Regression in matrix form is full of $X^\top X$ and $\mathrm{Cov}(\cdot)$. What sizes are these, and what do they hold?

## Try it

::scene matrix-moves

## What just happened

- **Multiplying:** one row from the left, one column from the right, multiply pairs and add. The inner sizes must match and they disappear: $(2\times\mathbf{3})(\mathbf{3}\times2) = 2\times2$.
- **Transpose:** flip across the diagonal. A $2\times3$ becomes $3\times2$, so $A^\top A$ is $3\times3$ and $AA^\top$ is $2\times2$.
- **Covariance:** stack the gaps from the mean into a column $d$. Then $dd^\top$ puts every pair of gaps in a cell: an $n\times n$ grid, mirrored across the diagonal, with variances on the diagonal.

$$
\mathrm{Cov}(X) = E\big[(X - \mu)(X-\mu)^\top\big], \qquad \mathrm{Cov}(AX + c) = A\,\mathrm{Cov}(X)\,A^\top
$$

Shifting by $c$ changes nothing (the gaps stay the same). Stretching by $a$ multiplies everything by $a^2$.

> [!tip] My aha moments
> *"So if i want to find the cov of X, it would be expectation of (x - mu) (x - mu)t, and I will always have n x n cov matrix."*
>
> *"Is cov(x) just the shorthand of cov(x, x)."*
>
> *"If it's a 2 by 3 matrix then it's 33 or 22."*
