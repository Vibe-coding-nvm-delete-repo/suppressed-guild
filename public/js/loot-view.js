import { escapeHtml } from './dom-helpers.js';
import {
  SLOT_FILTERS, TYPE_FILTERS, getBossMonogram, getShortBossName, getTypeFilterGroup,
  normalizeSlotFilterKey, renderWowIconImg,
} from './loot-icons.js';
import { initLootTooltip, hideLootTooltip } from './loot-tooltip.js';
import {
  activeFilterCount, bossPortraitHtml, buildRankingSubRowHtml, buildRowEntry, buildWeightsHtml,
  computeTopBisHolders, ensureLootFilterDefaults, entryMatches, explainStatsHtml, formatDeltaPts,
  ownedByHtml, scopedBosses, selectedRanking, tooltipDrops, verdictBadge, verdictLegendHtml,
  wowheadUrlFor,
} from './loot-council-helpers.js';
import {
  applyGuildDropsFilters, getGuildDrops, getLootRaids, raidIdOf, raidNameFor,
  renderGuildDropsView, renderLootPlayerLink, wireGuildDropsEvents,
} from './loot-guild-view.js';
import { handleBossJump, renderBossesView } from './loot-bosses-view.js';

let mountedLoot = null;
let mountedKey = '';
let rowIndex = [];
let countEl = null;
let emptyEl = null;

function lootHref(state, view, raid) { return `/loot?view=${view}&raid=${raid}`; }

function buildLootNavHtml(state, loot) {
  const drops = loot.drops || [];
  const guildCount = getGuildDrops(loot).length;
  const bossCount = (loot.bosses || []).length;
  const raid = state.lootRaid || 'all';
  const view = state.lootView || 'council';
  const subtab = (key, label, count) => {
    const href = lootHref(state, key, raid);
    return `<a class="loot-subtab-link loot-nav-link${view === key ? ' is-active' : ''}" href="${href}" data-route="${href}" data-loot-view="${key}">${label} <span class="loot-pill">${count}</span></a>`;
  };
  const raidPill = (key, label, count) => {
    const href = lootHref(state, view, key);
    return `<a class="loot-raid-pill loot-nav-link${raid === key ? ' is-active' : ''}" href="${href}" data-route="${href}" data-loot-raid="${key}">${label} <span class="loot-pill">${count}</span></a>`;
  };
  const raidPills = getLootRaids(loot).map((r) => raidPill(r.id, `${r.name} ${r.size}-Man`, drops.filter((d) => raidIdOf(d) === r.id).length)).join('');
  return `<nav class="loot-nav-strip" aria-label="Loot views"><div class="loot-subtabs">${subtab('council', 'Loot Council', drops.length)}${subtab('guild-drops', 'Guild Drops', guildCount)}${subtab('by-boss', 'By Boss', bossCount)}</div>
    <div class="loot-raid-switcher">${raidPill('all', 'All Raids', drops.length)}${raidPills}</div></nav>`;
}

function buildSummaryLineHtml(state, loot, scoped) {
  const bosses = scopedBosses(loot, state.lootRaid || 'all');
  const guildWon = scoped.reduce((acc, d) => acc + (d.ownedBy?.length || 0), 0);
  const topStr = computeTopBisHolders(scoped).map(([n, c]) => `${escapeHtml(n)} (${c})`).join(' · ') || 'None';
  return `<p class="loot-summary-line">${scoped.length} drops &middot; ${bosses.length} bosses &middot; ${guildWon} guild drops won &middot; Top #1 BiS holders: ${topStr}</p>`;
}

