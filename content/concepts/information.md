---
title: "Information"
summary: "A sharp likelihood hill means the data know where the top is: small standard error."
tags: [Fisher information, standard error]
tweet: "Information is how sharp the likelihood hill is. Sharp hill: a small step off the top drops you a lot, the data pin the answer down, SE = 1/√I is small. {link}"
---
## The question

Two data sets can give the same best guess. Why do we trust one more than the other?

## Try it

::scene info-curvature

## What just happened

Look at how fast you **drop** when you step off the top of the log-likelihood.

- **Flat hill:** stepping away barely costs anything. Many values are nearly as good. We're unsure.
- **Sharp hill:** a small step costs a lot. Only values near the top are any good. We're sure.

That sharpness, the bend of the hill at the top, is the **information**:

$$
I(\theta) = -\frac{d^2}{d\theta^2}\log L(\theta), \qquad SE(\hat\theta) \approx \frac{1}{\sqrt{I(\hat\theta)}}
$$

For a coin, $I = \frac{n}{\pi(1-\pi)}$, so $SE = \sqrt{\frac{\pi(1-\pi)}{n}}$: the familiar formula, now with a picture. More data → sharper hill → smaller SE.
