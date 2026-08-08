# Bilt Rewards — Option Comparison [https://biltcash.vercel.app/](https://biltcash.vercel.app/)

A small React app that compares the two Bilt Rewards Card earning options for a
single billing cycle, given your monthly rent and everyday card spend. Both
options are compared in **Bilt Points**, since Bilt Cash is not redeemable for
real cash and is assumed to be redeemed toward housing points.

## The two options

| Option | How you earn |
|---|---|
| **Housing-only** | A variable **0×–1.25×** multiplier on your rent, set by your *Everyday Spend Ratio* (everyday spend ÷ rent). A **250-point** floor applies when a housing payment is made. No Bilt Cash. |
| **Flexible Bilt Cash** | **4%** of everyday spend as Bilt Cash, redeemed toward housing points at **$3 → 100 points**, capped at **1 point per $1** of rent. Bilt Cash past the cap is excess that carries over. |

The key tradeoff: Flexible tends to win at low spend (4% beats the floor and the
low multiplier tiers), while Housing-only wins at high spend because it can reach
1.25× while Flexible is hard-capped at 1×. The chart shows the crossover.

## Getting started

```bash
npm install
npm run dev      # start the dev server (http://localhost:5173)
npm run build    # production build to dist/
npm run preview  # preview the production build
```

Requires Node 18+.

## How it's calculated

- **Housing-only:** `ratio = spend / rent` selects a tier
  (0× / 0.5× / 0.75× / 1× / 1.25×). `points = multiplier × rent`, floored at 250.
- **Flexible Bilt Cash:** `cash = 4% × spend`. Redeemed at $3 → 100 points
  (~33.33 pts per $1), capped at `rent` points (1 pt per $1). Bilt Cash beyond the
  cap is excess.

The pricing logic lives in [`src/calc.js`](src/calc.js) as pure functions, kept
separate from the UI so it's easy to verify against the offer terms.

## Inputs

- **Monthly rent** — the Bilt Housing Payment (default $5,000).
- **Monthly everyday spend** — capped at `rent + $1,000`, since both curves level
  out once spend reaches rent.

## Project structure

```
src/
  calc.js     Pure pricing logic for both options
  App.jsx     UI: inputs, result cards, and the comparison chart (Recharts)
  App.css     Component styles
  index.css   Theme tokens (light/dark) and base styles
  main.jsx    React entry point
```

## Tech

React + Vite, with [Recharts](https://recharts.org/) for the points-vs-spend
chart. The chart palette and light/dark theming follow a validated,
colorblind-safe color system.

## Disclaimer

Estimates for comparison only, based on the offer terms provided. Not financial
advice. Verify current terms with Bilt before making decisions.
