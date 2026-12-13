---
title: "The F-test and F = t²"
summary: "Error removed per extra coefficient, divided by noise per leftover piece of data."
tags: [regression, F-test, t-test]
tweet: "The F-test: how much error did the extra coefficients remove (per coefficient), compared with the noise per leftover data point? Test one coefficient and F = t² exactly. {link}"
---
## The question

What is the F-test actually comparing? And if I only drop one coefficient, why do the F-test and t-test give the same p-value?

## Try it

::scene f-test

## What just happened

Fit a **small** model and a **big** one. The big one always removes some error, so ask whether it removed more than luck would:

$$
F = \frac{(\text{RSS}_{small} - \text{RSS}_{big}) / q}{\text{RSS}_{big} / (n - p - 1)}
$$

- top: error removed **per extra coefficient** ($q$ of them)
- bottom: noise **per leftover piece of data**, $\hat\sigma^2$

If the extra coefficients do nothing, $F$ is usually around 1.

**With $q = 1$, $F = t^2$.** My worksheet's 6-point example:

$$
t = \frac{1.167}{0.285} = 4.10, \qquad F = \frac{(8.8 - 1.333)/1}{0.444} = 16.80 = 4.10^2
$$

The F-test earns its keep when we drop **several** coefficients at once.
