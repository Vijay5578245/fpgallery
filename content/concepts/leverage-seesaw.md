---
title: Leverage, the Seesaw
summary: Lift one dot and the fitted line tips like a seesaw. Dots far from the middle tip it most.
tags: [regression, hat matrix, leverage, Cook's distance]
tweet: "Leverage is a seesaw. Three dots at x = 0, 1, 2. Lift the end one by 1 and the line moves +5/6 there, +1/3 in the middle, and −1/6 at the far end. Lift the middle one and nothing tips. {link}"
---

## The question

A line is fitted through some dots. If one dot were a bit wrong, how much would the line care?

## Try it

::scene leverage-seesaw

## What just happened

Think of the line as a **seesaw** balanced at the middle, $\bar x$.

- Push on an **end** and the seesaw tips: that end rises a lot, and the far end even goes down.
- Push right on the **balance point** and nothing tips. The whole board just rises a little.

So a dot's power to move the line depends only on **where it sits left-to-right** ($x$), not on its height. That power is called **leverage**. You can know it before you've seen a single $y$.

## The table

Lift each dot by 1 and write down how far the line moves at every spot. That table is the **hat matrix** $P$:

$$
P = \begin{bmatrix} \tfrac56 & \tfrac13 & -\tfrac16 \\ \tfrac13 & \tfrac13 & \tfrac13 \\ -\tfrac16 & \tfrac13 & \tfrac56 \end{bmatrix}
$$

- Column $j$: everything that happens when you lift dot $j$.
- The diagonal $p_{jj}$: how much dot $j$ moves the line **at its own spot**. That's its leverage.
- The leverages always add up to the number of things the line can adjust. Here that's height and tilt, so $\tfrac56 + \tfrac13 + \tfrac56 = 2$. If one dot takes a lot of pull, the others get less.

A dot counts as **high leverage** if it has more than twice its fair share: $p_{ii} > 2(p+1)/n$.

## Leverage is a rate, not a pull

Leverage says how hard a dot *could* pull. How hard it *does* pull also depends on how far it sits from where the other dots say it should be:

$$
\text{actual pull} = \underbrace{p_{ii}}_{\text{rate}} \times \underbrace{(y_i - \hat y_{i(i)})}_{\text{distance to the line made without it}}
$$

Same dot, same leverage $\tfrac56$: sitting on the line it pulls $0$, sitting 3 above it pulls $2.5$. **Cook's distance** adds up that pull over all the fitted values and compares it with ordinary noise. If $D_i \ge 1$, one dot is moving the fit as much as all the noise in the data.
