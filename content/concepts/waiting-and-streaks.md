---
title: "Waiting and Streaks"
summary: "Each tick, 10% of whoever is left gets called. Nobody is ever 'due'."
tags: [exponential, memoryless, independence]
tweet: "100 people wait; each tick 10% of whoever is left gets called. Fast at first, then slower: the exponential. And after 10 heads, the coin is still 50/50. {link}"
---
## The question

Why do waiting times drop off fast and then slowly? And after a long streak, isn't the other side "due"?

## Try it

::scene waiting-streaks

## What just happened

**The waiting room.** Each tick, everyone still waiting has the same 10% chance. Early on, 10% of a big crowd is a lot of people. Later, 10% of a small crowd is few. So the count falls like

$$
100 \times 0.9^t
$$

That's the **exponential** shape. And nobody's chance goes up the longer they've waited. It's 10% every tick, for everyone. That's called being **memoryless**.

**The streak.** A coin doesn't remember. Ten heads behind you are frozen in the past; the next flip is a fresh 50/50. The streak changes nothing about what comes next.

> [!warning] Common trap
> "It's been a long time, so it must happen soon." Only true if the chance actually grows with time. For memoryless things, it doesn't.
