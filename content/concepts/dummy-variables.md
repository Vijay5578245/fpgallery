---
title: "Dummy Variables and the Baseline"
summary: "Three species, four coefficients: too many answers until you add one rule."
tags: [regression, dummy variables, categorical]
tweet: "3 species, 4 coefficients (b0 + one per species) = 3 equations, 4 unknowns: infinitely many exact fits. Add one rule: a baseline, or 'b0 = the average' (sum to zero). {link}"
---
## The question

Why do we need a baseline species? Can't we just have $\beta_0, \beta_1, \beta_2, \beta_3$, with $\beta_0$ as the average of all species?

## Try it

::scene dummy-baseline

## What just happened

With an intercept **and** a 0/1 column for every species, the three species columns add up to the intercept column. So:

$$
\begin{aligned}
\beta_0 + \beta_1 &= 3700 \\
\beta_0 + \beta_2 &= 3800 \\
\beta_0 + \beta_3 &= 5000
\end{aligned}
$$

That's 3 equations for 4 unknowns: infinitely many exact answers.

| | $\beta_0$ | $\beta_1$ | $\beta_2$ | $\beta_3$ |
|---|---:|---:|---:|---:|
| A | 0 | 3700 | 3800 | 5000 |
| B (baseline Adelie) | 3700 | 0 | 100 | 1300 |
| C (my idea) | 4166.67 | −466.67 | −366.67 | 833.33 |

We need **one more equation**:
- **Baseline**: $\beta_1 = 0$. The software default.
- **Sum to zero** (effect coding): $\beta_1 + \beta_2 + \beta_3 = 0$, so $\beta_0$ is the average of the species means.

> [!tip] My aha (I came up with the 4th equation myself)
> *"But what about be define b0 as all average, so that we have 4 equations for four vairables."*
