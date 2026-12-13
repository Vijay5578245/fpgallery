---
title: "Confidence vs. Prediction Interval"
summary: "Where's the average? A thin band. Where's one new person? A wide band that never shrinks to zero."
tags: [regression, prediction interval, confidence interval]
tweet: "Thin band: where's the average y at this x? Wide band: where will one new person land? More data shrinks the thin band to nothing. The wide band stops at ±2σ. {link}"
---
## The question

At a given $x$, why are there two different intervals, and why is one so much wider?

## Try it

::scene ci-vs-pi

## What just happened

Two different questions:

- **Confidence interval:** where is the **average** $y$ at $x_{new}$? Only our line's uncertainty counts.
- **Prediction interval:** where will **one new person** land? Our line's uncertainty **plus** their own wobble.

$$
\hat y \pm t^*\, s\sqrt{\frac1n + \frac{(x_{new} - \bar x)^2}{S_{xx}}}
\qquad
\hat y \pm t^*\, s\sqrt{1 + \frac1n + \frac{(x_{new} - \bar x)^2}{S_{xx}}}
$$

The extra **1** is the new person's own wobble. More data shrinks everything else to 0, but never that 1.

Both bands are thinnest at $\bar x$. Far from the middle, a small tilt in the line moves it a lot.
