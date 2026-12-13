"""Gallery figures, drawn with matplotlib.

Each figure is a function named after its concept's slug (dashes become
underscores), decorated with @figure; a concept shows the figure with its slug.

PNGs are cached under backend/.cache/figures/<version>/, where the version is a
hash of this file and the matplotlib version: change any figure (or the shared
style) and every figure is redrawn on its next request, with nothing to clear.
"""

from __future__ import annotations

import hashlib
import os
import shutil
import tempfile
import threading
from collections.abc import Callable
from functools import cache
from pathlib import Path

import matplotlib

matplotlib.use("Agg")  # no GUI backend on a server

import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
from matplotlib.figure import Figure  # noqa: E402
from mpl_toolkits.mplot3d.art3d import Poly3DCollection  # noqa: E402
from scipy import stats  # noqa: E402

DPI = 200

# One look for every figure, so the gallery reads as one set: white paper,
# near-black ink, grey for supporting marks, and the space's accent for the
# one thing the figure is about. The text on the page carries the words, so
# figures keep labels to a minimum.
PAPER = "#ffffff"
INK = "#1d1d1f"
GREY = "#86868b"
SOFT = "#d2d2d7"
BLUE = "#1f3fae"  # Inference accent (frontend lib/gallery/config.ts)
TEAL = "#0f766e"  # Relationships accent
PURPLE = "#6b4fbb"  # Foundations accent
AMBER = "#d97706"  # the unknown truth (frontend lib/scenes/palette.ts)
WARM = "#c2410c"  # the "negative" side, used sparingly
ROSE = "#e11d48"  # error (frontend palette)
SIZE = (5, 4)  # every card has the same 5:4 shape

matplotlib.rcParams.update(
    {
        "font.family": ["Inter", "Helvetica Neue", "Arial", "DejaVu Sans"],
        "font.size": 11,
        "text.color": GREY,
        "axes.labelcolor": GREY,
        "legend.labelcolor": GREY,
    }
)


def _canvas(rows: int = 1, cols: int = 1) -> tuple[Figure, np.ndarray]:
    fig, axes = plt.subplots(rows, cols, figsize=SIZE, dpi=DPI, squeeze=False)
    fig.patch.set_facecolor(PAPER)
    for ax in axes.flat:
        ax.set_facecolor(PAPER)
        for side in ax.spines.values():
            side.set_visible(False)
        ax.tick_params(length=0)
        ax.set_xticks([])
        ax.set_yticks([])
    fig.subplots_adjust(0.07, 0.08, 0.93, 0.92)
    return fig, axes


def _ax() -> tuple[Figure, plt.Axes]:
    """A canvas with one axes."""
    fig, axes = _canvas()
    return fig, axes[0, 0]


# Every figure registers itself under its concept's slug (the function name with dashes).
FIGURES: dict[str, Callable[[], Figure]] = {}


def figure(make: Callable[[], Figure]) -> Callable[[], Figure]:
    FIGURES[make.__name__.replace("_", "-")] = make
    return make


@figure
def expected_value() -> Figure:
    """A distribution balancing on its mean like a seesaw."""
    fig, axes = _canvas()
    ax = axes[0, 0]
    x = np.arange(0, 11)
    p = stats.binom.pmf(x, 10, 0.35)
    mu = (x * p).sum()
    ax.bar(x, p, width=0.7, color=SOFT, bottom=0.02)
    ax.plot([-0.6, 10.6], [0.02, 0.02], color=INK, lw=1.6, solid_capstyle="round")
    ax.fill([mu - 0.42, mu + 0.42, mu], [-0.035, -0.035, 0.018], color=BLUE)
    ax.annotate("E[X]", (mu, -0.035), (mu, -0.075), ha="center", color=BLUE, fontsize=12)
    ax.set_ylim(-0.095, p.max() + 0.05)
    return fig


@figure
def law_of_large_numbers() -> Figure:
    """Running means of die rolls collapsing onto 3.5."""
    fig, axes = _canvas()
    ax = axes[0, 0]
    rng = np.random.default_rng(7)
    n = np.arange(1, 2001)
    for _ in range(14):
        rolls = rng.integers(1, 7, size=n.size)
        ax.plot(n, np.cumsum(rolls) / n, color=GREY, alpha=0.45, lw=0.9)
    ax.axhline(3.5, color=BLUE, lw=1.8)
    ax.set_xscale("log")
    ax.set_xticks([], minor=True)  # a log scale brings its ticks back
    ax.set_xticks([])
    ax.set_xlim(1, 2000)
    ax.set_ylim(1, 6)
    ax.text(2000, 3.62, "3.5", color=BLUE, fontsize=12, ha="right")
    return fig


@figure
def central_limit_theorem() -> Figure:
    """Means of skewed draws turning into a bell curve as n grows."""
    fig, axes = _canvas(1, 3)
    rng = np.random.default_rng(3)
    shades = (SOFT, "#8a9fd8", BLUE)  # grey → accent as n grows
    for ax, n, c in zip(axes.flat, (1, 5, 40), shades):
        means = rng.exponential(1.0, size=(20000, n)).mean(axis=1)
        ax.hist(means, bins=48, range=(0, 3), color=c, density=True)
        if n > 1:
            grid = np.linspace(0, 3, 300)
            pdf = stats.norm.pdf(grid, 1, 1 / np.sqrt(n))
            keep = pdf > 0.02 * pdf.max()  # skip the flat tails, which would trace the baseline
            ax.plot(grid[keep], pdf[keep], color=INK, lw=1.1)
        ax.set_title(f"n = {n}", color=GREY, fontsize=11, pad=6)
    fig.subplots_adjust(0.05, 0.06, 0.95, 0.88, wspace=0.12)
    return fig