function buildToolbarHtml(state) {
  const f = state.lootFilters;
  const players = state.audit?.players || [];
  const playerOpts = [...players].sort((a, b) => a.name.localeCompare(b.name))
    .map((p) => `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)} (${escapeHtml(p.className || '')})</option>`).join('');
  const chip = (id, checked, label) =>
    `<label class="toggle-chip"><input id="${id}" type="checkbox"${checked ? ' checked' : ''} /><span>${label}</span></label>`;
  return `<div class="controls-bar loot-toolbar-row">
    <div class="control-group search-group"><label for="lootSearch" class="sr-only">Search drops, bosses, stats, or raiders</label>
      <input id="lootSearch" type="search" value="${escapeHtml(f.search)}" placeholder="Search drop, boss, stat, or player..." autocomplete="off" /></div>
    <div class="control-group"><label for="lootPlayerFilter" class="control-label">Player</label>
      <select id="lootPlayerFilter"><option value="ALL">All ${players.length} Raiders</option>${playerOpts}</select></div>
    ${chip('lootBisOnly', f.bisOnly, '#1 BiS Only')}${chip('lootUpgradesOnly', f.upgradesOnly, 'Upgrades Only (&gt;0 pts)')}${chip('lootHideOwned', f.hideOwned, 'Hide Owned')}
    <button id="toggleLootFiltersBtn" type="button" class="btn btn-subtle" aria-expanded="${state.lootFiltersOpen ? 'true' : 'false'}">Filters (${activeFilterCount(state)})</button>
    <button id="resetLootFiltersBtn" type="button" class="btn btn-subtle">Clear</button>
  </div>`;
}
function countByKey(drops, keyFn) {
  const counts = new Map();
  for (const d of drops) counts.set(keyFn(d), (counts.get(keyFn(d)) || 0) + 1);
  return counts;
}
function pillButtonHtml(group, value, pressed, mediaHtml, label, count) {
  return `<button type="button" class="loot-filter-pill loot-pill${pressed ? ' is-checked' : ''}" data-filter-group="${escapeHtml(group)}" data-filter-value="${escapeHtml(value)}" data-value="${escapeHtml(value)}" aria-pressed="${pressed ? 'true' : 'false'}">${mediaHtml}<span>${escapeHtml(label)}</span><span class="loot-pill-count">${count}</span></button>`;
}

function buildFilterDrawerHtml(state, loot, scoped) {
  const f = state.lootFilters;
  const bossCounts = countByKey(scoped, (d) => d.bossId);
  const slotCounts = countByKey(scoped, (d) => normalizeSlotFilterKey(d.slot));
  const typeCounts = countByKey(scoped, (d) => getTypeFilterGroup(d.itemSubclass));
  const bossPills = scopedBosses(loot, state.lootRaid || 'all').map((boss) => {
    const media = boss.bossImage ? `<img class="loot-pill-boss-img" src="${escapeHtml(boss.bossImage)}" alt="" width="20" height="20" loading="lazy" decoding="async" />`
      : `<span class="loot-boss-monogram" aria-hidden="true">${escapeHtml(getBossMonogram(boss))}</span>`;
    return pillButtonHtml('boss', boss.id, f.bosses.has(boss.id), media, `#${boss.order} ${getShortBossName(boss)}`, bossCounts.get(boss.id) || 0);
  }).join('');
  const slotPills = SLOT_FILTERS.map((s) => pillButtonHtml('slot', s.key, f.slots.has(s.key), renderWowIconImg(s.icon, '', 16, 'loot-pill-icon'), s.label, slotCounts.get(s.key) || 0)).join('');
  const typePills = TYPE_FILTERS.map((t) => pillButtonHtml('type', t.key, f.types.has(t.key), renderWowIconImg(t.icon, '', 16, 'loot-pill-icon'), t.label, typeCounts.get(t.key) || 0)).join('');
  return `<div id="lootFilterDrawer" class="loot-filter-panel"${state.lootFiltersOpen ? '' : ' hidden'} aria-label="Loot Multi-Select Filters">
    <div class="loot-filter-row"><span class="loot-filter-label">Bosses</span><div class="loot-filter-pills">${bossPills}</div></div>
    <div class="loot-filter-row"><span class="loot-filter-label">Slots</span><div class="loot-filter-pills">${slotPills}</div></div>
    <div class="loot-filter-row"><span class="loot-filter-label">Type</span><div class="loot-filter-pills">${typePills}</div></div></div>`;
}

