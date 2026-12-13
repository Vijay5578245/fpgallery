---
title: "Likelihood"
summary: "Ask every possible coin how likely it was to give what we saw. That row of answers is the likelihood."
tags: [likelihood, Binomial]
tweet: "Likelihood, the picture: line up possible coins, ask each 'how likely were you to give 7 heads?', and lay the answers side by side. The winner is the MLE. {link}"
---
## The question

We know how a coin with a given $\pi$ behaves. But we saw the flips, not the coin. How do we go **backwards** from what we saw to which coin it was?

## Try it

::scene likelihood-slices

## What just happened

For every possible coin $\pi$, there's a bar chart of what it *would* give. We saw $y = 7$, so from each chart we take **one** bar: the chance of exactly 7.

Lay those bars side by side and you get a curve over $\pi$:

$$
L(\pi) = P(Y = 7 \mid \pi) = \binom{10}{7}\pi^7(1-\pi)^3
$$

That curve is the **likelihood**. Its top is the coin that makes our data most likely: the **MLE**, $\hat\pi = 0.7$.

> [!warning] It's not a probability curve
> Each height came from a *different* coin's chart, so nothing forces the area to be 1. Here it's $\frac{1}{11}$. Likelihood ranks the coins; it doesn't give chances for them. (For that you need a prior: see [Bayes as Filtering](/c/bayes-as-filtering).)

Taking the log doesn't move the top, so we usually maximise $\log L$: products become sums.

> [!tip] My aha (the picture was mine)
> *"You have a curve for pi of 0.2, 0.3, 0.4, whatever you have. And then you find which one has the highest chance of getting the observed value you see."*
