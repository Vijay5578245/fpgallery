---
title: "Credible vs. Confidence"
summary: "Confidence: moving nets around a still truth. Credible: belief about the parameter itself."
tags: [Bayesian, credible interval, confidence interval]
tweet: "Two kinds of 95%. Confidence: 95% of the nets you could throw catch the fixed truth. Credible: 95% of your belief about π sits in this range. {link}"
---
## The question

A 95% confidence interval and a 95% credible interval can have the same numbers. Do they mean the same thing?

## Try it

::scene credible-vs-confidence

## What just happened

| | what's random | what "95%" means |
|---|---|---|
| **confidence** | the interval (the net) | 95% of nets we could throw catch the fixed truth |
| **credible** | our belief about $\pi$ | 95% of the posterior lies inside |

A credible interval comes straight from the posterior: cut off 2.5% of the belief on each side. It answers the question people usually *want* to ask, "where is $\pi$ probably?", but it needs a prior.

> [!tip] My aha
> *"So one is uncertainty of the interval we use to estimate itself, and another is uncertainty of the parameter."*
