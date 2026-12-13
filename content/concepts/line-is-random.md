---
title: "The Line Is Random Too"
summary: "New data, new wobbles, new line. The slope has its own pile."
tags: [regression, sampling distribution]
tweet: "Your fitted line is random. Same x's, new wobbles, and the line jumps. The slope β̂₁ has its own pile around the true slope, and that pile is where its standard error comes from. {link}"
---
## The question

We got $b_1 = 0.68$ from our data. Why do we need a standard error for a number we just calculated?

## Try it

::scene line-is-random

## What just happened

Each $Y_i$ is the true line plus a random wobble:

$$
Y_i = \beta_0 + \beta_1 x_i + \varepsilon_i
$$

The fitted slope is built from the $Y$'s, so it wobbles too. **Before** we collect data, $\hat\beta_1$ is a random variable with its own pile, centred on the true $\beta_1$:

$$
\hat\beta_1 \sim N\!\Big(\beta_1,\; \frac{\sigma^2}{\sum (x_i - \bar x)^2}\Big)
$$

**After** we collect our one data set, $\hat\beta_1$ freezes into one number, $b_1$. The width of the pile, its standard error, tells us how far that number could be from the truth.

Same idea as [Seen vs. Not-Yet-Seen](/c/seen-vs-not-yet-seen), now for a whole line.
