---
title: Covariance
summary: Draw a rectangle from each point to the mean point; covariance is the average signed area.
tags: [statistics, dependence]
tweet: "Covariance as geometry: from the mean point, draw a rectangle to each data point. Up-right/down-left rectangles count +, the others −. Average the areas: that's cov(X,Y). {link}"
---

## Picture first

Mark the mean point $(\bar x, \bar y)$. For each data point draw the rectangle with corners at the point and the mean. Its signed area is

$$(x_i - \bar x)(y_i - \bar y)$$

It is positive when the point is up-right or down-left of the mean, and negative otherwise.

## Then the formula

Average the signed areas:

$$\operatorname{cov}(X, Y) = E\big[(X - \mu_X)(Y - \mu_Y)\big]$$

If the points lie along an upward trend, most rectangles are positive. If $X$ and $Y$ are unrelated, positive and negative areas cancel.

Divide by the two standard deviations and the units cancel, giving correlation $\rho \in [-1, 1]$ (by Cauchy–Schwarz).
