# Spec: DoD/WoW Improvements Monitor, Minimalist Notifications & Changelog Tab

## Goal Contract
Area: Suppressed Guild Dashboard | Tier: T2 | Stage: Build
Goal: Track historical raid audit snapshots to display Day-over-Day (24h) and Week-over-Week (7d) improvements, add a minimalist top-right notification system for major changes, and add a dedicated /changelog tab listing all changes.
Outputs: src/history.mjs; data/audit-history.json; public/data/changelog.json; scripts/seed-history.mjs; public/js/improvements-view.js; public/js/notifications.js; public/js/changelog-view.js; public/css/changelog.css; updated index.html, hyjal/index.html, router.js, app.js, build-audit.mjs, build-dist.mjs, verify-ui*, and unit tests.
Done when: All unit tests (existing 89 + new history/notification tests) PASS; npm run lint:limits PASS (<500 LOC, CC<=12, 0 borders>=3px); npm run build:dist PASS; Playwright verify-ui PASS on desktop (1440px/1200px), mobile (390px), and dark mode with visual PNG inspection >=9.75/10; Review Council PASS + chaos-hunt clean.
Constraints: Zero fake/synthetic history data (seed only from real git history of data/roster-raw.json / public/data/audit.json); honest baseline labels when history <7d; zero edge-slop (no >=3px borders); theme-dark.css is at 497 LOC so new dark rules go in public/css/changelog.css; fail-closed on missing/corrupt history or blocked localStorage.

## Requirements (R1..R7)
- R1. Historical Snapshot Engine (`src/history.mjs`):
  - `extractAuditSnapshot(audit)`: extracts compact snapshot:
    `{ timestamp, totalPlayers, verifiedCount, coveredSlots, totalSlots, coveragePct, missingEnchants, upgradeableEnchants, avgMissingScore, cheapDpsLost, cheapHpsLost, cheapGoldMid, bisDpsLost, bisHpsLost, bisGoldMid, hyjalKills, barrowKills, players: { [slug]: { name, slug, className, role, missingQty, upgradeQty, equippedValidQty, missingScore, gearscore, talentStatus, enchants: { [slot]: { status, enchant } } } } }`
  - `appendSnapshot(history, snapshot, { minIntervalHours = 6, maxSnapshots = 180 } = {})`: deduplicates if latest snapshot has identical metrics signature AND `< minIntervalHours` elapsed; sorts chronologically; caps at `maxSnapshots`.
  - `scripts/seed-history.mjs`: reads real git history of `public/data/audit.json` (commits that have valid `players` & `summary`, e.g., `2f182ef4`, `e35c4e52`, `9886877b`, etc.), extracts snapshots, deduplicates, and writes `data/audit-history.json` atomically. Zero fabricated data!
  - `scripts/build-audit.mjs`: loads `data/audit-history.json` (fail-closed to `[]` if missing), appends current snapshot via `appendSnapshot`, builds changelog payload via `buildChangelogPayload(snapshots)`, writes `data/audit-history.json` and `public/data/changelog.json` atomically.
- R2. Day-over-Day (24h) & Week-over-Week (7d) Delta Calculator (`src/history.mjs`):
  - `computeWindowDelta(snapshots, windowHours, nowIso)`:
    - Finds latest snapshot and baseline snapshot closest to `latestTs - windowHours * 3600e3`.
    - For 24h (`windowHours = 24`): prefers snapshot in `[12h, 48h]` before latest; if none, uses earliest snapshot < latest.
    - For 7d (`windowHours = 168`): prefers snapshot in `[120h, 240h]` before latest; if none, uses earliest snapshot < latest and sets `isExactWindow: false` with honest `baselineLabel` (e.g. `Since first sync (27h ago)`).
    - Computes `coveragePctDelta`, `missingEnchantsDelta` (negative = improved), `upgradeableDelta`, `avgMissingScoreDelta`, `dpsRecovered` (`baseline.cheapDpsLost - latest.cheapDpsLost`, positive = improved; null if baseline lacks dps), `hpsRecovered`, `goldSaved` (`baseline.cheapGoldMid - latest.cheapGoldMid`; null if baseline lacks gold), `hyjalKillsDelta`, `barrowKillsDelta`, `topImprovers` (top 5 players sorted by enchantsFixed DESC, missingScoreDrop DESC), `regressions` (players with missingEnchantsIncrease > 0).
