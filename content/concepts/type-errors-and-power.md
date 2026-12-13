---
title: "Type I, Type II and Power"
summary: "Two worlds, one cutoff. α and β trade off; your data are just a dot."
tags: [power, Type I error, Type II error]
tweet: "Two curves (H₀ and Hₐ), one cutoff. Past it: α under H₀, power under Hₐ. Move the cutoff and α, β trade off. Your data are just a dot; they don't change either area. {link}"
---
## The question

What are $\alpha$, $\beta$ and power, and why can't I make both errors small at once?

## Try it

::scene type-errors

## What just happened

Draw both worlds on one picture, and one cutoff:

| | $H_0$ true (grey) | $H_a$ true (accent) |
|---|---|---|
| land past the cutoff → "reject" | **Type I** error, chance $\alpha$ | correct, chance = **power** |
| land before it → "keep" | correct | **Type II** error, chance $\beta$ |

Slide the cutoff right: $\alpha$ shrinks, $\beta$ grows. Only more data (narrower curves) shrinks both.

The data are **one dot**. They don't change any area; the areas were fixed when the cutoff was chosen.

> [!tip] My picture
> Two curves, $\lambda = 0.23$ and $0.4$, with one cutoff line: 0.05 past it under $H_0$, 0.47 under $H_a$. The data are just a dot that doesn't change either area.