@figure
def bessel_correction() -> Figure:
    """Dividing by n undershoots the true variance; n-1 lands on it."""
    fig, axes = _canvas()
    ax = axes[0, 0]
    rng = np.random.default_rng(11)
    ns = np.arange(2, 16)
    samples = [rng.normal(0, 1, size=(40000, n)) for n in ns]
    biased = [s.var(axis=1, ddof=0).mean() for s in samples]
    unbiased = [s.var(axis=1, ddof=1).mean() for s in samples]
    ax.axhline(1, color=SOFT, lw=1)
    ax.plot(ns, biased, "o-", color=GREY, lw=1.6, ms=4, label="divide by n")
    ax.plot(ns, unbiased, "o-", color=BLUE, lw=1.8, ms=4, label="divide by n − 1")
    ax.set_ylim(0.4, 1.12)
    ax.legend(frameon=False, loc="lower right", fontsize=10)
    ax.text(2, 1.055, "true σ² = 1", fontsize=10)
    return fig


@figure
def covariance() -> Figure:
    """Covariance as the average signed area of rectangles to the mean."""
    fig, axes = _canvas()
    ax = axes[0, 0]
    rng = np.random.default_rng(5)
    x = rng.normal(0, 1, 26)
    y = 0.6 * x + rng.normal(0, 0.7, 26)
    mx, my = x.mean(), y.mean()
    for xi, yi in zip(x, y):
        sign = (xi - mx) * (yi - my)
        ax.add_patch(
            plt.Rectangle(
                (min(xi, mx), min(yi, my)), abs(xi - mx), abs(yi - my),
                color=TEAL if sign > 0 else WARM, alpha=0.12, lw=0,
            )
        )
    ax.scatter(x, y, color=INK, s=12, zorder=3, linewidths=0)
    ax.axvline(mx, color=GREY, lw=0.8)
    ax.axhline(my, color=GREY, lw=0.8)
    ax.margins(0.08)
    return fig


@figure
def bayes_theorem() -> Figure:
    """Prior times likelihood, renormalised, gives the posterior."""
    fig, axes = _canvas()
    ax = axes[0, 0]
    t = np.linspace(0, 1, 400)
    prior = stats.beta.pdf(t, 2, 2)
    heads, flips = 7, 10
    like = stats.binom.pmf(heads, flips, t)
    like = like / np.trapezoid(like, t)
    post = stats.beta.pdf(t, 2 + heads, 2 + flips - heads)
    for curve, c, fill, name in (
        (prior, GREY, 0.0, "prior"),
        (like, "#8a9fd8", 0.0, "likelihood"),
        (post, BLUE, 0.12, "posterior"),
    ):
        if fill:
            ax.fill_between(t, curve, color=c, alpha=fill, lw=0)
        ax.plot(t, curve, color=c, lw=1.8, label=name)
    ax.legend(frameon=False, fontsize=10, loc="upper left")
    return fig


@figure
def bayes_as_filtering() -> Figure:
    """Pretend factories: the faded crowd is the prior, the survivors the posterior."""
    fig, axes = _canvas()
    ax = axes[0, 0]
    rng = np.random.default_rng(7)
    pi = rng.uniform(0, 1, 3000)
    y = rng.binomial(13, pi)
    bins = np.linspace(0, 1, 31)
    ax.hist(pi, bins=bins, color=SOFT, lw=0)
    ax.hist(pi[y == 1], bins=bins, color=BLUE, lw=0)
    t = np.linspace(0.001, 0.999, 300)
    n_match = (y == 1).sum()
    ax.plot(t, stats.beta.pdf(t, 2, 13) * n_match / 30, color=BLUE, lw=1.8)
    ax.set_xlim(0, 1)
    return fig


@figure
def leverage_seesaw() -> Figure:
    """Lift the end dot: the line tips around the balance point."""
    fig, axes = _canvas()
    ax = axes[0, 0]
    x = np.array([0.0, 1.0, 2.0])
    base = np.array([1.0, 1.5, 2.0])
    lifted = base + np.array([0, 0, 1.0])
    xs = np.array([-0.4, 2.4])
    b1, b0 = np.polyfit(x, lifted, 1)
    ax.plot(xs, 1 + 0.5 * xs, color=GREY, lw=1.4, ls=(0, (4, 4)))
    ax.plot(xs, b0 + b1 * xs, color=TEAL, lw=2.6, solid_capstyle="round")
    fit_before = 1 + 0.5 * x
    fit_after = b0 + b1 * x
    for xi, a, b in zip(x, fit_before, fit_after):
        ax.annotate("", xy=(xi + 0.12, b), xytext=(xi + 0.12, a),
                    arrowprops=dict(arrowstyle="-|>", color=TEAL, lw=1.4, shrinkA=0, shrinkB=0))
    ax.scatter([2], [2], s=40, facecolors="none", edgecolors=GREY, linewidths=1.2, zorder=3)
    ax.scatter(x, lifted, color=INK, s=46, zorder=4, linewidths=0)
    ax.fill([0.9, 1.0, 1.1], [-0.25, -0.05, -0.25], color=SOFT, lw=0)
    ax.set_xlim(-0.5, 2.5)
    ax.set_ylim(-0.35, 3.4)
    return fig


