# Canonical Spec: Suppressed Guild Boss Kills, Talent/Rotation Audit, Ideal Comp & Guild Guidelines

- **Repo:** `C:\Users\chris\.gemini\antigravity\scratch\wow-forever-raid-enchants` (`suppressed-guild`)
- **Tier:** T2 (`/goal` + `/lean-build` + `/ember`)
- **Date:** 2026-12-16

## R1: Live Boss Kills & Progression (6/13 Hyjal Summit + 5/8 Barrow Deeps)
- Fetch `section=achievements` (`Conqueror of the Wilds` #62034, `Conqueror of the Deeps` #62035) per player in `scripts/fetch-roster.mjs`.
- Explicit criteria map for #62034 (verified live):
  - 230812: `bandalar` (Gatekeeper)
  - 230813: `ancient-of-decay` (East: Labyrinth)
  - 230814: `time-lost-battalion` (East: Labyrinth)
  - 230815: `sylvestris` (East: Labyrinth)
  - 230816: `old-gloomlurker` (North: Undergrove)
  - 230817: `gharalis` (North: Undergrove)
  - 230818: `kathris` (North: Undergrove)
  - 230819: `anara` (South: Peaks)
  - 230820: `elder-minderel` (South: Peaks)
  - 230821: `tracker-stillwind` (South: Peaks)
  - 230822: `council-of-thorns` (Finale)
  - 230823: `nythus` (Finale)
  - 230824: `the-wild-king` (Finale)
- `src/boss-progress.mjs` computes guild progression dynamically (`cleared >= 5` raiders) -> `audit.json.progression`.
- Zero stale `2/13` strings in `raids-view.js` or `home-view.js`.
- Refresh `hyjal-stats.json` and `news.json`.

## R2: Live Talent & Rotation Audit vs. Top Meta Builds
- Preserve full individual talent lists (`name`, `id`, `rank`, `tree`) for both active & off-spec `specialization_groups` in `scripts/fetch-roster.mjs`.
- `scripts/fetch-meta-builds.mjs` fetches top PvE builds & spec raid rotations from `talentsforever.com` into `public/data/meta-builds.json`.
- `src/talent-audit.mjs` computes `matchPct`, `matchedPoints`, `metaTotalPoints`, `missingKeyTalents`, `extraTalents`, `metaBuildUrl`, `metaBuildLabel`, `metaSpecSplit`, and `rotation` per player.
- Surface on `/roster` and `/<player>` profile pages.

## R3: Ideal 20-Man Raid Comp, Buff Coverage, Recruitment & Guild 1-Pager
- `src/raid-comp.mjs` computes Suppressed vs. Ideal 20-Man Top-Guild Comp, full Raid Buff & Debuff Coverage Matrix, GM-confirmed Recruitment Priorities (`Retribution Paladin`, `Protection Paladin`, `Warlock`, `Shadow Priest`, `Hunter`, `Enhancement Shaman`, `Balance Druid`; NOT Feral Cat), and 2x 10-Man Split Readiness.
- New `/comp` view (`public/js/comp-view.js`, `public/css/comp.css`) + constructive, recruit-ready Guild Expectations & Loot Dispute 1-Pager (zero private officer kick leaks).

## R4..R7: Dark Mode, Lint Limits, Tests, Playwright UI Audit, Review Council & Live Deploy
- Preserve working-tree dark mode (`theme-toggle.js`, `theme-dark.css`).
- Pass `npm run lint:limits` (<=499 LOC, CC <=12, 0 borders >=3px), `npm test`, `npm run build:dist`, `node scripts/verify-ui.mjs`, Review Council (`run-critic.mjs --council`), and `lean-build-gate.mjs`.
- Commit, push to `origin/main`, deploy live to `suppressed-guild.pages.dev`.
