---
title: Bayes as Filtering
summary: Imagine every possible factory, keep only the ones that could have shown what you saw. The survivors are the posterior.
tags: [bayes, prior, posterior, conditioning]
tweet: "Bayes without the formula: imagine thousands of pretend factories with every possible dirtiness. Inspect them all. Keep only the ones that found what you found. The pile that's left is the posterior. Nobody changed, you just filtered. {link}"
---

## The question

We inspect 13 carcasses from **one** factory and find 1 bad one. How dirty is that factory?

The prior is "we have no idea", spread evenly over every dirtiness. So why should the answer come out **not** even?

## Try it

::scene factory-filter

## What just happened

We never changed a single factory. The full crowd is still spread evenly: that's the **prior**, and it's still true.

What we did was **look only at the factories that could have given our result**. Clean factories are much more likely to find just 1 bad carcass, so they're most of who's left. The crowd of survivors is the **posterior**.

> "so basically we are still using the same distribution, so the amount of factories with different pi is the same, but then when we filter those with y = 1, it comes that those with pi = 0.1 are more likely to be selected"

## The same thing as a formula

How many survivors sit at dirtiness $\pi$? Take how many factories had that $\pi$ to begin with, times the chance each one finds what we found:

$$
\underbrace{p(\pi \mid y)}_{\text{survivors}} \;\propto\; \underbrace{p(\pi)}_{\text{how many there were}} \times \underbrace{P(Y = y \mid \pi)}_{\text{chance each one matches}}
$$

The $\propto$ just means "then stretch it so the total is 1". Dividing by $P(Y=y)$, the share of all factories that matched, does exactly that.

## Why we need the pretend factories

> "observation tells us what happened, and we need an assumption to map what happened to get a parameter value"

The inspection is what really happened. The prior is our assumption about which factories could exist. Change the assumption and the survivors change too. With more inspections, though, the filter gets so strict that different priors end up with nearly the same survivors.