@figure
def joint_and_conditional() -> Figure:
    """Conditional slices weighted by a prior, in a simple oblique 3D view."""
    fig = plt.figure(figsize=SIZE, dpi=DPI)
    fig.patch.set_facecolor(PAPER)
    ax = fig.add_subplot(projection="3d", computed_zorder=False)
    ax.set_facecolor(PAPER)
    ax.set_axis_off()
    ys = np.arange(11)
    for p in np.linspace(0.05, 0.95, 12):
        w = stats.beta.pdf(p, 2, 5)
        h = stats.binom.pmf(ys, 10, p) * w
        verts = [(p, 0, 0), *[(p, yy, hh) for yy, hh in zip(ys, h)], (p, 10, 0)]
        xs_, ys_, zs_ = zip(*verts)
        ax.plot(xs_, ys_, zs_, color=PURPLE, lw=1.3)
        ax.add_collection3d(
            Poly3DCollection([verts], facecolors=PURPLE, alpha=0.12, linewidths=0)
        )
    t = np.linspace(0.02, 0.98, 100)
    ax.plot(t, np.full_like(t, 10.0), stats.beta.pdf(t, 2, 5) * 0.28, color=AMBER, lw=2.0)
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 10)
    ax.set_zlim(0, 0.7)
    ax.view_init(elev=20, azim=-62)
    ax.set_box_aspect((1.4, 1.1, 0.75), zoom=1.12)
    fig.subplots_adjust(0, 0, 1, 1)
    return fig


# ---- Foundations ---------------------------------------------------------------

@figure
def seen_vs_not_yet_seen() -> Figure:
    """Grey maybes under a bell; one frozen black value."""
    fig, ax = _ax()
    x = np.linspace(1.5, 10.5, 300)
    y = stats.norm.pdf(x, 6, 1.2)
    ax.fill_between(x, y, color=SOFT, alpha=0.5, lw=0)
    ax.plot(x, y, color=GREY, lw=1.4)
    rng = np.random.default_rng(3)
    ghosts = rng.normal(6, 1.2, 14)
    ax.scatter(ghosts, np.full_like(ghosts, -0.03), s=60, color=SOFT, zorder=3, linewidths=0)
    ax.scatter([6.9], [-0.03], s=120, color=INK, zorder=4)
    ax.text(6.9, -0.085, "y", ha="center", color=INK, fontsize=15, style="italic")
    ax.set_ylim(-0.11, 0.36)
    return fig


@figure
def height_vs_area() -> Figure:
    """A Beta hump full of sand; the chance is the slice of sand, not the height."""
    fig, ax = _ax()
    x = np.linspace(0, 1, 300)
    y = stats.beta.pdf(x, 3, 5)
    ax.fill_between(x, y, color=AMBER, alpha=0.18, lw=0)
    m = (x > 0.45) & (x < 0.65)
    ax.fill_between(x[m], y[m], color=PURPLE, alpha=0.45, lw=0)
    ax.plot(x, y, color=PURPLE, lw=2.4)
    ax.axhline(0, color=SOFT, lw=1.2)
    ax.set_ylim(-0.1, 2.6)
    return fig


@figure
def stretching_a_distribution() -> Figure:
    """A stretched chi-square (2·χ²₂) against χ²₄: same middle, different spread."""
    fig, ax = _ax()
    x = np.linspace(0.01, 18, 400)
    ax.plot(x, stats.chi2.pdf(x / 2, 2) / 2, color=PURPLE, lw=2.6)
    ax.plot(x, stats.chi2.pdf(x, 4), color=AMBER, lw=2, ls=(0, (5, 4)))
    ax.axvline(4, color=SOFT, lw=1, ls=(0, (2, 3)))
    ax.axhline(0, color=SOFT, lw=1.2)
    ax.set_ylim(-0.01, 0.27)
    return fig


@figure
def adding_random_variables() -> Figure:
    """The 36 dice pairs piled up by their total."""
    fig, ax = _ax()
    for s in range(2, 13):
        n = 6 - abs(s - 7)
        for k in range(n):
            shade = 0.25 + 0.6 * (s - 2) / 10
            ax.add_patch(plt.Rectangle((s - 0.38, k * 1.1), 0.76, 0.9, color=INK, alpha=shade, lw=0))
    ax.add_patch(plt.Rectangle((7 - 0.38, 0), 0.76, 6 * 1.1 - 0.2, fill=False, ec=PURPLE, lw=2))
    ax.axhline(-0.2, color=SOFT, lw=1.2)
    ax.set_xlim(1, 13)
    ax.set_ylim(-0.6, 7.2)
    return fig


