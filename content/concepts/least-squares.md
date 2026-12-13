---
title: "Least Squares"
summary: "Wiggle the line until the squares of the misses make the smallest pile."
tags: [regression, least squares]
tweet: "Least squares, the picture: every miss becomes a square, and the best line makes the smallest pile. All lines together form a bowl, and the bottom is where it's flat both ways. {link}"
---
## The question

Out of all the lines we could draw through a cloud of dots, which one is "best"? And where do the formulas for $b_0$ and $b_1$ come from?

## Try it

::scene least-squares

## What just happened

**The game.** Each dot misses the line by $y_i - (b_0 + b_1 x_i)$. Square every miss and add them up:

$$
\text{RSS}(b_0, b_1) = \sum_i \big(y_i - b_0 - b_1 x_i\big)^2
$$

The best line makes this pile as small as possible.

**The bowl.** Every line is a spot $(b_0, b_1)$ on the floor, and the height is its RSS. At the bottom the bowl is flat in **both** directions:

$$
\frac{\partial\,\text{RSS}}{\partial b_0} = 0 \;\Rightarrow\; b_0 + b_1 \bar x = \bar y
\qquad
\frac{\partial\,\text{RSS}}{\partial b_1} = 0 \;\Rightarrow\; \sum x_i(y_i - b_0 - b_1 x_i) = 0
$$

Each equation is a line on the floor. Where they cross is the answer.

**The rectangles.** Solve the two and the slope comes out as signed areas around the mean point:

$$
b_1 = \frac{\sum (x_i - \bar x)(y_i - \bar y)}{\sum (x_i - \bar x)^2}
$$

> [!tip] My aha moments
> *"So that b0 + b1 x mean = y mean is not a general rule, it is just some equation that gets you the coordinated of b0 change is zero."*
>
> *"It is the sum of x diff times y diff divide by sum of x diff square."*
