---
title: "VIF and Overlap"
summary: "Only the part of x_k the others can't predict teaches us β_k. VIF = 1/(1 − R²ₖ)."
tags: [regression, multicollinearity, VIF]
tweet: "Multicollinearity as two circles: only the sliver of x_k the other x's can't predict teaches us β_k. Shrink the sliver and VIF = 1/(1 − R²ₖ) shoots up; the SE grows by √VIF. {link}"
---
## The question

My two predictors are correlated. Does that ruin the regression?

## Try it

::scene vif-overlap

## What just happened

$R^2_k$ is how well the **other** predictors can predict $x_k$ ($Y$ isn't involved). Only the leftover $1 - R^2_k$ moves on its own, and that's all the data can use to learn $\beta_k$:

$$
\text{Var}(\hat\beta_k) = \frac{\sigma^2}{S_{kk}(1 - R^2_k)}
\qquad
\text{VIF}_k = \frac{\text{actual variance}}{\text{variance with no overlap}} = \frac{1}{1 - R^2_k}
$$

$\sigma^2$ and $S_{kk}$ cancel, so VIF depends only on the overlap.

- VIF multiplies the **variance**, so the SE grows by $\sqrt{\text{VIF}}$. VIF 50 makes it about 7× bigger.
- Rule of thumb: VIF above 5–10 means tangled.
- Only **perfect** overlap is fatal.

> [!tip] My aha
> **Correlated ≠ identical information.** The regression separates predictors using the times they move *differently*.
