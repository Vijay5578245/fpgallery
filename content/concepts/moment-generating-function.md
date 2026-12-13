---
title: "Moment Generating Function"
summary: "Add up e^(tx) over x: x disappears, the knob t stays, and moments fall out at t = 0."
tags: [MGF, moments, Exponential]
tweet: "An MGF is a tug-of-war: the curve pulls down, e^(tx) lifts up. For a waiting time with rate λ, t has to stay below λ or the area blows up. {link}"
---
## The question

What is $M(t) = E[e^{tX}]$ actually doing? Why does $t$ have to stay below $\lambda$?

## Try it

::scene mgf-tug

## What just happened

$$
M(t) = E[e^{tX}] = \int_0^\infty e^{tx}\,\lambda e^{-\lambda x}\,dx
$$

- We add up over $x$, so **$x$ disappears**. But $t$ isn't being added over. It's a **knob** that's still there at the end. Each $t$ gives one number.
- Inside the integral there's a **tug-of-war**: $\lambda e^{-\lambda x}$ pulls down, $e^{tx}$ lifts up. If $t < \lambda$, the pull-down wins and the area is $\frac{\lambda}{\lambda - t}$. If $t \ge \lambda$, the curve never comes down and the area is infinite.
- At $t = 0$, $M(0) = 1$ (all the sand). The slope there is $E[X]$, the bend is $E[X^2]$, and so on. That's why it **generates moments**.

> [!tip] My aha moments
> *"We still need to keep the t a variable."*
>
> *"If the e blows up faster than the pdf goes down, it will reach infinity."*
>
> *"t needs to be smaller than lambda."*
