---
title: Bayes' Theorem
summary: Belief after evidence = belief before × how well each hypothesis predicted the evidence, rescaled.
tags: [probability, inference]
tweet: "Bayes from first principles: P(A and B) can be written two ways, P(A|B)P(B) = P(B|A)P(A). Solve for P(A|B) and you've got the whole of updating beliefs. {link}"
---

## One identity, two ways

The chance that both $H$ (a hypothesis) and $D$ (the data) happen can be written either way round:

$$P(H \cap D) = P(H \mid D)\,P(D) = P(D \mid H)\,P(H)$$

Solve for the thing we want:

$$P(H \mid D) = \frac{P(D \mid H)\,P(H)}{P(D)}$$

## Reading it

- $P(H)$, the **prior**: what you believed before.
- $P(D \mid H)$, the **likelihood**: how well $H$ predicted what you saw.
- $P(D)$: the same for every $H$, so it only rescales everything to sum to 1.

In the figure, $H$ is a coin's bias $\theta$. Start from a gentle prior centred on $0.5$, see 7 heads in 10 flips, and the posterior moves toward $0.7$. It stays wider than a single point because 10 flips is not much evidence.
