---
title: "Unbiased but Unlucky"
summary: "A fair method is right on average, not every time."
tags: [bias, estimators, sampling]
tweet: "True rate 5%. Inspect 13 carcasses and you can only report 0%, 7.7%, 15.4%… never 5%. Unbiased means the reports average out to 5%, not that any one of them is right. {link}"
---
## The question

If my method is unbiased, why did it give me an answer so far from the truth?

## Try it

::scene unbiased-unlucky

## What just happened

**Unbiased** is a promise about the *method*, not about one answer:

$$
E[\hat p] = p
$$

It says: if we did this again and again, the answers would **average** out to the truth. Any single answer can still be far off. With 13 carcasses and a true rate of 5%, more than half the time we see **zero** bad ones and report 0%.

How far off one answer typically is, that's the standard error. Unbiased and precise are two different things.

> [!tip] My aha
> *"So even the sampling method is unbiased, there's just a chance that what we got is unusual."*
