import { escapeHtml, renderPlayerProfileLink, verdictClass } from './dom-helpers.js';
import {
  SLOT_FILTERS,
  TYPE_FILTERS,
  getShortBossName,
  getTypeFilterGroup,
  normalizeSlotFilterKey,
  renderWowIconImg,
} from './loot-icons.js';
import { initLootTooltip, hideLootTooltip } from './loot-tooltip.js';

const LOOT_VERDICT_CLASS = {
  '#1 BiS Priority': 'verdict-bis',
  'Major Upgrade': 'verdict-major',
  'Moderate Upgrade': 'verdict-moderate',
  'Minor Upgrade': 'verdict-moderate',
  'Token / Manual LC': 'verdict-token',
  'Keep Current': 'verdict-sidegrade',
  Sidegrade: 'verdict-sidegrade',
};

let mountedLootData = null;
let cardIndex = [];
let listEl = null;
let countEl = null;
let emptyEl = null;
let lastSortedPlayer = 'ALL';

function computeTopBisHolders(drops) {
  const counts = new Map();
  for (const d of drops || []) {
    const top = d.rankings?.[0];
    if (!top || top.verdict !== '#1 BiS Priority') continue;
    counts.set(top.name, (counts.get(top.name) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3);
}

function buildWeightsPanelHtml(loot) {
  const rows = [
    ['Tank', 'Def 12.0 · Stam 1.2 · Armor 0.04 · Dodge/Parry/Block% 9.0 · BlkVal 0.35 · Agi 0.45 (Feral 0.85) · Str 0.45 · AP 0.30 · Hit/Exp% 8.0 · Crit% 4.0 · SP/Int/MP5 0'],
    ['Healer', 'Heal 1.00 · SP 0.85 · MP5 2.2 · Spi 0.55 (Resto Druid 0.85) · Int 0.45 · Crit% 6.0 · Stam 0.12 · Hit/Str/Agi/AP/Def 0'],
    ['Melee DPS', 'AP 1.00 · Str 1.00 (Enh 0.65 / Rogue 0.30) · Agi 0.55 (Rogue 1.15) · Hit/Exp% 15.0 · Crit% 13.0 · WpnDPS 2.0 (OH 0.8x) · Pure SP/Int/MP5 0 · Ret/Enh Mail/Plate/Wpn/Jewel: SP 0.30 / Int 0.12 / MP5 0.20'],
    ['Caster DPS', 'SP 1.00 · Hit% 17.0 · Crit% 11.0 · MP5 0.9 · Int 0.38 · Spi 0.18 (SPriest 0.45) · School SP 1.00 · Str/Agi/AP/Def/Avoid 0'],
    ['Hunter', 'AP 1.00 · Agi 1.15 · Hit% 15.0 · Crit% 13.0 · Ranged WpnDPS 2.0 · Int 0.15 · Stam 0.08 · SP/Heal/Str/Spi/Def 0'],
  ].map(([n, d]) => `<div class="loot-weight-box"><h4>${escapeHtml(n)}</h4><div>${escapeHtml(d)}</div></div>`).join('');
  return `<section id="weightsFormulaPanel" class="loot-formula-panel" hidden>
    <div class="prep-summary-row"><div>
      <h3 style="margin:0;font-size:15px;">Transparent Loot Council Point Formula</h3>
      <p class="section-sub" style="margin:2px 0 0;">Rating Divisor: <strong>${escapeHtml(loot.ratingDivisor || 10)} rating = 1%</strong> &middot; Gates: (1) Class &amp; Relic locks (Libram/Idol/Totem), (2) Armor/Weapon proficiency (Prot Warrior excluded from 2H), (3) Item-Archetype Gate (Tank / Healer-Only / Caster-Healer / Physical) &amp; zero cross-role stat leakage.</p>
    </div></div>
    <div class="loot-formula-grid">${rows}</div>
  </section>`;
}

function buildLootKpis(loot) {
  const drops = loot.drops || [];
  const bosses = loot.bosses || [];
  const topStr = computeTopBisHolders(drops).map(([n, c]) => `${escapeHtml(n)} (${c})`).join(' · ') || 'None';
  return `<section class="kpi-grid" aria-label="Loot Council Summary">
    <article class="kpi-card"><div class="kpi-label">Hyjal Drops Ranked</div><div class="kpi-value">${drops.length} Drops</div><div class="kpi-sub">Live Wowhead Forever dataEnv=16 stats</div></article>
    <article class="kpi-card"><div class="kpi-label">Bosses Covered</div><div class="kpi-value">${bosses.length} Bosses</div><div class="kpi-sub">Gatekeeper through Finale (Valdrus)</div></article>
    <article class="kpi-card"><div class="kpi-label">Top #1 BiS Holders</div><div class="kpi-value kpi-value-sm">${topStr}</div><div class="kpi-sub">Most #1 delta upgrade priorities</div></article>
    <article class="kpi-card"><div class="kpi-label">Point Formula</div><div class="kpi-value kpi-value-sm">${escapeHtml(loot.ratingDivisor || 10)} Rating = 1%</div><div class="kpi-sub"><button id="toggleWeightsBtn" type="button" class="btn btn-subtle btn-sm">Transparent Weights</button></div></article>
  </section>`;
}

function renderFilterPill(group, value, checked, mediaHtml, label) {
  return `<label class="loot-filter-pill${checked ? ' is-checked' : ''}" data-filter-pill="${group}">` +
    `<input type="checkbox" class="loot-pill-check" data-filter-group="${group}" value="${escapeHtml(value)}"${checked ? ' checked' : ''} />` +
    `${mediaHtml}<span>${escapeHtml(label)}</span></label>`;
}

function buildBossPillsHtml(bosses, selectedBosses) {
  return (bosses || []).map((b) => {
    const img = `<img class="loot-pill-boss-img" src="${escapeHtml(b.bossImage || '')}" alt="" width="20" height="20" loading="lazy" decoding="async" />`;
    return renderFilterPill('boss', b.id, selectedBosses.has(b.id), img, `#${b.order} ${getShortBossName(b)}`);
  }).join('');
}

function buildSlotPillsHtml(selectedSlots) {
  return SLOT_FILTERS.map((s) =>
    renderFilterPill('slot', s.key, selectedSlots.has(s.key), renderWowIconImg(s.icon, '', 16, 'loot-pill-icon'), s.label)
  ).join('');
}

function buildTypePillsHtml(selectedTypes) {
  return TYPE_FILTERS.map((t) =>
    renderFilterPill('type', t.key, selectedTypes.has(t.key), renderWowIconImg(t.icon, '', 16, 'loot-pill-icon'), t.label)
  ).join('');
}

function buildLootControlsHtml(loot, players, f) {
  const playerOpts = [...(players || [])]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((p) => `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)} (${escapeHtml(p.className)})</option>`)
    .join('');

  return `
    <div class="loot-controls-stack">
      <div class="controls-bar loot-toolbar-row">
        <div class="control-group search-group">
          <label for="lootSearch" class="sr-only">Search Hyjal drops, bosses, stats, or raiders</label>
          <input id="lootSearch" type="search" value="${escapeHtml(f.search)}" placeholder="Search drop, boss, stat, or player..." autocomplete="off" />
        </div>
        <div class="control-group">
          <label for="lootPlayerFilter" class="control-label">Player</label>
          <select id="lootPlayerFilter"><option value="ALL">All 19 Raiders</option>${playerOpts}</select>
        </div>
        <label class="toggle-chip">
          <input id="lootBisOnly" type="checkbox"${f.bisOnly ? ' checked' : ''} />
          <span>#1 BiS Only</span>
        </label>
        <label class="toggle-chip">
          <input id="lootUpgradesOnly" type="checkbox"${f.upgradesOnly ? ' checked' : ''} />
          <span>Upgrades Only (&gt;0 pts)</span>
        </label>
        <button id="resetLootFiltersBtn" type="button" class="btn btn-subtle">Clear All</button>
      </div>
      <div class="loot-filter-panel" aria-label="Loot Multi-Select Filters">
        <div class="loot-filter-row">
          <span class="loot-filter-label">Bosses</span>
          <div class="loot-filter-pills">${buildBossPillsHtml(loot.bosses, f.bosses)}</div>
        </div>
        <div class="loot-filter-row">
          <span class="loot-filter-label">Slots</span>
          <div class="loot-filter-pills">${buildSlotPillsHtml(f.slots)}</div>
        </div>
        <div class="loot-filter-row">
          <span class="loot-filter-label">Type</span>
          <div class="loot-filter-pills">${buildTypePillsHtml(f.types)}</div>
        </div>
      </div>
    </div>
  `;
}

function formatDeltaPts(val) {
  const sign = val >= 0 ? '+' : '';
  const cls = val > 0 ? 'loot-delta-pos' : 'loot-delta-neg';
  return `<span class="${cls}">${sign}${val.toFixed(1)} pts</span>`;
}

function buildRankingRowHtml(r, idx, playerByName) {
  const pObj = playerByName.get(r.name) || { name: r.name, slug: r.slug, className: r.className };
  const vCls = LOOT_VERDICT_CLASS[r.verdict] || verdictClass(r.verdict);
  const ilvlTxt = r.currentIlvl ? ` (iLvl ${escapeHtml(r.currentIlvl)})` : '';
  const bdHtml = `
    <span class="loot-breakdown-pills">
      <span class="loot-sub-pill">DPS ${r.deltaDpsPts >= 0 ? '+' : ''}${r.deltaDpsPts.toFixed(1)}</span>
      <span class="loot-sub-pill">HPS ${r.deltaHpsPts >= 0 ? '+' : ''}${r.deltaHpsPts.toFixed(1)}</span>
      <span class="loot-sub-pill">Surv ${r.deltaSurvPts >= 0 ? '+' : ''}${r.deltaSurvPts.toFixed(1)}</span>
    </span>
  `;
  return `
    <tr data-player-name="${escapeHtml(r.name)}" data-rank-idx="${idx}"${idx >= 5 ? ' hidden' : ''}>
      <td class="col-rank">#${r.rank}</td>
      <td>${renderPlayerProfileLink(pObj)}<div class="player-sub">${escapeHtml(r.roleLabel)} &middot; ${escapeHtml(r.specLabel)}</div></td>
      <td><strong>${escapeHtml(r.currentItem)}</strong>${ilvlTxt}</td>
      <td>${formatDeltaPts(r.deltaPts)}</td>
      <td>${bdHtml}</td>
      <td><span class="verdict-badge ${vCls}">${escapeHtml(r.verdict)}</span></td>
      <td>${escapeHtml(r.reason)}</td>
    </tr>
  `;
}

function buildDropTableHtml(drop, playerByName) {
  const all = drop.rankings || [];
  if (!all.length) {
    return `<p class="section-sub">${escapeHtml(drop.note || 'No main-spec eligible raider in current 19-player roster.')}</p>`;
  }
  const rows = all.map((r, idx) => buildRankingRowHtml(r, idx, playerByName)).join('');
  return `
    <div class="table-scroll">
      <table class="audit-table loot-rank-table">
        <thead>
          <tr>
            <th scope="col" class="col-rank">#</th>
            <th scope="col">Raider</th>
            <th scope="col">Current Slot Item</th>
            <th scope="col">&Delta; Impact</th>
            <th scope="col">DPS / HPS / Surv</th>
            <th scope="col">Verdict</th>
            <th scope="col">Why</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function buildDropCardMeta(drop) {
  const isEpic = drop.quality === 'EPIC';
  return {
    qCls: isEpic ? 'loot-pill-epic' : 'loot-pill-rare',
    iconCls: isEpic ? 'loot-icon-epic' : 'loot-icon-rare',
    wowheadUrl: `https://www.wowhead.com/forever/item=${encodeURIComponent(drop.id)}`,
    statPills: (drop.keyStats || []).map((st) => `<span class="loot-pill loot-pill-stat">${escapeHtml(st)}</span>`).join(''),
    effectsNote: drop.equipEffects?.length ? `<div class="loot-effects-note">${escapeHtml(drop.equipEffects.join(' · '))}</div>` : '',
    subTxt: drop.itemSubclass ? ` / ${escapeHtml(drop.itemSubclass)}` : '',
    slotTxt: escapeHtml((drop.slot || '').replace('_', ' ')),
  };
}

function buildDropCardHtml(drop, playerByName) {
  const allLen = (drop.rankings || []).length;
  const m = buildDropCardMeta(drop);
  const showMoreBtn = allLen > 5
    ? `<div class="loot-card-footer"><button type="button" class="btn btn-subtle btn-sm toggle-loot-expand-btn" data-drop-id="${drop.id}">Show all ${allLen} eligible</button></div>`
    : '';

  return `
    <article class="loot-card" data-drop-id="${drop.id}">
      <div class="loot-card-head">
        <div class="loot-item-title-row">
          <img class="loot-item-icon ${m.iconCls}" src="${escapeHtml(drop.icon || '')}" alt="" width="36" height="36" loading="lazy" decoding="async" data-loot-tip="${drop.id}" />
          <a class="loot-item-link" data-loot-tip="${drop.id}" href="${m.wowheadUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(drop.name)} &nearr;</a>
          <span class="loot-pill ${m.qCls}">${escapeHtml(drop.quality || 'RARE')} &middot; iLvl ${escapeHtml(drop.ilvl || '?')}</span>
          <span class="loot-pill">${m.slotTxt}${m.subTxt}</span>
        </div>
        <div class="loot-boss-right">
          <span class="loot-pill loot-pill-boss">
            <img class="loot-boss-thumb" src="${escapeHtml(drop.bossImage || '')}" alt="" width="22" height="22" loading="lazy" decoding="async" />
            #${drop.bossOrder} ${escapeHtml(drop.bossName)}
          </span>
        </div>
      </div>
      <div class="loot-meta-pills">${m.statPills}</div>
      ${m.effectsNote}
      ${buildDropTableHtml(drop, playerByName)}
      ${showMoreBtn}
    </article>
  `;
}

function buildSearchText(d) {
  const names = (d.rankings || []).map((r) => r.name);
  const stats = d.keyStats || [];
  return [d.name, d.bossName, d.slot, d.itemSubclass || '', ...stats, ...names].join(' ').toLowerCase();
}

function buildCardIndex(drops) {
  const cards = listEl.querySelectorAll('.loot-card');
  cardIndex = [];
  for (let i = 0; i < drops.length; i += 1) {
    const d = drops[i];
    const el = cards[i];
    const rankings = d.rankings || [];
    const playerDeltaMap = new Map();
    let hasPositiveUpgrade = false;
    for (const r of rankings) {
      playerDeltaMap.set(r.name, r.deltaPts);
      if (r.deltaPts > 0) hasPositiveUpgrade = true;
    }
    const top = rankings[0];
    cardIndex.push({
      id: d.id,
      order: i,
      bossId: d.bossId,
      slotKey: normalizeSlotFilterKey(d.slot),
      typeGroup: getTypeFilterGroup(d.itemSubclass),
      searchText: buildSearchText(d),
      playerDeltaMap,
      topBisPlayer: top?.verdict === '#1 BiS Priority' ? top.name : null,
      hasBis: top?.verdict === '#1 BiS Priority',
      hasPositiveUpgrade,
      el,
      rows: [...el.querySelectorAll('tbody tr')],
      footerEl: el.querySelector('.loot-card-footer'),
      expandBtn: el.querySelector('.toggle-loot-expand-btn'),
    });
  }
}

function syncCardRowsForPlayer(entry, player, isExpanded) {
  const isAll = player === 'ALL';
  for (let j = 0; j < entry.rows.length; j += 1) {
    const tr = entry.rows[j];
    const hide = isAll ? !isExpanded && j >= 5 : tr.dataset.playerName !== player;
    if (tr.hidden !== hide) tr.hidden = hide;
  }
  if (entry.footerEl) entry.footerEl.hidden = !isAll;
}

function reorderCardsForPlayer(player, state) {
  const sorted = [...cardIndex];
  if (player === 'ALL') {
    sorted.sort((a, b) => a.order - b.order);
  } else {
    sorted.sort((a, b) => (b.playerDeltaMap.get(player) ?? -999) - (a.playerDeltaMap.get(player) ?? -999) || a.order - b.order);
  }
  const frag = document.createDocumentFragment();
  for (const entry of sorted) {
    syncCardRowsForPlayer(entry, player, state.expandedLootDrops.has(entry.id));
    frag.appendChild(entry.el);
  }
  listEl.appendChild(frag);
  lastSortedPlayer = player;
}

function matchesPlayerAndFlags(entry, f) {
  if (f.player === 'ALL') {
    if (f.bisOnly && !entry.hasBis) return false;
    return !f.upgradesOnly || entry.hasPositiveUpgrade;
  }
  const delta = entry.playerDeltaMap.get(f.player);
  if (delta === undefined) return false;
  if (f.bisOnly && entry.topBisPlayer !== f.player) return false;
  return !f.upgradesOnly || delta > 0;
}

function matchesEntry(entry, f, q, hasBoss, hasSlot, hasType) {
  if (hasBoss && !f.bosses.has(entry.bossId)) return false;
  if (hasSlot && !f.slots.has(entry.slotKey)) return false;
  if (hasType && !f.types.has(entry.typeGroup)) return false;
  if (!matchesPlayerAndFlags(entry, f)) return false;
  return !q || entry.searchText.includes(q);
}

export function applyLootFilters(state) {
  if (!listEl) return 0;
  const f = state.lootFilters;
  if (f.player !== lastSortedPlayer) reorderCardsForPlayer(f.player, state);

  const q = f.search.trim().toLowerCase();
  const hasBoss = f.bosses.size > 0;
  const hasSlot = f.slots.size > 0;
  const hasType = f.types.size > 0;
  let visible = 0;

  for (let i = 0; i < cardIndex.length; i += 1) {
    const entry = cardIndex[i];
    const hide = !matchesEntry(entry, f, q, hasBoss, hasSlot, hasType);
    if (entry.el.hidden !== hide) entry.el.hidden = hide;
    if (!hide) visible += 1;
  }

  if (countEl) countEl.textContent = `Showing ${visible} of ${cardIndex.length} Hyjal drops`;
  if (emptyEl) emptyEl.hidden = visible > 0;
  hideLootTooltip();
  return visible;
}

export function renderLootView(state) {
  const panel = document.getElementById('panel-loot');
  if (!panel) return;
  if (!state.loot) {
    panel.innerHTML = '<div class="loot-card"><p class="section-sub">Loading Hyjal Summit Loot Council rankings...</p></div>';
    return;
  }
  if (mountedLootData === state.loot && listEl) {
    applyLootFilters(state);
    return;
  }

  const loot = state.loot;
  const players = state.audit?.players || [];
  const f = state.lootFilters;
  const playerByName = new Map(players.map((p) => [p.name, p]));
  const drops = loot.drops || [];

  panel.innerHTML = `
    ${buildLootKpis(loot)}
    ${buildWeightsPanelHtml(loot)}
    ${buildLootControlsHtml(loot, players, f)}
    <div class="table-meta-bar">
      <span id="lootVisibleCount">Showing ${drops.length} of ${drops.length} Hyjal drops</span>
      <span class="hint-text">Hover any item icon or name for WoW stats tooltip &middot; Click checkboxes for instant multi-select</span>
    </div>
    <div id="lootDropsList" class="loot-drops-list">
      ${drops.map((d) => buildDropCardHtml(d, playerByName)).join('')}
    </div>
    <div id="lootEmptyState" class="loot-card" hidden><p class="section-sub">No drops match your current filters.</p></div>
  `;

  listEl = document.getElementById('lootDropsList');
  countEl = document.getElementById('lootVisibleCount');
  emptyEl = document.getElementById('lootEmptyState');
  document.getElementById('lootPlayerFilter').value = f.player;
  const formula = document.getElementById('weightsFormulaPanel');
  if (formula) formula.hidden = !state.showLootWeights;

  mountedLootData = loot;
  lastSortedPlayer = 'ALL';
  buildCardIndex(drops);
  initLootTooltip(drops);
  applyLootFilters(state);
}

function handlePillCheckboxChange(target, state) {
  const group = target.dataset.filterGroup;
  const setMap = { boss: state.lootFilters.bosses, slot: state.lootFilters.slots, type: state.lootFilters.types };
  const targetSet = setMap[group];
  if (!targetSet) return false;
  if (target.checked) targetSet.add(target.value);
  else targetSet.delete(target.value);
  target.closest('.loot-filter-pill')?.classList.toggle('is-checked', target.checked);
  applyLootFilters(state);
  return true;
}

function resetAllLootFilters(panel, state) {
  const f = state.lootFilters;
  f.search = '';
  f.bosses.clear();
  f.slots.clear();
  f.types.clear();
  f.player = 'ALL';
  f.bisOnly = false;
  f.upgradesOnly = false;

  const search = document.getElementById('lootSearch');
  const playerSel = document.getElementById('lootPlayerFilter');
  const bisEl = document.getElementById('lootBisOnly');
  const upgEl = document.getElementById('lootUpgradesOnly');
  if (search) search.value = '';
  if (playerSel) playerSel.value = 'ALL';
  if (bisEl) bisEl.checked = false;
  if (upgEl) upgEl.checked = false;

  panel.querySelectorAll('.loot-pill-check').forEach((cb) => {
    cb.checked = false;
    cb.closest('.loot-filter-pill')?.classList.remove('is-checked');
  });
  applyLootFilters(state);
}

export function wireLootEvents(state) {
  const panel = document.getElementById('panel-loot');
  if (!panel) return;

  panel.addEventListener('input', (e) => {
    if (e.target.id === 'lootSearch') {
      state.lootFilters.search = e.target.value;
      applyLootFilters(state);
    }
  });

  panel.addEventListener('change', (e) => {
    const t = e.target;
    if (handlePillCheckboxChange(t, state)) return;
    if (t.id === 'lootPlayerFilter') state.lootFilters.player = t.value;
    else if (t.id === 'lootBisOnly') state.lootFilters.bisOnly = t.checked;
    else if (t.id === 'lootUpgradesOnly') state.lootFilters.upgradesOnly = t.checked;
    else return;
    applyLootFilters(state);
  });

  panel.addEventListener('click', (e) => {
    if (e.target.id === 'toggleWeightsBtn') {
      state.showLootWeights = !state.showLootWeights;
      const formula = document.getElementById('weightsFormulaPanel');
      if (formula) formula.hidden = !state.showLootWeights;
      return;
    }
    if (e.target.id === 'resetLootFiltersBtn') {
      resetAllLootFilters(panel, state);
      return;
    }
    const expBtn = e.target.closest('.toggle-loot-expand-btn');
    if (expBtn) {
      const id = Number(expBtn.dataset.dropId);
      const entry = cardIndex.find((c) => c.id === id);
      if (!entry) return;
      const expanded = !state.expandedLootDrops.has(id);
      if (expanded) state.expandedLootDrops.add(id);
      else state.expandedLootDrops.delete(id);
      syncCardRowsForPlayer(entry, state.lootFilters.player, expanded);
      expBtn.textContent = expanded ? 'Show Top 5' : `Show all ${entry.rows.length} eligible`;
    }
  });
}
