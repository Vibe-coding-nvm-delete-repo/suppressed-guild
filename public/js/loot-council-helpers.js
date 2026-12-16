import { escapeHtml, verdictClass } from './dom-helpers.js';
import { getBossMonogram, getTypeFilterGroup, isBarrowDeepsBoss, normalizeSlotFilterKey } from './loot-icons.js';
import { getGuildDrops, getLootRaids, raidIdOf, raidNameFor, renderLootPlayerLink } from './loot-guild-view.js';
import { getBossImage } from './raids-stats.js';

export const LOOT_VERDICT_CLASS = {
  '#1 BiS Priority': 'verdict-bis',
  'Major Upgrade': 'verdict-major',
  'Moderate Upgrade': 'verdict-moderate',
  'Minor Upgrade': 'verdict-moderate',
  'Token / Manual LC': 'verdict-token',
  'Keep Current': 'verdict-sidegrade',
  Sidegrade: 'verdict-sidegrade',
  Equipped: 'verdict-equipped',
};

export function lootNum(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }
export function fmtSigned(v) { const n = lootNum(v); return `${n > 0 ? '+' : ''}${n.toFixed(1)}`; }
export function formatDeltaPts(val) {
  const n = lootNum(val);
  return `<span class="${n > 0 ? 'loot-delta-pos' : 'loot-delta-neg'}">${fmtSigned(n)} pts</span>`;
}
export function verdictBadge(verdict) {
  const cls = LOOT_VERDICT_CLASS[verdict] || verdictClass(verdict);
  return `<span class="verdict-badge ${cls}">${escapeHtml(verdict)}</span>`;
}
export function computeTopBisHolders(drops) {
  const counts = new Map();
  for (const d of drops || []) {
    const top = d.rankings?.[0];
    if (!top || top.verdict !== '#1 BiS Priority') continue;
    counts.set(top.name, (counts.get(top.name) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3);
}
export function wowheadUrlFor(drop) { return drop.wowheadUrl || `https://www.wowhead.com/forever/item=${drop.id}`; }
export function activeFilterCount(state) { const f = state.lootFilters; return f.bosses.size + f.slots.size + f.types.size; }
export function bossImageFor(boss) { return boss?.bossImage || getBossImage({ ...boss, image: boss?.image || boss?.bossImage }); }

export function bossPortraitHtml(boss, size = 28) {
  if (isBarrowDeepsBoss(boss)) {
    return `<span class="loot-boss-monogram" aria-hidden="true">${escapeHtml(getBossMonogram(boss))}</span>`;
  }
  return `<img class="loot-boss-thumb" src="${escapeHtml(bossImageFor(boss) || '')}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async" />`;
}

function weightsBoxHtml(name, weights) {
  const parts = [];
  if (weights.primaryStat) parts.push(`Primary: ${weights.primaryStat}`);
  for (const [key, value] of Object.entries(weights)) {
    if (key === 'primaryStat' || typeof value !== 'number' || value === 0) continue;
    parts.push(`${key} ${value}`);
  }
  return `<div class="loot-weight-box"><h4>${escapeHtml(name)}</h4><div>${escapeHtml(parts.join(' · '))}</div></div>`;
}

export function buildWeightsHtml(loot, state) {
  const legend = loot.weightsLegend || {};
  const boxes = Object.entries(legend).map(([name, w]) => weightsBoxHtml(name, w || {})).join('');
  return `<details id="weightsFormulaPanel" class="loot-formula-panel"${state?.showLootWeights ? ' open' : ''}><summary>Scoring Weights &amp; Formula</summary>
    <p class="section-sub">Rating Divisor: <strong>${escapeHtml(loot.ratingDivisor || 10)} rating = 1%</strong> &middot; Gates: (1) Class &amp; Relic locks, (2) Armor/Weapon proficiency, (3) Item-Archetype Gate &amp; zero cross-role stat leakage.</p>
    <div class="loot-formula-grid">${boxes}</div></details>`;
}

export function raidOrderIndex(loot, boss) {
  const idx = getLootRaids(loot).findIndex((r) => r.id === raidIdOf(boss));
  return idx === -1 ? 99 : idx;
}

export function scopedBosses(loot, raid) {
  const bosses = loot.bosses || [];
  const scoped = raid === 'all' ? [...bosses] : bosses.filter((b) => raidIdOf(b) === raid);
  const seen = new Set(scoped.map((b) => b.id));
  for (const d of loot.drops || []) {
    if (d.bossId && !seen.has(d.bossId) && (raid === 'all' || raidIdOf(d) === raid)) {
      seen.add(d.bossId);
      scoped.push({ id: d.bossId, order: d.bossOrder, name: d.bossName, wing: d.wing, raidId: raidIdOf(d), bossImage: d.bossImage });
    }
  }
  return scoped.sort((a, b) => raidOrderIndex(loot, a) - raidOrderIndex(loot, b) || (a.order || 0) - (b.order || 0));
}

export function selectedRanking(drop, filters) {
  const rankings = drop.rankings || [];
  if (filters.player === 'ALL') return rankings[0] || null;
  return rankings.find((r) => r.name === filters.player) || null;
}

export function buildRankingRowHtml(r) {
  const ilvlTxt = r.currentIlvl ? ` (iLvl ${escapeHtml(r.currentIlvl)})` : '';
  const breakdown = `<span class="loot-breakdown-pills">`
    + `<span class="loot-sub-pill">DPS ${fmtSigned(r.deltaDpsPts ?? r.dpsDelta)}</span>`
    + `<span class="loot-sub-pill">HPS ${fmtSigned(r.deltaHpsPts ?? r.hpsDelta)}</span>`
    + `<span class="loot-sub-pill">Surv ${fmtSigned(r.deltaSurvPts ?? r.survDelta)}</span></span>`;
  const spec = [r.roleLabel, r.specLabel || r.spec].filter(Boolean).join(' · ');
  return `<tr data-player-name="${escapeHtml(r.name)}"><td class="col-rank">#${escapeHtml(r.rank ?? '')}</td>
    <td>${renderLootPlayerLink(r.name, r.slug, r.className)}${spec ? `<div class="player-sub">${escapeHtml(spec)}</div>` : ''}</td>
    <td><strong>${escapeHtml(r.currentItem || '')}</strong>${ilvlTxt}</td>
    <td>${lootNum(r.currentPts).toFixed(1)} &rarr; ${lootNum(r.dropPts).toFixed(1)}</td>
    <td>${formatDeltaPts(r.deltaPts)}</td><td>${breakdown}</td><td>${verdictBadge(r.verdict || '')}</td></tr>`;
}

export function buildRankingSubRowHtml(drop) {
  const rankings = drop.rankings || [];
  const body = rankings.length > 0
    ? `<table class="audit-table loot-rank-table"><thead><tr><th scope="col">#</th><th scope="col">Raider + Spec</th><th scope="col">Current Item (iLvl)</th><th scope="col">Score (Cur -&gt; Drop)</th><th scope="col">&Delta;</th><th scope="col">Breakdown</th><th scope="col">Verdict</th></tr></thead><tbody>${rankings.map(buildRankingRowHtml).join('')}</tbody></table>`
    : `<p class="section-sub">${escapeHtml(drop.note || 'No main-spec eligible raider in current roster.')}</p>`;
  return `<tr class="loot-ranking-row" data-drop-id="${escapeHtml(drop.id)}" hidden><td colspan="7">${body}</td></tr>`;
}

export function ownedByHtml(drop) {
  const owners = drop.ownedBy || [];
  if (owners.length === 0) return '—';
  return owners.map((o) => `<span class="loot-owner-pill">${renderLootPlayerLink(o.name, o.slug, o.className)}</span>`).join(' ');
}

export function explainStatsHtml(drop) { const s = drop.keyStats || []; return s.length > 0 ? escapeHtml(s.join(' · ')) : '—'; }

export function verdictLegendHtml() {
  const items = [['Equipped', 'verdict-equipped'], ['#1 BiS', 'verdict-bis'], ['Major', 'verdict-major'], ['Moderate', 'verdict-moderate'], ['Minor', 'verdict-moderate'], ['Sidegrade', 'verdict-sidegrade']];
  return items.map(([label, cls]) => `<span class="verdict-badge ${cls}">${label}</span>`).join(' ');
}

export function buildSearchText(d) {
  const names = (d.rankings || []).map((r) => r.name);
  const stats = d.keyStats || [];
  return [d.name, d.bossName, d.slot, d.itemSubclass || '', raidNameFor(null, raidIdOf(d)), ...stats, ...names].join(' ').toLowerCase();
}

export function matchesPlayerAndFlags(entry, f) {
  if (f.player === 'ALL') {
    if (f.bisOnly && !entry.hasBis) return false;
    return !f.upgradesOnly || entry.hasPositiveUpgrade;
  }
  const delta = entry.playerDeltaMap.get(f.player);
  if (delta === undefined) return false;
  if (f.bisOnly && entry.topBisPlayer !== f.player) return false;
  return !f.upgradesOnly || delta > 0;
}

export function isHideOwned(entry, f) {
  if (!f.hideOwned || entry.ownedNames.size === 0) return false;
  return f.player === 'ALL' || entry.ownedNames.has(f.player);
}

function matchesSet(set, value) { return set.size === 0 || set.has(value); }

function matchesRaid(entry, state) {
  const raid = state.lootRaid || 'all';
  return raid === 'all' || entry.raidId === raid;
}

function matchesDimensions(entry, f) {
  return matchesSet(f.bosses, entry.bossId) && matchesSet(f.slots, entry.slotKey) && matchesSet(f.types, entry.typeGroup);
}

export function entryMatches(entry, state, q) {
  const f = state.lootFilters;
  return matchesRaid(entry, state)
    && matchesDimensions(entry, f)
    && !isHideOwned(entry, f)
    && matchesPlayerAndFlags(entry, f)
    && (!q || entry.searchText.includes(q));
}

export function buildRowEntry(panel, drop, el) {
  const rankings = drop.rankings || [];
  const top = rankings[0];
  return {
    id: drop.id, bossId: drop.bossId, raidId: raidIdOf(drop),
    slotKey: normalizeSlotFilterKey(drop.slot), typeGroup: getTypeFilterGroup(drop.itemSubclass),
    searchText: buildSearchText(drop),
    playerDeltaMap: new Map(rankings.map((r) => [r.name, lootNum(r.deltaPts)])),
    topBisPlayer: top?.verdict === '#1 BiS Priority' ? top.name : null,
    hasBis: top?.verdict === '#1 BiS Priority',
    hasPositiveUpgrade: rankings.some((r) => lootNum(r.deltaPts) > 0),
    ownedNames: new Set((drop.ownedBy || []).map((o) => o.name)),
    el, subEl: panel.querySelector(`.loot-ranking-row[data-drop-id="${drop.id}"]`),
    expandBtn: el.querySelector('.toggle-loot-expand-btn'),
  };
}

export function ensureLootFilterDefaults(state) {
  if (!state.lootFilters) state.lootFilters = { search: '', bosses: new Set(), slots: new Set(), types: new Set(), player: 'ALL', bisOnly: false, upgradesOnly: false, hideOwned: false };
  if (!state.lootView) state.lootView = 'council';
  if (!state.lootRaid) state.lootRaid = 'all';
  if (typeof state.lootFiltersOpen !== 'boolean') state.lootFiltersOpen = false;
  if (typeof state.lootFilters.hideOwned !== 'boolean') state.lootFilters.hideOwned = false;
  return state.lootFilters;
}

export function tooltipDrops(loot) {
  const drops = loot.drops || [];
  const known = new Set(drops.map((d) => String(d.id)));
  const extra = getGuildDrops(loot).filter((g) => !known.has(String(g.dropId)))
    .map((g) => ({ id: g.dropId, name: g.dropName, icon: g.icon, bossName: g.bossName, bossOrder: g.bossOrder, wing: g.wing, ilvl: g.ilvl, slot: g.slot, itemSubclass: g.itemSubclass, quality: g.quality, wowheadUrl: g.wowheadUrl }));
  return [...drops, ...extra];
}
