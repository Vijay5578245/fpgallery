---
title: "Taylor Series"
summary: "Copy a curve from one spot: its height, then its tilt, then its bend…"
tags: [calculus, approximation, series]
tweet: "A Taylor series copies a curve from one spot: first the height, then the tilt, then the bend. Each piece switches on at its own derivative. {link}"
---
## The question

How can a sum of powers of $x$ rebuild a curve like $e^x$? Where do the $\frac{1}{k!}$ come from?

## Try it

::scene taylor-build

## What just happened

Stand at one spot $a$ on the curve. You can only measure things **right there**: the height, the tilt, the bend, the change in bend…

Build a copy that matches each one, in order:

$$
f(x) \approx f(a) + f'(a)(x-a) + \frac{f''(a)}{2!}(x-a)^2 + \frac{f'''(a)}{3!}(x-a)^3 + \cdots
$$

Each piece **only switches on at its own level**. The $(x-a)^2$ piece has no height and no tilt at $a$, only bend. The $\frac{1}{2!}$ is there because differentiating $(x-a)^2$ twice gives $2$, and we want exactly $f''(a)$.

For $e^x$ at $a = 0$, every derivative is 1:

$$
e^x = 1 + x + \frac{x^2}{2!} + \frac{x^3}{3!} + \cdots
$$

> [!warning] Smooth isn't the same as copyable
> $e^{-1/x^2}$ (and 0 for $x \le 0$) has every derivative equal to 0 at $x = 0$. Its copy from 0 is the flat line $y = 0$, but the curve rises. Functions that *can* be copied this way are called **analytic**.
