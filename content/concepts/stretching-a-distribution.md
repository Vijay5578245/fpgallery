---
title: "Stretching a Distribution"
summary: "Stretch a Normal and it's still Normal. Stretch a chi-square and it isn't one any more."
tags: [Normal, chi-square, scaling]
tweet: "Why is 2·Normal still Normal, but 2·chi-square not a chi-square? Normal has two knobs. Chi-square has one knob that moves the middle and the spread together. {link}"
---
## The question

If I multiply a Normal by 2, I get another Normal. If I multiply a chi-square by 2, why don't I get another chi-square?

## Try it

::scene stretch-knobs

## What just happened

A family of curves is like a machine with **knobs**.

- The **Normal** has **two knobs**: where it sits ($\mu$) and how wide it is ($\sigma$). Stretching by $c$ just turns the width knob: $cX \sim N(c\mu, c^2\sigma^2)$. Still a Normal.
- The **chi-square** has **one knob**, $k$. That one knob sets **both** the middle ($k$) and the spread ($2k$). They're stuck together: the variance is always twice the mean.

Stretch $\chi^2_2$ by 2. Now the mean is $4$ and the variance is $4 \times 4 = 16$. The only chi-square with mean 4 is $\chi^2_4$, and its variance is $8$. No single knob setting gives both, so **$2\chi^2_2$ is not a chi-square** (it's an Exponential with mean 4).

$$
E[cX] = c\,E[X], \qquad \mathrm{Var}(cX) = c^2\,\mathrm{Var}(X)
$$

> [!tip] My aha
> *"So its because for chi mean and var is dependent."*
