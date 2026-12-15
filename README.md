# WoW Forever Raid Enchant Audit — Suppressed

Interactive raid enchant audit, sim-grounded DPS/HPS & gold cost analyzer, and per-player profile dashboard for **Suppressed** on WoW Forever (`foreverarmoury.com`).

## Live Dashboard & Clean URL Routes

**Live URL:** https://wow-forever-enchants.pages.dev

| Route | View |
| --- | --- |
| `/` or `/roster` | Raid Roster Table (missing score, expandable breakdown, shopping list) |
| `/impact` (or `/dps-hps`) | DPS / HPS & Gold Cost (Cheap Minimum vs Most Expensive BiS) |
| `/matrix` | Raid Enchant Matrix (players &times; 10 audited slots) |
| `/enchants` (or `/catalog`) | All Enchants Catalog (Affordable, Seen, Excluded) |
| `/<player-name>` | Dedicated Player Profile (e.g. `/mana-check`, `/cytokine-stormz`, `/fallen-leaf`) |

## Local Development

```bash
node scripts/serve.mjs
# Open http://127.0.0.1:4173
```

## Refresh Live Armory Data

Fetches live character equipment, talents, and guild metadata from `foreverarmoury.com` / `armorywowforever.com` and rebuilds `public/data/audit.json`:

```bash
node scripts/fetch-roster.mjs && node scripts/build-audit.mjs
```

To rebuild `public/data/audit.json` from the existing `data/roster-raw.json` snapshot without hitting the network:

```bash
node scripts/build-audit.mjs
```

## Tests & Verification

```bash
# Unit & HTTP server tests
node --test

# End-to-end Playwright UI & routing verification
node scripts/verify-ui.mjs
```

## Build & Deploy (Cloudflare Pages)

```bash
# Build production bundle in dist/ (inlined CSS + audit JSON + _headers + _redirects)
node scripts/build-dist.mjs

# Deploy to Cloudflare Pages
npx --yes wrangler pages deploy dist --project-name wow-forever-enchants --branch main
```
