---
title: "Surfaces and Derivatives"
summary: "Freeze one direction, walk the other: that's a partial derivative."
tags: [partial derivatives, tangent plane, 3D]
tweet: "A partial derivative: freeze y, walk along x, measure the slope. Do it the other way for ∂f/∂y. At the top of a hill both go flat; at a saddle too. {link}"
---
## The question

What does $\frac{\partial f}{\partial x}$ mean on a surface? And why do we set both partial derivatives to 0 to find the best $\hat\beta$?

## Try it

::scene surface-slices

## What just happened

A surface gives a height for every spot $(x, y)$.

- **Freeze $y$**, walk only along $x$: you're on an ordinary curve. Its slope is $\frac{\partial f}{\partial x}$.
- **Freeze $x$**, walk along $y$: a different curve, slope $\frac{\partial f}{\partial y}$.
- Up close, a smooth surface looks **flat**. That flat sheet, the tangent plane, is built from those two slopes.
- Where **both** slopes are 0, you're at a **stationary point**: a top, a bottom, or a saddle.

This is exactly what least squares does: the sum of squared misses is a bowl over $(b_0, b_1)$, and the best line sits where both partial derivatives are 0.