@figure
def two_kinds_of_average() -> Figure:
    """+10% then +50% (ink) vs. a steady +30% (rose) and the geometric 28.5% (purple)."""
    fig, ax = _ax()
    t = np.linspace(0, 2, 200)
    real = np.where(t <= 1, 100 * (1 + 0.1 * t), 110 * (1 + 0.5 * (t - 1)))
    ax.plot(t, 100 * 1.3 ** t, color=ROSE, lw=2, ls=(0, (5, 4)))
    ax.plot(t, 100 * np.sqrt(1.65) ** t, color=PURPLE, lw=2.4)
    ax.plot(t, real, color=INK, lw=2.4)
    ax.scatter([2, 2], [165, 169], color=[INK, ROSE], s=30, zorder=4)
    ax.set_ylim(92, 175)
    return fig


@figure
def waiting_and_streaks() -> Figure:
    """A shrinking crowd: survivors after each tick, against 0.9^t."""
    fig, ax = _ax()
    rng = np.random.default_rng(4)
    alive = 100
    hist = [alive]
    for _ in range(30):
        alive -= rng.binomial(alive, 0.1)
        hist.append(alive)
    t = np.arange(31)
    ax.plot(t, 100 * 0.9 ** t, color=PURPLE, lw=2, ls=(0, (5, 4)))
    ax.plot(t, hist, color=INK, lw=2)
    ax.scatter(t, hist, color=INK, s=12, zorder=3)
    ax.axhline(0, color=SOFT, lw=1.2)
    ax.set_ylim(-5, 108)
    return fig


@figure
def distribution_family() -> Figure:
    """Binomial bars melting into the Poisson outline."""
    fig, ax = _ax()
    k = np.arange(0, 12)
    ax.bar(k, stats.binom.pmf(k, 40, 3 / 40), width=0.7, color=PURPLE, alpha=0.75)
    ax.step(np.r_[k - 0.5, 11.5], np.r_[stats.poisson.pmf(k, 3), 0], where="post", color=AMBER, lw=2)
    ax.axhline(0, color=SOFT, lw=1.2)
    ax.set_ylim(-0.01, 0.27)
    return fig


@figure
def taylor_series() -> Figure:
    """e^x and its copies from 0: height, tilt, bend, …"""
    fig, ax = _ax()
    x = np.linspace(-3, 3, 300)
    ax.plot(x, np.exp(x), color=INK, lw=2.6)
    approx = np.zeros_like(x)
    for n in range(4):
        approx = approx + x ** n / np.prod(np.arange(1, n + 1))
        ax.plot(x, approx, color=PURPLE, lw=1.6, alpha=0.35 + 0.2 * n)
    ax.scatter([0], [1], color=AMBER, s=60, zorder=4)
    ax.set_ylim(-1.5, 9)
    return fig


@figure
def limits_that_sneak_up() -> Figure:
    """(1 + 1/n)^n creeping up to e."""
    fig, ax = _ax()
    n = np.arange(1, 61)
    ax.axhline(np.e, color=AMBER, lw=1.6, ls=(0, (5, 4)))
    ax.plot(n, (1 + 1 / n) ** n, color=PURPLE, lw=1.6)
    ax.scatter(n, (1 + 1 / n) ** n, color=PURPLE, s=14, zorder=3)
    ax.set_ylim(1.9, 2.82)
    return fig


@figure
def moment_generating_function() -> Figure:
    """The tug-of-war: e^(−x) pulling down, e^(tx) lifting up, their product's area."""
    fig, ax = _ax()
    x = np.linspace(0, 8, 300)
    prod = np.exp(-0.6 * x)
    ax.fill_between(x, prod, color=PURPLE, alpha=0.18, lw=0)
    ax.plot(x, np.exp(-x), color=GREY, lw=1.6, ls=(0, (4, 4)))
    ax.plot(x, np.exp(0.4 * x), color=AMBER, lw=1.6, ls=(0, (4, 4)))
    ax.plot(x, prod, color=PURPLE, lw=2.4)
    ax.axhline(0, color=SOFT, lw=1.2)
    ax.set_ylim(-0.05, 1.6)
    return fig


@figure
def surfaces_and_derivatives() -> Figure:
    """A hill with one frozen-y slice and its slope arrow."""
    fig = plt.figure(figsize=SIZE, dpi=DPI)
    fig.patch.set_facecolor(PAPER)
    ax = fig.add_subplot(projection="3d")
    ax.set_facecolor(PAPER)
    g = np.linspace(-2, 2, 40)
    X, Y = np.meshgrid(g, g)
    Z = 1.7 * np.exp(-(X ** 2 + Y ** 2) / 2)
    ax.plot_surface(X, Y, Z, color="#e6e0f5", edgecolor=PURPLE, linewidth=0.15, alpha=0.9, rstride=2, cstride=2)
    y0 = 0.6
    ax.plot(g, np.full_like(g, y0), 1.7 * np.exp(-(g ** 2 + y0 ** 2) / 2) + 0.02, color=PURPLE, lw=2.4)
    x0 = -0.9
    z0 = 1.7 * np.exp(-(x0 ** 2 + y0 ** 2) / 2)
    ax.scatter([x0], [y0], [z0 + 0.03], color=INK, s=24)
    ax.set_axis_off()
    ax.view_init(elev=26, azim=-58)
    ax.set_box_aspect((1, 1, 0.55), zoom=1.25)
    fig.subplots_adjust(0, 0, 1, 1)
    return fig