function buildDropRowHtml(state, drop) {
  const rankings = drop.rankings || [];
  const chosen = selectedRanking(drop, state.lootFilters);
  const contender = chosen
    ? `${renderLootPlayerLink(chosen.name, chosen.slug, chosen.className)}<div class="player-sub">${escapeHtml(chosen.specLabel || chosen.spec || '')}</div>`
    : '-';
  const subclass = drop.itemSubclass ? ` / ${escapeHtml(drop.itemSubclass)}` : '';
  const slotTxt = escapeHtml((drop.slot || '').replace('_', ' '));
  const effects = drop.equipEffects?.length
    ? `<div class="loot-effects-note">${escapeHtml(drop.equipEffects.join(' · '))}</div>` : '';
  return `<tr class="loot-drop-row" data-drop-id="${escapeHtml(drop.id)}">
    <td><img class="loot-item-icon" src="${escapeHtml(drop.icon || '')}" alt="" width="28" height="28" loading="lazy" decoding="async" data-loot-tip="${escapeHtml(drop.id)}" />
      <a class="loot-item-link" data-loot-tip="${escapeHtml(drop.id)}" href="${escapeHtml(wowheadUrlFor(drop))}" target="_blank" rel="noopener noreferrer">${escapeHtml(drop.name)}</a>
      <div class="player-sub">iLvl ${escapeHtml(drop.ilvl ?? '?')} · ${slotTxt}${subclass}</div></td>
    <td>${explainStatsHtml(drop)}${effects}</td><td>${contender}</td>
    <td>${chosen ? formatDeltaPts(chosen.deltaPts) : '-'}</td><td>${chosen?.verdict ? verdictBadge(chosen.verdict) : '-'}</td>
    <td>${ownedByHtml(drop)}</td>
    <td><button type="button" class="btn btn-subtle btn-sm toggle-loot-expand-btn" data-drop-id="${escapeHtml(drop.id)}" aria-expanded="false">Expand (${rankings.length})</button></td>
  </tr>${buildRankingSubRowHtml(drop)}`;
}

function buildBossGroupHtml(state, loot, boss, scoped) {
  const bossDrops = scoped.filter((d) => d.bossId === boss.id);
  if (bossDrops.length === 0) return '';
  const won = bossDrops.reduce((acc, d) => acc + (d.ownedBy?.length || 0), 0);
  const rows = bossDrops.map((d) => buildDropRowHtml(state, d)).join('');
  return `<section class="loot-boss-group" data-loot-boss-group data-boss-id="${escapeHtml(boss.id)}" data-raid-id="${escapeHtml(raidIdOf(boss))}">
    <header class="loot-boss-group-head">${bossPortraitHtml(boss, 36)}
      <strong>#${escapeHtml(boss.order ?? '?')} ${escapeHtml(boss.name || '')}</strong>
      <span class="player-sub">${escapeHtml(boss.wing || '')}</span>
      <span class="loot-pill">${escapeHtml(raidNameFor(loot, raidIdOf(boss)))}</span>
      <span class="loot-pill">${bossDrops.length} drops</span>
      <span class="loot-pill loot-pill-boss">${won} won by guild</span>
    </header>
    <div class="table-scroll"><table class="audit-table loot-drops-table">
      <thead><tr><th scope="col">Item</th><th scope="col">Key Stats</th><th scope="col">Top Contender</th><th scope="col">&Delta; Impact</th><th scope="col">Verdict</th><th scope="col">Owned By</th><th scope="col">Expand</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
  </section>`;
}

function buildCouncilHtml(state, loot) {
  const raid = state.lootRaid || 'all';
  const scoped = raid === 'all' ? [...(loot.drops || [])] : (loot.drops || []).filter((d) => raidIdOf(d) === raid);
  const groups = scopedBosses(loot, raid).map((boss) => buildBossGroupHtml(state, loot, boss, scoped)).join('');
  return `${buildSummaryLineHtml(state, loot, scoped)}
    ${buildWeightsHtml(loot, state)}
    ${buildToolbarHtml(state)}
    ${buildFilterDrawerHtml(state, loot, scoped)}
    <div class="table-meta-bar loot-legend-bar"><span class="loot-verdict-legend">${verdictLegendHtml()}</span>
      <span id="lootVisibleCount">Showing ${scoped.length} of ${scoped.length} drops</span></div>
    <div id="lootDropsList" class="loot-drops-list">${groups}</div>
    <div id="lootEmptyState" class="loot-card" hidden><p class="section-sub">No drops match your current filters.</p></div>`;
}

function buildRowIndex(panel, scoped) {
  const dropById = new Map(scoped.map((d) => [String(d.id), d]));
  rowIndex = [];
  for (const el of panel.querySelectorAll('.loot-drop-row')) {
    const drop = dropById.get(String(el.dataset.dropId));
    if (!drop) continue;
    rowIndex.push(buildRowEntry(panel, drop, el));
  }
}

function updateFiltersToggleBtn(state) {
  const btn = document.getElementById('toggleLootFiltersBtn');
  if (btn) btn.textContent = `Filters (${activeFilterCount(state)})`;
}

