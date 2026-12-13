---
title: "Confidence Intervals"
summary: "The truth sits still. The net moves every time you fish."
tags: [confidence interval, coverage]
tweet: "A 95% confidence interval: the truth sits still, the net moves every time you fish, and 95 of every 100 throws catch it. It's every value a test wouldn't reject. {link}"
---
## The question

Does a 95% confidence interval mean there's a 95% chance the true value is inside *my* interval?

## Try it

::scene ci-nets

## What just happened

The true mean is a fixed number. It never moves. What's random is the **net**: each new sample throws a new interval around its own average.

"95%" describes the **throwing method**: 95 of every 100 nets catch the truth. Once one specific net has landed, it either caught it or didn't. We just can't see which.

$$
\bar y \pm 1.96\,\frac{\sigma}{\sqrt n}
$$

**Another way to see the same interval:** test every possible value $\mu_0$. The ones a test wouldn't reject at 5% are exactly the 95% interval.

> [!question] My question
> *"Both t 0.025 and 0.975 is positive… completely miss the mean."* When the pivot's distribution is skewed, the textbook "± 1.96" shape can be badly wrong. Build the interval from the real distribution instead.