@figure
def matrices_for_regression() -> Figure:
    """A deviation × deviation grid: mirrored cells, variances on the diagonal."""
    fig, ax = _ax()
    d = np.array([1.5, -0.5, 2.0])
    M = np.outer(d, d)
    for i in range(3):
        for j in range(3):
            colour = AMBER if i == j else PURPLE
            a = 0.18 + 0.5 * abs(M[i, j]) / np.abs(M).max()
            ax.add_patch(plt.Rectangle((j, 2 - i), 0.9, 0.9, color=colour, alpha=a, lw=0))
            ax.text(j + 0.45, 2 - i + 0.45, f"{M[i, j]:g}", ha="center", va="center", color=INK, fontsize=13)
    ax.set_xlim(-0.4, 3.3)
    ax.set_ylim(-0.4, 3.3)
    ax.set_aspect("equal")
    return fig


# ---- Inference -----------------------------------------------------------------


@figure
def likelihood() -> Figure:
    """Coins' bars at y = 7 lifted out into the likelihood curve."""
    fig, ax = _ax()
    p = np.linspace(0.001, 0.999, 300)
    L = stats.binom.pmf(7, 10, p)
    ax.fill_between(p, L, color=BLUE, alpha=0.12, lw=0)
    ax.plot(p, L, color=BLUE, lw=2.6)
    coins = np.arange(0.2, 0.81, 0.1)
    ax.scatter(coins, stats.binom.pmf(7, 10, coins), color=INK, s=34, zorder=4)
    ax.axvline(0.7, color=AMBER, lw=1.4, ls=(0, (3, 4)))
    ax.axhline(0, color=SOFT, lw=1.2)
    ax.set_ylim(-0.01, 0.31)
    return fig


@figure
def maximum_likelihood() -> Figure:
    """The Poisson likelihood for counts 2, 0, 1 with its flat top at λ = 1."""
    fig, ax = _ax()
    lam = np.linspace(0.02, 4, 300)
    L = np.prod([stats.poisson.pmf(y, lam) for y in (2, 0, 1)], axis=0)
    ax.fill_between(lam, L, color=BLUE, alpha=0.12, lw=0)
    ax.plot(lam, L, color=BLUE, lw=2.6)
    top = L.max()
    ax.plot([0.45, 1.55], [top, top], color=AMBER, lw=2)
    ax.scatter([1], [top], color=INK, s=40, zorder=4)
    ax.axhline(0, color=SOFT, lw=1.2)
    ax.set_ylim(-0.001, top * 1.25)
    return fig


@figure
def information() -> Figure:
    """A flat hill (few data) and a sharp hill (many data), same top."""
    fig, ax = _ax()
    p = np.linspace(0.01, 0.8, 300)
    for n, c, lw in ((10, GREY, 1.8), (200, BLUE, 2.6)):
        y = 0.3 * n
        ll = y * np.log(p) + (n - y) * np.log(1 - p) - (y * np.log(0.3) + (n - y) * np.log(0.7))
        ax.plot(p, np.where(ll < -4, np.nan, ll), color=c, lw=lw)
    ax.axvline(0.3, color=AMBER, lw=1.2, ls=(0, (3, 4)))
    ax.set_ylim(-4.2, 0.4)
    return fig


@figure
def unbiased_but_unlucky() -> Figure:
    """Reports from 13 inspections: 0%, 7.7%, 15.4%… around a true 5%."""
    fig, ax = _ax()
    k = np.arange(0, 4)
    ax.bar(k / 13, stats.binom.pmf(k, 13, 0.05), width=0.045, color=INK, alpha=0.75)
    ax.axvline(0.05, color=AMBER, lw=2)
    ax.axvline(0.05, ymax=0.55, color=BLUE, lw=2.4, ls=(0, (5, 4)))
    ax.axhline(0, color=SOFT, lw=1.2)
    ax.set_xlim(-0.04, 0.27)
    ax.set_ylim(-0.02, 0.6)
    return fig


@figure
def standard_error() -> Figure:
    """Poll results stacked around the truth, with a ±1.96 SE net."""
    fig, ax = _ax()
    rng = np.random.default_rng(400)
    se = np.sqrt(0.52 * 0.48 / 400)
    polls = 0.52 + rng.normal(0, se, 260)
    bins = np.round(polls / 0.004).astype(int)
    seen: dict[int, int] = {}
    for p, b in zip(polls, bins):
        h = seen.get(b, 0)
        seen[b] = h + 1
        ax.scatter(b * 0.004, h, s=9, color=WARM if abs(p - 0.52) > 1.96 * se else INK, linewidths=0)
    ax.axvspan(0.52 - 1.96 * se, 0.52 + 1.96 * se, color=BLUE, alpha=0.08, lw=0)
    ax.axvline(0.52, color=AMBER, lw=2)
    ax.set_xlim(0.44, 0.60)
    ax.set_ylim(-1.5, max(seen.values()) + 3)
    return fig


