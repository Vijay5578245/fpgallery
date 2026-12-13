---
title: "Adding Random Variables"
summary: "To add two random things, count every pair that makes each total."
tags: [convolution, sums, variance]
tweet: "How do you add two random things? Count every pair that makes each total. Six of the 36 dice pairs make 7, one makes 2. That counting is all convolution is. {link}"
---
## The question

If I know how two random things behave, how does their **sum** behave?

## Try it

::scene dice-sum

## What just happened

Two dice make 36 pairs, all equally likely. To find the chance of a total of 7, **count the pairs that make 7**: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1). That's 6 of 36.

Do that for every total and you get the distribution of the sum. That's the whole rule:

$$
P(Y_1 + Y_2 = s) = \sum_{y} P(Y_1 = y)\,P(Y_2 = s - y)
$$

For smooth curves the sum becomes an area, but the idea is the same: walk along every way to split $s$ into two pieces.

The same 36 squares can answer **other questions** too. Grouping by "which die was bigger" gives a completely different shape. A distribution is always the answer to one question about the outcomes.

> [!example] Bells
> $N(0,1) + N(0,1) = N(0,2)$. The **variances** add ($1+1$), so the width grows by $\sqrt2$, not by 2.