- R3. Structured Change Event Log (`src/history.mjs`):
  - `diffSnapshots(prev, next)`: returns deterministic array of events `{ id, timestamp, severity: 'major'|'minor', category: 'enchant'|'boss'|'gear'|'roster'|'milestone'|'talent', title, detail, playerName, playerSlug, route, delta }`.
  - Major events:
    - Boss kill gains (Hyjal or Barrow Deeps)
    - Raid coverage milestone crossed (50/60/70/80/90/100%) or raid batch jump (>= +3.0% coverage or >= 5 enchants fixed in one sync)
    - Player reached 100% enchanted (0 missing & 0 upgradeable, previously >0) or fixed >= 2 enchants in a sync
    - Player joined or left roster
    - Player GS jump >= +20
    - Player talent audit upgraded to OPTIMAL
  - Minor events:
    - Single-slot enchant fixed, upgraded, or removed (with exact slot name and enchant string)
    - Small GS change (>= +5)
  - `buildChangelogPayload(snapshots, nowIso)`: returns `{ generatedAt, snapshotCount, earliestAt, latestAt, dayOverDay, weekOverWeek, majorEvents, events }` (newest events first, deterministic ordering).
- R4. Improvements Monitor UI (`public/js/improvements-view.js`):
  - Shared `renderImprovementsMonitor(changelog, { compact, showChangelogLink })` rendered on Home (`/`), Roster (`/roster`), and top of Changelog (`/changelog`).
  - Side-by-side **Last 24 Hours (Day over Day)** and **Last 7 Days (Week over Week)** cards with semantic delta pills (green for improvement, red for regression, neutral for flat), exact before -> after metrics, clickable top improver chips (`data-route="/<slug>"`), and honest baseline window subtitles.
- R5. Minimalist Top-Right Notification System (`public/js/notifications.js`):
  - Bell button `#sgNotifBtn` in `.header-actions` right next to Dark mode & Copy Summary, with subtle unread count badge `#sgNotifBadge` (hidden when 0 unread).
  - Floating popover `#sgNotifPopover` (`role="dialog"`, `aria-label="Major Guild Updates"`) showing newest major changes (max 12 in popover), relative time, category pill, "Mark all read" button (persists latest event ID/timestamp to `localStorage['sg-notif-last-seen']` safely with try/catch), click-to-navigate, and "View full Changelog ->" footer link (`data-route="/changelog"`).
  - Closes on Escape, outside click, or route navigation.
- R6. Dedicated Changelog Tab (`/changelog`, `public/js/changelog-view.js`, `public/css/changelog.css`):
  - Nav tab `#tab-changelog` in `public/index.html` and `public/raids/hyjal/index.html`, footer link in both.
  - Route `/changelog` in `router.js` (`TAB_ROUTES`, `TAB_CANONICAL_PATH`, `TAB_TITLES`, `TAB_BREADCRUMB_LABELS`; hide `raidKpiGrid` on changelog like home/loot/raids).
  - `build-dist.mjs`: add `changelog.css` to `CSS_FILES`, `/changelog` to `_headers`, read/minify/inline `changelog.json` as `changelog-data-inline`, write `dist/data/changelog.json`.
  - `changelog-view.js`: renders Improvements Monitor at top + filter controls (search input, category filter pills, "Major only" toggle) + date-grouped chronological timeline of all changes with clickable player links.
- R7. Strict Quality Gates:
  - Every file `< 500` LOC (<=499), every JS/MJS function `CC <= 12`, zero CSS `border`/`outline` `>= 3px` (zero edge-slop).
  - All dark mode rules for new components in `public/css/changelog.css` using `html[data-theme="dark"]` (do NOT push `theme-dark.css` over 499 LOC!).
  - `npm test`, `npm run lint:limits`, `npm run build-audit`, `npm run build:dist`, and Playwright `scripts/verify-ui.mjs` (updated for 9 tabs, changelog view, notification popover, and dark mode) all PASS.