@figure
def confidence_intervals() -> Figure:
    """Nets thrown around a fixed truth; the misses in warm."""
    fig, ax = _ax()
    rng = np.random.default_rng(7)
    half = 1.96 * 2 / np.sqrt(10)
    for i in range(22):
        m = 10 + rng.normal(0, 2 / np.sqrt(10))
        miss = abs(m - 10) > half
        ax.plot([m - half, m + half], [i, i], color=WARM if miss else BLUE, lw=2.2, solid_capstyle="round")
        ax.scatter([m], [i], color=INK, s=8, zorder=3)
    ax.axvline(10, color=AMBER, lw=2)
    ax.set_xlim(7.5, 12.5)
    ax.set_ylim(-1, 22)
    return fig


@figure
def t_distribution() -> Figure:
    """t with 3 degrees of freedom: fatter tails than the Normal."""
    fig, ax = _ax()
    x = np.linspace(-5, 5, 400)
    ax.fill_between(x, stats.t.pdf(x, 3), color=BLUE, alpha=0.12, lw=0)
    ax.plot(x, stats.norm.pdf(x), color=GREY, lw=1.8, ls=(0, (5, 4)))
    ax.plot(x, stats.t.pdf(x, 3), color=BLUE, lw=2.6)
    ax.axhline(0, color=SOFT, lw=1.2)
    ax.set_ylim(-0.01, 0.43)
    return fig


@figure
def credible_vs_confidence() -> Figure:
    """Left: moving nets around a fixed truth. Right: one posterior, 95% shaded."""
    fig, axes = _canvas(1, 2)
    left, right = axes[0, 0], axes[0, 1]
    rng = np.random.default_rng(5)
    for i in range(12):
        p = rng.binomial(30, 0.25) / 30
        h = 1.96 * np.sqrt(max(p * (1 - p), 0.01) / 30)
        left.plot([p - h, p + h], [i, i], color=WARM if abs(p - 0.25) > h else BLUE, lw=2, solid_capstyle="round")
    left.axvline(0.25, color=AMBER, lw=2)
    left.set_xlim(0, 0.6)
    x = np.linspace(0.001, 0.6, 300)
    y = stats.beta.pdf(x, 9, 23)
    lo, hi = stats.beta.ppf([0.025, 0.975], 9, 23)
    m = (x > lo) & (x < hi)
    right.fill_between(x[m], y[m], color=BLUE, alpha=0.3, lw=0)
    right.plot(x, y, color=BLUE, lw=2.4)
    right.axhline(0, color=SOFT, lw=1.2)
    return fig


@figure
def p_values() -> Figure:
    """The α fence (warm) and the p-value tail from T_obs (blue)."""
    fig, ax = _ax()
    x = np.linspace(-4, 4, 400)
    y = stats.norm.pdf(x)
    ax.fill_between(x, y, where=x > 1.645, color=WARM, alpha=0.25, lw=0)
    ax.fill_between(x, y, where=x > 1.2, color=BLUE, alpha=0.35, lw=0)
    ax.plot(x, y, color=INK, lw=2)
    ax.axvline(1.645, ymax=0.7, color=WARM, lw=1.8, ls=(0, (4, 3)))
    ax.scatter([1.2], [-0.02], color=INK, s=60, zorder=4)
    ax.axhline(0, color=SOFT, lw=1.2)
    ax.set_ylim(-0.05, 0.43)
    return fig


@figure
def type_errors_and_power() -> Figure:
    """H0 and Ha curves, one cutoff: α in warm, power in blue."""
    fig, ax = _ax()
    sd = 0.1083
    x = np.linspace(-0.1, 0.9, 400)
    cut = 0.23 + 1.645 * sd
    h0 = stats.norm.pdf(x, 0.23, sd)
    ha = stats.norm.pdf(x, 0.40, sd)
    ax.fill_between(x, ha, where=x > cut, color=BLUE, alpha=0.3, lw=0)
    ax.fill_between(x, h0, where=x > cut, color=WARM, alpha=0.45, lw=0)
    ax.plot(x, h0, color=GREY, lw=2)
    ax.plot(x, ha, color=BLUE, lw=2.4)
    ax.axvline(cut, color=INK, lw=1.8)
    ax.axhline(0, color=SOFT, lw=1.2)
    ax.set_ylim(-0.1, 4.2)
    return fig


@figure
def gap_vs_rate() -> Figure:
    """Raise λ: the total gap slides left (top), the rate slides right (bottom)."""
    fig, axes = _canvas(2, 1)
    top, bot = axes[0, 0], axes[1, 0]
    s = np.linspace(0.1, 100, 400)
    r = np.linspace(0.02, 0.9, 400)
    for lam, c, ls in ((0.23, GREY, (0, (5, 4))), (0.40, BLUE, "-")):
        top.plot(s, stats.gamma.pdf(s, 10, scale=1 / lam), color=c, lw=2.2, ls=ls)
        bot.plot(r, stats.gamma.pdf(10 / r, 10, scale=1 / lam) * 10 / r ** 2, color=AMBER if c == BLUE else c, lw=2.2, ls=ls)
    for a in (top, bot):
        a.axhline(0, color=SOFT, lw=1.2)
    return fig


