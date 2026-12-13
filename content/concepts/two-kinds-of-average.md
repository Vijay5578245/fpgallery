---
title: "Two Kinds of Average"
summary: "The average of what could happen isn't the average of what did. And growth needs its own average."
tags: [mean, expected value, geometric mean]
tweet: "+10% then +50% is $165. The plain average 30% twice says $169. The steady rate that really gets you there is 28.5%, the geometric mean. {link}"
---
## The question

When a formula says "the mean", which mean? The one from the model, or the one from my data? And why does averaging returns go wrong?

## Try it

::scene two-averages

## What just happened

**Two means that are easy to mix up:**

| | built from | changes when I collect new data? |
|---|---|---|
| theoretical mean $E[Y]$ | every possible value × its chance | no, it's fixed |
| observed mean $\bar y$ | the numbers I actually saw | yes, every time |

Formulas that use data use $\bar y$. It's our best guess for the unknown $E[Y]$.

> [!question] My question
> *"But in our equation we are using the observed mean, not theoretical one."*

**Two ways to average growth:**

\$100 → +10% → +50% → \$165. The plain (**arithmetic**) average of 10% and 50% is 30%, but +30% twice gives \$169. Too much, because growth **multiplies**. The right steady rate multiplies the same way:

$$
\text{geometric mean} = \sqrt{1.10 \times 1.50} - 1 \approx 28.5\%
$$
