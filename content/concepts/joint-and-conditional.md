---
title: Joint vs. Conditional
summary: Every conditional slice holds exactly 1, so piling slices up carries no weight. The prior is what makes them a joint.
tags: [probability, joint, marginal, conditional]
tweet: "Why does the prior sit inside P(Y=y) = ∫ p(π) f(y|π) dπ? Because every conditional slice f(y|π) has area 1. Pile them up and nothing says which π is common. Weigh each slice by p(π) first. {link}"
---

## The question

For every dirtiness $\pi$ we know the chances of each count $y$: that's $f(y \mid \pi)$. Why can't we just add up all those slices to get $P(Y = y)$? Why does the prior have to be multiplied in?

## Try it

::scene joint-slices

## What just happened

A **conditional** slice answers: *if* the factory has dirtiness $\pi$, what are the chances of each $y$? It's a complete list of chances, so it always adds up to **1**, no matter which $\pi$ it is.

That's the catch. If every slice weighs exactly 1, piling them up treats every $\pi$ as equally common. The slices themselves don't know which factories are common and which are rare.

> "oh i see the issue, every slices has an area of 1, so adding the probability will have no weight."

## Weigh first, then add

The **prior** $p(\pi)$ says how common each kind of factory is. Multiply each slice by it and you get the **joint**:

$$
p(\pi, y) = p(\pi)\, f(y \mid \pi)
$$

Now the slices have different weights, and adding works both ways:

- **Add along $y$** (one slice at a time): you get back $p(\pi)$.
- **Add along $\pi$** (squash all the slices together): you get $P(Y = y) = \int p(\pi)\, f(y \mid \pi)\, d\pi$.

> "so the area of the slices is the density of the thing you sliced on"

## Two worlds, same slices

World A: 90% of coins have $\pi = 0.2$. World B: 90% have $\pi = 0.8$. Each coin behaves the same in both worlds, so the slices are identical. But $P(\text{heads})$ is 0.26 in world A and 0.74 in world B. The slices alone can't tell the worlds apart. Only the prior can.