@figure
def neyman_pearson() -> Figure:
    """Outcomes under H0; the best-scoring ones (9, 10 heads) go in the reject bucket."""
    fig, ax = _ax()
    k = np.arange(11)
    p0 = stats.binom.pmf(k, 10, 0.5)
    colours = [WARM if x >= 9 else SOFT for x in k]
    ax.bar(k, p0, width=0.7, color=colours)
    ax.bar([9, 10], p0[9:] + 0.006, width=0.7, color=WARM)
    ax.plot([8.4, 8.6, 10.4, 10.6], [0.09, 0.02, 0.02, 0.09], color=INK, lw=1.8)
    ax.axhline(0, color=SOFT, lw=1.2)
    ax.set_ylim(-0.01, 0.27)
    return fig


@figure
def wilks_wald_score() -> Figure:
    """The log-likelihood drop from the peak to π₀; W = 2 × the drop."""
    fig, ax = _ax()
    p = np.linspace(0.03, 0.6, 300)
    n, y = 30, 6
    ll = y * np.log(p) + (n - y) * np.log(1 - p) - (y * np.log(0.2) + (n - y) * np.log(0.8))
    par = -0.5 * (p - 0.2) ** 2 / (0.2 * 0.8 / n)
    ax.plot(p, np.where(par < -6, np.nan, par), color=AMBER, lw=1.6, ls=(0, (5, 4)))
    ax.plot(p, np.where(ll < -6, np.nan, ll), color=BLUE, lw=2.6)
    d = 6 * np.log(0.35 / 0.2) + 24 * np.log(0.65 / 0.8)
    ax.plot([0.35, 0.35], [0, d], color=WARM, lw=3)
    ax.plot([0.2, 0.35], [0, 0], color=SOFT, lw=1.2, ls=(0, (3, 3)))
    ax.set_ylim(-6.3, 0.5)
    return fig


# ---- Relationships -------------------------------------------------------------

_RX = np.array([1, 2, 3, 4.5, 5.5, 6.5, 8, 9])
_RY = 2 + 0.6 * _RX + np.random.default_rng(306).normal(0, 1.1, _RX.size)


def _fit(x: np.ndarray, y: np.ndarray) -> tuple[float, float]:
    b1 = float(np.sum((x - x.mean()) * (y - y.mean())) / np.sum((x - x.mean()) ** 2))
    return float(y.mean() - b1 * x.mean()), b1


@figure
def least_squares() -> Figure:
    """Each miss drawn as a square; the best line makes the smallest pile."""
    fig, ax = _ax()
    b0, b1 = _fit(_RX, _RY)
    for x, y in zip(_RX, _RY):
        yh = b0 + b1 * x
        s = abs(y - yh)
        ax.add_patch(matplotlib.patches.Rectangle((x, min(y, yh)), s, s, facecolor=WARM, alpha=0.14, edgecolor=WARM, lw=1))
    xs = np.array([0, 10])
    ax.plot(xs, b0 + b1 * xs, color=TEAL, lw=2.6)
    ax.scatter(_RX, _RY, color=INK, s=30, zorder=4)
    ax.set_xlim(0, 10.5)
    ax.set_ylim(0, 10)
    ax.set_aspect("equal")
    return fig


@figure
def line_is_random() -> Figure:
    """Same x's, new wobbles: a fan of fitted lines around the true one."""
    fig, ax = _ax()
    rng = np.random.default_rng(22)
    x = np.arange(1, 10)
    xs = np.array([0, 10])
    for _ in range(60):
        b0, b1 = _fit(x, 1.5 + 0.6 * x + rng.normal(0, 1.2, x.size))
        ax.plot(xs, b0 + b1 * xs, color=GREY, lw=1, alpha=0.25)
    y = 1.5 + 0.6 * x + rng.normal(0, 1.2, x.size)
    b0, b1 = _fit(x, y)
    ax.plot(xs, 1.5 + 0.6 * xs, color=AMBER, lw=2, ls=(0, (5, 4)))
    ax.plot(xs, b0 + b1 * xs, color=TEAL, lw=2.6)
    ax.scatter(x, y, color=INK, s=26, zorder=4)
    ax.set_ylim(-1, 9)
    return fig


@figure
def error_vs_residual() -> Figure:
    """Dashed misses from the true line, solid misses from the fitted line."""
    fig, ax = _ax()
    rng = np.random.default_rng(9)
    x = np.array([1, 2, 3.5, 4.5, 6, 7, 8.5, 9.5])
    y = 2 + 0.55 * x + rng.normal(0, 1.1, x.size)
    b0, b1 = _fit(x, y)
    xs = np.array([0, 10.5])
    ax.plot(xs, 2 + 0.55 * xs, color=AMBER, lw=2, ls=(0, (5, 4)))
    ax.plot(xs, b0 + b1 * xs, color=TEAL, lw=2.6)
    for xi, yi in zip(x, y):
        ax.plot([xi - 0.08] * 2, [2 + 0.55 * xi, yi], color=WARM, lw=1.6, ls=(0, (3, 2)), alpha=0.6)
        ax.plot([xi + 0.08] * 2, [b0 + b1 * xi, yi], color=WARM, lw=2.2)
    ax.scatter(x, y, color=INK, s=28, zorder=4)
    return fig


