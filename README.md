# Suppressed Guild — WoW Forever Raid Audit

Interactive raid enchant audit, sim-grounded DPS/HPS & gold cost analyzer, and per-player profile dashboard for **Suppressed Guild** (`suppressed-guild`) on WoW Forever (`foreverarmoury.com`).

- **Repository:** https://github.com/Vibe-coding-nvm-delete-repo/suppressed-guild
- **Live URL:** https://suppressed-guild.pages.dev

## Clean URL Routes

| Route | View |
| --- | --- |
| `/` or `/roster` | Raid Roster Table (missing score, expandable breakdown, shopping list) |
| `/impact` (or `/dps-hps`) | DPS / HPS & Gold Cost (Cheap Minimum vs Most Expensive BiS) |
| `/matrix` | Raid Enchant Matrix (players &times; 10 audited slots) |
| `/enchants` (or `/catalog`) | All Enchants Catalog (Affordable, Seen, Excluded) |
| `/<player-name>` | Dedicated Player Profile (e.g. `/mana-check`, `/cytokine-stormz`, `/fallen-leaf`) |
| `/hyjal/` | Hyjal Summit 20-Man Raid Guide (Light Mode visual guide with boss nav, role cards, annotated fight screenshots, & print sheet; sourced from `wow-forever-raid-infographic`) |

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

## Quality Gates, Tests & Verification

```bash
# Mechanical quality gate: < 500 LOC per file, CC <= 12 per function, 0 CSS borders >= 3px
npm run lint:limits

# Unit & HTTP server tests
node --test

# End-to-end Playwright UI & routing verification
node scripts/verify-ui.mjs
```

## Build & Deploy (Cloudflare Pages)

```bash
# Build production bundle in dist/ (inlined CSS + JS modules + src modules + audit JSON + _headers + _redirects)
node scripts/build-dist.mjs

# Deploy to Cloudflare Pages
npx --yes wrangler pages deploy dist --project-name suppressed-guild --branch main
```

## Editing Hyjal & Contributing

`@mlchang` (and guild officers) can edit any of the 13 Hyjal Summit boss guides directly in GitHub under `hyjal-src/src/data/*.js` (or update renderer/schema logic in `hyjal-src/src/`). After editing:

```bash
# Rebuild public/hyjal/dist/bundle.js from hyjal-src/
npm run build:hyjal

# Run quality gates, unit/server tests, and full production dist build (also rebuilds Hyjal bundle)
npm run lint:limits && npm test && npm run build:dist
```

Styling for the `/hyjal/` guide lives in `public/hyjal/src/styles.css`. Pull requests to `main` automatically run `lint:limits`, `npm test`, and `npm run build:dist` via GitHub Actions.
