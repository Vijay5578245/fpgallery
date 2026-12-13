---
title: "Neyman–Pearson"
summary: "Sort outcomes by how much better Hₐ explains them; fill the reject bucket until α is spent."
tags: [Neyman–Pearson, most powerful test, likelihood ratio]
tweet: "Neyman–Pearson: score every outcome by L_a/L_0, drop the best ones into the reject bucket until your 5% budget is spent. Then the scores vanish and you're left with 'heads ≥ 9'. {link}"
---
## The question

Out of all tests with $\alpha = 0.05$, which one catches $H_a$ most often? And why does the constant $c$ disappear at the end?

## Try it

::scene neyman-bucket

## What just happened

1. **Score** every possible outcome by how much better $H_a$ explains it: $\frac{L_a(x)}{L_0(x)}$.
2. **Fill the bucket**: put outcomes into the rejection region from the best score down, until their total chance under $H_0$ reaches $\alpha$.

Each outcome you add "costs" its $H_0$ chance and "earns" its $H_a$ chance. Taking the best earners per unit of cost first gives the **most power** for the budget. That's the Neyman–Pearson lemma.

3. **The scores vanish.** Here the score grows with the number of heads, so "best scores" just means "most heads": reject when $X \ge 9$. To place that cutoff we only need $H_0$'s distribution of $X$.

> [!tip] My aha moments
> *"It's after neyman you do normal."*
>
> *"Once we have the formula and find s c doesn't matter anymore."*
>
> *"So it is not as intuitive, the better way is to use the pdf, and then make a new distribution, and then find its cdf, and then find threshold."*