export function applyLootFilters(state) {
  if (!rowIndex.length && !document.getElementById('lootDropsList')) return 0;
  const f = state.lootFilters;
  const q = String(f.search || '').trim().toLowerCase();
  let visible = 0;
  for (const entry of rowIndex) {
    const hide = !entryMatches(entry, state, q);
    entry.el.hidden = hide;
    if (entry.subEl) entry.subEl.hidden = hide || entry.expandBtn?.getAttribute('aria-expanded') !== 'true';
    if (!hide) visible += 1;
  }
  for (const group of document.querySelectorAll('[data-loot-boss-group]')) {
    group.hidden = ![...group.querySelectorAll('.loot-drop-row')].some((r) => !r.hidden);
  }
  if (countEl) countEl.textContent = `Showing ${visible} of ${rowIndex.length} drops`;
  if (emptyEl) emptyEl.hidden = visible > 0;
  updateFiltersToggleBtn(state);
  hideLootTooltip();
  return visible;
}

function shouldReuseMount(loot, key, opts) {
  return mountedLoot === loot && mountedKey === key && !opts.force;
}

function refreshMountedView(state) {
  if (state.lootView === 'council') applyLootFilters(state);
  else if (state.lootView === 'guild-drops') applyGuildDropsFilters(state);
}

function renderLootBody(state, loot) {
  if (state.lootView === 'guild-drops') return renderGuildDropsView(state);
  if (state.lootView === 'by-boss') return renderBossesView(state);
  return buildCouncilHtml(state, loot);
}

function scopedDrops(state, loot) {
  const raid = state.lootRaid || 'all';
  return raid === 'all' ? [...(loot.drops || [])] : (loot.drops || []).filter((d) => raidIdOf(d) === raid);
}

function mountCouncilView(state, panel, loot) {
  const playerSel = document.getElementById('lootPlayerFilter');
  if (playerSel) playerSel.value = state.lootFilters.player;
  buildRowIndex(panel, scopedDrops(state, loot));
  applyLootFilters(state);
}

function mountView(state, panel, loot) {
  if (state.lootView === 'council') mountCouncilView(state, panel, loot);
  else if (state.lootView === 'guild-drops') applyGuildDropsFilters(state);
}

export function renderLootView(state, opts = {}) {
  const panel = document.getElementById('panel-loot');
  if (!panel) return;
  ensureLootFilterDefaults(state);
  if (!state.loot) {
    panel.innerHTML = '<div class="loot-card"><p class="section-sub">Loading Loot Council rankings...</p></div>';
    return;
  }
  const loot = state.loot;
  const key = `${state.lootView}|${state.lootRaid}`;
  if (shouldReuseMount(loot, key, opts)) {
    refreshMountedView(state);
    return;
  }
  panel.innerHTML = `${buildLootNavHtml(state, loot)}${renderLootBody(state, loot)}`;
  mountedLoot = loot;
  mountedKey = key;
  countEl = document.getElementById('lootVisibleCount');
  emptyEl = document.getElementById('lootEmptyState');
  mountView(state, panel, loot);
  initLootTooltip(tooltipDrops(loot));
}

function resetAllLootFilters(state) {
  const f = ensureLootFilterDefaults(state);
  f.search = '';
  f.bosses.clear();
  f.slots.clear();
  f.types.clear();
  f.player = 'ALL';
  f.bisOnly = false;
  f.upgradesOnly = false;
  f.hideOwned = false;
  const search = document.getElementById('lootSearch');
  const playerSel = document.getElementById('lootPlayerFilter');
  const bisEl = document.getElementById('lootBisOnly');
  const upgEl = document.getElementById('lootUpgradesOnly');
  const hideEl = document.getElementById('lootHideOwned');
  if (search) search.value = '';
  if (playerSel) playerSel.value = 'ALL';
  if (bisEl) bisEl.checked = false;
  if (upgEl) upgEl.checked = false;
  if (hideEl) hideEl.checked = false;
  document.querySelectorAll('#lootFilterDrawer [data-filter-group]').forEach((btn) => {
    btn.setAttribute('aria-pressed', 'false');
    btn.classList.remove('is-checked');
  });
  applyLootFilters(state);
}

function togglePillButton(btn, state) {
  const f = ensureLootFilterDefaults(state);
  const setMap = { boss: f.bosses, slot: f.slots, type: f.types };
  const targetSet = setMap[btn.dataset.filterGroup];
  if (!targetSet) return false;
  const value = btn.dataset.filterValue || btn.dataset.value;
  if (targetSet.has(value)) targetSet.delete(value);
  else targetSet.add(value);
  const pressed = targetSet.has(value);
  btn.setAttribute('aria-pressed', String(pressed));
  btn.classList.toggle('is-checked', pressed);
  applyLootFilters(state);
  return true;
}

