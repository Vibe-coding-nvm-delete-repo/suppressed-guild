# Raid Drops Validation & Guild Drops — Stage 1 Spec

Scope owner: Data Pipeline & Scoring Engineer. Stage 1 covers the data pipeline and scoring changes only; the `/loot` UX overhaul UI work (R4) and live proof runs (R5/R6) are gated on this stage landing clean.

## R1 — Live multi-raid fetch + Wowhead Forever tooltip validation

- Source of truth for boss loot lists is `https://talentsforever.com/raids/<raidId>/<bossSlug>`. Parse every `<li ... data-t="<id>" ...>` row (`id`, name from `<h3>`, icon from `/assets/icons/<name>.`, `isBest` from `bdbest`).
- Raids: `hyjal-summit` (Hyjal Summit, 20-Man, 13 bosses) and `barrow-deeps` (Barrow Deeps, 10-Man, 8 bosses). Hyjal ids/order/name/slug/wing must match `src/boss-progress.mjs` (`HYJAL_BOSS_META`) exactly: bandalar, old-gloomlurker, gharalis, kathris, ancient-of-decay, time-lost-battalion, sylvestris, anara, elder-minderel, tracker-stillwind, council-of-thorns, nythus, the-wild-king. Barrow Deeps: chillhowl [Entrance], elder-tangleclaw [Grove], khalith-the-dreadspinner [Webs], well-of-sorrow [Vaults], amethrax [Vaults], dellynar-songwood [Sanctum], ravus-and-darlissa [Sanctum], sonya-darkhallow [Finale].
- Merge `CURATED_SUPPLEMENTS` when not already present by id: `279028` Corrupted Pauldrons of the Warden and `279029` Corrupted Pauldrons of the Sentinel (hyjal-summit/kathris), `278930` Stillwater Striders (barrow-deeps/well-of-sorrow), `278936` Mask of the Dreadmother (barrow-deeps/khalith-the-dreadspinner).
- Dedupe by item `id`; first boss wins.
- Validate every id against the live Wowhead Forever tooltip `https://nether.wowhead.com/tooltip/item/<id>?dataEnv=16` (concurrency 4, 80ms stagger, retry on 429), reusing the exact parsing logic from `scripts/fetch-hyjal-loot.mjs` (`ilvl`, armor, speed, dps, slot, `itemSubclass`, quality, classes, stats, `equipEffects`, icon, `wowheadUrl`).
- Exclude non-raid low-ilvl noise: skip `ilvl !== null && ilvl < 65` unless `ALLOWLIST_LOW_ILVL.has(id)` (`16665` Tome of Tranquilizing Shot, Tracker Stillwind). Record every exclusion in `excludedNoise[]`.
- Derive `badge` from live `ilvl` + `quality` (`ilvl 75 CHASE` when `ilvl >= 75`, else `ilvl <ilvl> <quality>`) so badges never contradict live data.
- Atomically write `data/raid-loot-raw.json` (`{ fetchedAt, source, raids, bosses, totalDrops, excludedNoise, unresolved, items }`) and the Hyjal-only `data/hyjal-loot-raw.json` for backward compatibility. Every item and boss carries `raidId`.

## R2 — Armory-confirmed `guildDrops` subtab

`buildLootPayload` emits `guildDrops[]`: every confirmed equipped raid drop across all players, each `{ raidId, raidName, bossId, bossName, bossOrder, wing, dropId, dropName, icon, quality, ilvl, slot, itemSubclass, wowheadUrl, playerName, playerSlug, className, spec, role, equippedSlot }`, sorted raid order → boss order → dropName → playerName. Only items actually equipped (armory `items` / `rawItems`) appear; drops nobody owns produce no entry.

## R3 — Already-owned detection + multi-raid scoring

- If any equipped item matches `drop.id` (`Number(item.id) === Number(drop.id)`), score the drop for that player as `{ verdict: 'Equipped', alreadyOwned: true, deltaPts: 0, dpsDelta: 0, hpsDelta: 0, survDelta: 0, currentPts: dropPts, reason: 'Already equipped' }` — never recommend an "upgrade" to its owner.
- `SHIELD` drops compare against the player's `OFF_HAND` slot.
- Every scored drop carries `ownedBy[]` (`{ name, slug, className, spec, role, slot }`) for every roster member wearing the item.
- `raidId` is preserved on every boss and drop (default `'hyjal-summit'` for legacy Hyjal-only payloads/tests).

## R4 — `/loot` UX overhaul + `/raids` sync

Render both raids with per-raid sections, consumed from the R1–R3 payload (`raids[]`, `bosses[]`, `drops[]`, `guildDrops[]`, `ownedBy[]`, verdict `Equipped`), and keep `/raids` progression in sync with the same boss ids/orders/wings.

## R5 — Lint / test / dist / Playwright proof

`scripts/lint-limits.mjs` (< 500 LOC per JS/MJS file, CC ≤ 12 per function), `node --test` (loot-scoring coverage for already-owned, `guildDrops`/`ownedBy`, `raids[]` counts including empty bosses, `SHIELD` vs `OFF_HAND`), dist build, and Playwright proof of the live pages.

## R6 — Review Council ≥ 9.5/10

Independent Review Council pass over the Stage 1 diff scoring ≥ 9.5/10 before sign-off; failures loop back to the owning stage rather than being waived.

## Constraints

- Do not touch or revert uncommitted history/changelog work (`src/history.mjs`, `data/audit-history.json`, `public/data/changelog.json`, `scripts/seed-history.mjs`, `test/history.test.mjs`, history/changelog hooks in `scripts/build-audit.mjs`).
- `scripts/build-audit.mjs` loads `data/raid-loot-raw.json` when present, else falls back to `data/hyjal-loot-raw.json`.
- Preserve all existing `src/loot-scoring.mjs` exports and scoring formulas.
