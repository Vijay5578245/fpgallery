---
title: "Standard Error and Margin of Error"
summary: "SE is the size of a typical miss. Widen a net to 1.96 SE and it catches 95% of polls."
tags: [standard error, margin of error, polls]
tweet: "Standard error = the size of a typical miss across all the polls you could run. Margin of error = the net width (1.96 SE) that catches 95% of them. Your poll's actual error: unknown. {link}"
---
## The question

A poll says "52%, margin of error ±4.9 points". What are those numbers about?

## Try it

::scene se-margin

## What just happened

Three things that are easy to mix up:

| | what it is | do we know it? |
|---|---|---|
| **actual error** | how far *our* poll is from the truth | no, never |
| **standard error** | the size of a *typical* miss across all polls we could run | yes, estimated |
| **margin of error** | the net width that catches 95% of polls: $1.96 \times SE$ | yes |

For a share $p$ from $n$ people:

$$
SE = \sqrt{\frac{p(1-p)}{n}} = \sqrt{\frac{0.52 \times 0.48}{400}} \approx 0.025
$$

so the margin of error is about $1.96 \times 2.5 \approx 4.9$ points.