function pushLootUrl(state) {
  const url = `/loot?view=${state.lootView}&raid=${state.lootRaid}`;
  try { window.history.pushState({ route: url }, '', url); } catch { /* history unavailable (tests) */ }
}

function handleLootNavClick(e, state) {
  const link = e.target.closest?.('a.loot-nav-link[data-route]');
  if (!link) return false;
  const route = link.getAttribute('data-route') || '';
  if (!route.startsWith('/loot')) return false;
  e.preventDefault();
  e.stopPropagation();
  const params = new URLSearchParams(route.includes('?') ? route.slice(route.indexOf('?') + 1) : '');
  const view = params.get('view');
  const raid = params.get('raid');
  if (view) state.lootView = view;
  if (raid) state.lootRaid = raid;
  pushLootUrl(state);
  renderLootView(state);
  return true;
}

function handleBossJumpClick(e, state) {
  const btn = e.target.closest?.('[data-boss-jump]');
  if (!btn || !handleBossJump(state, btn)) return false;
  pushLootUrl(state);
  renderLootView(state, { force: true });
  return true;
}

function handleToggleButtonsClick(e, state) {
  if (e.target.id === 'toggleLootFiltersBtn') { toggleFilterDrawer(state); return true; }
  if (e.target.id === 'resetLootFiltersBtn') { resetAllLootFilters(state); return true; }
  return false;
}

function handleRowClick(e, state) {
  const row = e.target.closest?.('tr.loot-drop-row');
  if (!row || e.target.closest('a, button')) return false;
  const btn = row.querySelector('.toggle-loot-expand-btn');
  return btn ? toggleExpandButton(btn, state) : false;
}

function toggleFilterDrawer(state) {
  state.lootFiltersOpen = !state.lootFiltersOpen;
  const drawer = document.getElementById('lootFilterDrawer');
  const btn = document.getElementById('toggleLootFiltersBtn');
  if (drawer) drawer.hidden = !state.lootFiltersOpen;
  if (btn) btn.setAttribute('aria-expanded', String(state.lootFiltersOpen));
}

function applyLootChange(state, t, f) {
  if (t.id === 'lootPlayerFilter') f.player = t.value;
  else if (t.id === 'lootBisOnly') f.bisOnly = t.checked;
  else if (t.id === 'lootUpgradesOnly') f.upgradesOnly = t.checked;
  else if (t.id === 'lootHideOwned') f.hideOwned = t.checked;
  else return false;
  return true;
}

export function wireLootEvents(state) {
  const panel = document.getElementById('panel-loot');
  if (!panel) return;
  ensureLootFilterDefaults(state);
  wireGuildDropsEvents(state);

  panel.addEventListener('input', (e) => {
    if (e.target.id !== 'lootSearch') return;
    state.lootFilters.search = e.target.value;
    applyLootFilters(state);
  });

  panel.addEventListener('change', (e) => {
    const f = ensureLootFilterDefaults(state);
    if (!applyLootChange(state, e.target, f)) return;
    applyLootFilters(state);
  });

  panel.addEventListener('toggle', (e) => {
    if (e.target.id === 'weightsFormulaPanel') state.showLootWeights = e.target.open;
  }, true);

  panel.addEventListener('click', (e) => {
    if (handleLootNavClick(e, state)) return;
    if (handleBossJumpClick(e, state)) return;
    if (handleToggleButtonsClick(e, state)) return;
    const pill = e.target.closest?.('button[data-filter-group]');
    if (pill && togglePillButton(pill, state)) return;
    const expBtn = e.target.closest?.('.toggle-loot-expand-btn');
    if (expBtn && toggleExpandButton(expBtn, state)) return;
    handleRowClick(e, state);
  });
}

function toggleExpandButton(btn, state) {
  const entry = rowIndex.find((e) => String(e.id) === String(btn.dataset.dropId));
  if (!entry?.subEl) return false;
  const expanded = btn.getAttribute('aria-expanded') !== 'true';
  btn.setAttribute('aria-expanded', String(expanded));
  entry.subEl.hidden = !expanded || entry.el.hidden;
  btn.textContent = expanded ? 'Collapse' : `Expand (${entry.subEl.querySelectorAll('tbody tr').length})`;
  return true;
}