@figure
def ci_vs_pi() -> Figure:
    """A thin confidence band inside a wide prediction band."""
    fig, ax = _ax()
    rng = np.random.default_rng(406)
    x = rng.uniform(0.5, 9.5, 12)
    y = 2 + 0.6 * x + rng.normal(0, 1.2, x.size)
    b0, b1 = _fit(x, y)
    n = x.size
    s = np.sqrt(np.sum((y - b0 - b1 * x) ** 2) / (n - 2))
    t = stats.t.ppf(0.975, n - 2)
    sxx = np.sum((x - x.mean()) ** 2)
    xs = np.linspace(0, 10, 200)
    yh = b0 + b1 * xs
    ci = t * s * np.sqrt(1 / n + (xs - x.mean()) ** 2 / sxx)
    pi = t * s * np.sqrt(1 + 1 / n + (xs - x.mean()) ** 2 / sxx)
    ax.fill_between(xs, yh - pi, yh + pi, color=TEAL, alpha=0.08, lw=0)
    ax.fill_between(xs, yh - ci, yh + ci, color=TEAL, alpha=0.28, lw=0)
    ax.plot(xs, yh, color=TEAL, lw=2.4)
    ax.scatter(x, y, color=INK, s=26, zorder=4)
    return fig


@figure
def f_test() -> Figure:
    """RSS of the small model vs. the big one; the dashed part is what the slope removed."""
    fig, ax = _ax()
    ax.bar([0], [8.8], width=0.6, color=SOFT)
    ax.bar([1], [1.333], width=0.6, color=WARM, alpha=0.5)
    ax.bar([1], [8.8 - 1.333], bottom=1.333, width=0.6, facecolor="none", edgecolor=TEAL, lw=2, ls=(0, (4, 3)))
    ax.bar([2.2], [0.444], width=0.6, color=GREY, alpha=0.6)
    ax.axhline(0, color=SOFT, lw=1.2)
    ax.set_xlim(-0.6, 2.8)
    ax.set_ylim(-0.3, 10)
    return fig


@figure
def dummy_variables() -> Figure:
    """Three species heights split into a shared floor plus a step each."""
    fig, ax = _ax()
    means = [3700, 3800, 5000]
    floor = np.mean(means)
    for i, m in enumerate(means):
        ax.bar(i, floor, width=0.6, color=SOFT)
        ax.bar(i, m - floor, bottom=floor, width=0.6, color=TEAL if m >= floor else WARM, alpha=0.55)
        ax.plot([i - 0.38, i + 0.38], [m, m], color=INK, lw=2.4)
    ax.axhline(floor, color=GREY, lw=1.2, ls=(0, (4, 3)))
    ax.set_ylim(0, 5600)
    ax.set_xlim(-0.6, 2.6)
    return fig


@figure
def vif_overlap() -> Figure:
    """Two overlapping circles; only the sliver of x_k is its own."""
    fig, ax = _ax()
    k = matplotlib.patches.Circle((-0.55, 0), 1, facecolor=TEAL, alpha=0.4, edgecolor=TEAL, lw=2)
    o = matplotlib.patches.Circle((0.55, 0), 1, facecolor=GREY, alpha=0.12, edgecolor=GREY, lw=2)
    ax.add_patch(k)
    ax.add_patch(o)
    shared = matplotlib.patches.Circle((-0.55, 0), 1, facecolor=GREY, alpha=0.5, lw=0)
    ax.add_patch(shared)
    shared.set_clip_path(o)
    ax.set_xlim(-1.8, 1.8)
    ax.set_ylim(-1.4, 1.4)
    ax.set_aspect("equal")
    return fig


# ---- Cache -----------------------------------------------------------------------

# pyplot keeps global state, and FastAPI runs sync endpoints on a thread pool:
# drawing two figures at once (the gallery asks for all of them on first load)
# must not interleave.
_draw_lock = threading.Lock()


@cache
def figures_version() -> str:
    """Changes whenever this file or matplotlib changes, so stale PNGs are never served."""
    digest = hashlib.sha256(Path(__file__).read_bytes())
    digest.update(matplotlib.__version__.encode())
    return digest.hexdigest()[:12]


def _cache_dir(root: Path) -> Path:
    version_dir = root / figures_version()
    if not version_dir.is_dir():
        version_dir.mkdir(parents=True, exist_ok=True)
        for old in root.iterdir():  # PNGs drawn by older code
            if old == version_dir:
                continue
            if old.is_dir():
                shutil.rmtree(old, ignore_errors=True)
            else:
                old.unlink(missing_ok=True)
    return version_dir


def figure_png(key: str, cache_root: Path) -> Path | None:
    """The cached PNG for `key`, drawn first if needed; None if there's no such figure."""
    make = FIGURES.get(key)
    if make is None:
        return None
    path = _cache_dir(cache_root) / f"{key}.png"
    if path.exists():
        return path
    with _draw_lock:
        if path.exists():  # drawn by another request while this one waited
            return path
        fig = make()
        # Write beside the target, then rename: a reader never sees half a file.
        fd, tmp = tempfile.mkstemp(dir=path.parent, suffix=".tmp")
        try:
            with os.fdopen(fd, "wb") as f:
                fig.savefig(f, facecolor=PAPER, format="png")
            os.replace(tmp, path)
        except BaseException:
            Path(tmp).unlink(missing_ok=True)
            raise
        finally:
            plt.close(fig)
    return path
