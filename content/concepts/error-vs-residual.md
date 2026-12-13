---
title: "Error, Residual, Future Error"
summary: "Error: miss from the true line. Residual: miss from our line. Future error: a cloud."
tags: [regression, residuals]
tweet: "Three misses. Error ε: from the true line (never seen). Residual e: from our fitted line. Future error ẽ: a cloud of maybes for someone we haven't met, width s. {link}"
---
## The question

Error, residual, $\varepsilon$, $e$, $\tilde e$... are these all the same thing?

## Try it

::scene error-residual

## What just happened

| | measured from | can we see it? |
|---|---|---|
| **error** $\varepsilon_i = y_i - (\beta_0 + \beta_1 x_i)$ | the **true** line | never |
| **residual** $e_i = y_i - \hat y_i$ | **our** fitted line | yes |
| **future error** $\tilde e = Y_{new} - \hat y_{new}$ | our line, for someone new | not yet: it's a random variable |

Residuals are our best stand-in for the errors. They always add up to 0, and their typical size estimates $\sigma$:

$$
s = \sqrt{\frac{\sum e_i^2}{n - 2}}
$$

> [!tip] My aha (the clearest in that chat)
> *"So error is the truth, residule is error but calculated using yhat, and error tilde is estimate model of error."*
