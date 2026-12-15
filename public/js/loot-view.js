import { escapeHtml, renderPlayerProfileLink, verdictClass } from './dom-helpers.js';

const LOOT_VERDICT_CLASS = {
  '#1 BiS Priority': 'verdict-bis',
  'Major Upgrade': 'verdict-major',
  'Moderate Upgrade': 'verdict-moderate',
  'Token / Manual LC': 'verdict-token',
  Sidegrade: 'verdict-sidegrade',
};

function computeTopBisHolders(drops) {
  const counts = new Map();
  for (const d of drops || []) {
    const top = d.rankings?.[0];
    if (!top || top.verdict !== '#1 BiS Priority') continue;
    counts.set(top.name, (counts.get(top.name) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3);
}

function buildWeightsPanelHtml(loot) {
  const w = loot.weightsLegend || {};
  const entries = [
    ['Tank', w.TANK, 'Def 12.0 · Dodge/Parry/Block% 9.0 · Hit/Exp% 10.0 · Stam 0.55 · Armor 0.025 · Str 0.45 · Feral Agi 0.70'],
    ['Healer', w.HEALER, 'Heal 1.00 · MP5 2.2 · Spirit 0.55 · Int 0.40 · Crit% 6.0 · Stam 0.12 · Hybrid SP 0.85'],
    ['Melee DPS', w.MELEE, 'AP 1.00 · Str 1.00 (Enh 0.65 / Rogue 0.30) · Agi 0.55 (Rogue 1.15) · Hit/Exp% 15.0 · Crit% 13.0 · WpnDPS 2.0 (OH 0.8x)'],
    ['Caster DPS', w.CASTER, 'SP 1.00 · Hit% 17.0 · Crit% 11.0 · MP5 0.9 · Int 0.38 · Spi 0.18 (SPriest 0.45) · School SP 1.00'],
    ['Hunter', w.HUNTER, 'AP 1.00 · Agi 1.15 · Hit% 15.0 · Crit% 13.0 · Ranged WpnDPS 2.0 · Stam 0.08'],
  ];
  return `
    <section id="weightsFormulaPanel" class="loot-formula-panel" hidden>
      <div class="prep-summary-row">
        <div>
          <h3 style="margin:0;font-size:15px;">Transparent Loot Council Point Formula</h3>
          <p class="section-sub" style="margin:2px 0 0;">
            Rating Divisor: <strong>${escapeHtml(loot.ratingDivisor || 10)} rating = 1%</strong> &middot;
            Gates: (1) Class restriction, (2) Armor/Weapon proficiency (Skill tomes excluded), (3) Defense &rarr; Tank / Healing-dominant &rarr; Healer.
            Tokens &amp; Libram flagged <strong>Token / Manual LC</strong>.
          </p>
        </div>
      </div>
      <div class="loot-formula-grid">
        ${entries.map(([name, _obj, desc]) => `<div class="loot-weight-box"><h4>${escapeHtml(name)}</h4><div>${escapeHtml(desc)}</div></div>`).join('')}
      </div>
    </section>
  `;
}

function buildLootKpis(loot) {
  const drops = loot.drops || [];
  const bosses = loot.bosses || [];
  const topHolders = computeTopBisHolders(drops);
  const topStr = topHolders.map(([n, c]) => `${escapeHtml(n)} (${c})`).join(' · ') || 'None';
  return `
    <section class="kpi-grid" aria-label="Loot Council Summary">
      <article class="kpi-card">
        <div class="kpi-label">Hyjal Drops Ranked</div>
        <div class="kpi-value">${drops.length} Drops</div>
        <div class="kpi-sub">Live Wowhead Forever dataEnv=16 stats</div>
      </article>
      <article class="kpi-card">
        <div class="kpi-label">Bosses Covered</div>
        <div class="kpi-value">${bosses.length} Bosses</div>
        <div class="kpi-sub">Gatekeeper through Finale (Valdrus)</div>
      </article>
      <article class="kpi-card">
        <div class="kpi-label">Top #1 BiS Holders</div>
        <div class="kpi-value kpi-value-sm">${topStr}</div>
        <div class="kpi-sub">Most #1 delta upgrade priorities</div>
      </article>
      <article class="kpi-card">
        <div class="kpi-label">Point Formula</div>
        <div class="kpi-value kpi-value-sm">${escapeHtml(loot.ratingDivisor || 10)} Rating = 1%</div>
        <div class="kpi-sub"><button id="toggleWeightsBtn" type="button" class="btn btn-subtle btn-sm">Transparent Weights</button></div>
      </article>
    </section>
  `;
}

function buildFilterOptions(loot, players) {
  const bosses = (loot.bosses || [])
    .map((b) => `<option value="${escapeHtml(b.id)}">#${b.order} ${escapeHtml(b.name)}</option>`)
    .join('');
  const slots = [...new Set((loot.drops || []).map((d) => d.slot).filter(Boolean))].sort();
  const slotOpts = slots.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s.replace('_', ' '))}</option>`).join('');
  const subclasses = [...new Set((loot.drops || []).map((d) => d.itemSubclass).filter(Boolean))].sort();
  const subOpts = subclasses.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
  const playerOpts = [...(players || [])]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((p) => `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)} (${escapeHtml(p.className)})</option>`)
    .join('');
  return { bosses, slotOpts, subOpts, playerOpts };
}

function buildLootControlsHtml(loot, players, f) {
  const { bosses, slotOpts, subOpts, playerOpts } = buildFilterOptions(loot, players);
  return `
    <div class="controls-bar">
      <div class="control-group search-group">
        <label for="lootSearch" class="sr-only">Search Hyjal drops, bosses, stats, or raiders</label>
        <input id="lootSearch" type="search" value="${escapeHtml(f.search)}" placeholder="Search drop, boss, stat, or player..." autocomplete="off" />
      </div>
      <div class="control-group">
        <label for="lootBossFilter" class="control-label">Boss</label>
        <select id="lootBossFilter"><option value="ALL">All 13 Bosses</option>${bosses}</select>
      </div>
      <div class="control-group">
        <label for="lootSlotFilter" class="control-label">Slot</label>
        <select id="lootSlotFilter"><option value="ALL">All Slots</option>${slotOpts}</select>
      </div>
      <div class="control-group">
        <label for="lootSubclassFilter" class="control-label">Type</label>
        <select id="lootSubclassFilter"><option value="ALL">All Types</option>${subOpts}</select>
      </div>
      <div class="control-group">
        <label for="lootPlayerFilter" class="control-label">Player</label>
        <select id="lootPlayerFilter"><option value="ALL">All 19 Raiders</option>${playerOpts}</select>
      </div>
      <button id="resetLootFiltersBtn" type="button" class="btn btn-subtle">Reset</button>
    </div>
  `;
}

function formatDeltaPts(val) {
  const sign = val >= 0 ? '+' : '';
  const cls = val > 0 ? 'loot-delta-pos' : 'loot-delta-neg';
  return `<span class="${cls}">${sign}${val.toFixed(1)} pts</span>`;
}

function buildRankingRowHtml(r, playerByName) {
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
    <tr>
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

function getVisibleRankings(drop, state) {
  const playerFilter = state.lootFilters.player;
  const all = drop.rankings || [];
  if (playerFilter !== 'ALL') return all.filter((r) => r.name === playerFilter);
  return state.expandedLootDrops.has(drop.id) ? all : all.slice(0, 5);
}

function buildDropTableHtml(drop, visibleRankings, playerByName) {
  if (!visibleRankings.length) {
    return `<p class="section-sub">${escapeHtml(drop.note || 'No main-spec eligible raider in current 19-player roster.')}</p>`;
  }
  const rows = visibleRankings.map((r) => buildRankingRowHtml(r, playerByName)).join('');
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

function buildDropCardHtml(drop, state, playerByName) {
  const visibleRankings = getVisibleRankings(drop, state);
  const allLen = (drop.rankings || []).length;
  const isExpanded = state.expandedLootDrops.has(drop.id);
  const qCls = drop.quality === 'EPIC' ? 'loot-pill-epic' : 'loot-pill-rare';
  const wowheadUrl = `https://www.wowhead.com/forever/item=${encodeURIComponent(drop.id)}`;
  const statPills = (drop.keyStats || []).map((st) => `<span class="loot-pill loot-pill-stat">${escapeHtml(st)}</span>`).join('');
  const effectsNote = drop.equipEffects?.length
    ? `<div class="loot-effects-note">${escapeHtml(drop.equipEffects.join(' · '))}</div>`
    : '';
  const subTxt = drop.itemSubclass ? ` / ${escapeHtml(drop.itemSubclass)}` : '';
  const showMoreBtn = state.lootFilters.player === 'ALL' && allLen > 5
    ? `<div class="loot-card-footer"><button type="button" class="btn btn-subtle btn-sm toggle-loot-expand-btn" data-drop-id="${drop.id}">${isExpanded ? 'Show Top 5' : `Show all ${allLen} eligible`}</button></div>`
    : '';

  return `
    <article class="loot-card" data-drop-id="${drop.id}">
      <div class="loot-card-head">
        <div class="loot-item-title-row">
          <a class="loot-item-link" href="${wowheadUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(drop.name)} &nearr;</a>
          <span class="loot-pill loot-pill-boss">#${drop.bossOrder} ${escapeHtml(drop.bossName)}</span>
          <span class="loot-pill ${qCls}">${escapeHtml(drop.quality || 'RARE')} &middot; iLvl ${escapeHtml(drop.ilvl || '?')}</span>
          <span class="loot-pill">${escapeHtml(drop.slot.replace('_', ' '))}${subTxt}</span>
        </div>
        <div class="loot-meta-pills">${statPills}</div>
      </div>
      ${effectsNote}
      ${buildDropTableHtml(drop, visibleRankings, playerByName)}
      ${showMoreBtn}
    </article>
  `;
}

function dropSearchText(d) {
  const names = (d.rankings || []).map((r) => r.name);
  const stats = d.keyStats || [];
  return [d.name, d.bossName, d.slot, d.itemSubclass || '', ...stats, ...names].join(' ').toLowerCase();
}

function matchesDropFilter(d, f, q) {
  if (f.boss !== 'ALL' && d.bossId !== f.boss) return false;
  if (f.slot !== 'ALL' && d.slot !== f.slot) return false;
  if (f.subclass !== 'ALL' && d.itemSubclass !== f.subclass) return false;
  if (f.player !== 'ALL' && !(d.rankings || []).some((r) => r.name === f.player)) return false;
  return q ? dropSearchText(d).includes(q) : true;
}

function filterDrops(drops, f) {
  const q = f.search.trim().toLowerCase();
  const filtered = (drops || []).filter((d) => matchesDropFilter(d, f, q));

  if (f.player !== 'ALL') {
    filtered.sort((a, b) => {
      const da = a.rankings.find((r) => r.name === f.player)?.deltaPts ?? -999;
      const db = b.rankings.find((r) => r.name === f.player)?.deltaPts ?? -999;
      return db - da;
    });
  }
  return filtered;
}

export function renderLootView(state) {
  const panel = document.getElementById('panel-loot');
  if (!panel) return;
  if (!state.loot) {
    panel.innerHTML = '<div class="loot-card"><p class="section-sub">Loading Hyjal Summit Loot Council rankings...</p></div>';
    return;
  }

  const loot = state.loot;
  const players = state.audit?.players || [];
  const f = state.lootFilters;
  const playerByName = new Map(players.map((p) => [p.name, p]));
  const filtered = filterDrops(loot.drops, f);

  panel.innerHTML = `
    ${buildLootKpis(loot)}
    ${buildWeightsPanelHtml(loot)}
    ${buildLootControlsHtml(loot, players, f)}
    <div class="table-meta-bar">
      <span id="lootVisibleCount">Showing ${filtered.length} of ${loot.drops.length} Hyjal drops</span>
      <span class="hint-text">Select a Player to sort all eligible Hyjal drops by their personal +&Delta; impact</span>
    </div>
    <div id="lootDropsList" class="loot-drops-list">
      ${filtered.length ? filtered.map((d) => buildDropCardHtml(d, state, playerByName)).join('') : '<div class="loot-card"><p class="section-sub">No drops match your current filters.</p></div>'}
    </div>
  `;

  document.getElementById('lootBossFilter').value = f.boss;
  document.getElementById('lootSlotFilter').value = f.slot;
  document.getElementById('lootSubclassFilter').value = f.subclass;
  document.getElementById('lootPlayerFilter').value = f.player;
  const formula = document.getElementById('weightsFormulaPanel');
  if (formula) formula.hidden = !state.showLootWeights;
}

export function wireLootEvents(state) {
  const panel = document.getElementById('panel-loot');
  if (!panel) return;

  panel.addEventListener('input', (e) => {
    if (e.target.id === 'lootSearch') {
      state.lootFilters.search = e.target.value;
      renderLootView(state);
      const input = document.getElementById('lootSearch');
      if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
    }
  });

  panel.addEventListener('change', (e) => {
    const idMap = { lootBossFilter: 'boss', lootSlotFilter: 'slot', lootSubclassFilter: 'subclass', lootPlayerFilter: 'player' };
    const key = idMap[e.target.id];
    if (key) {
      state.lootFilters[key] = e.target.value;
      renderLootView(state);
    }
  });

  panel.addEventListener('click', (e) => {
    if (e.target.id === 'toggleWeightsBtn') {
      state.showLootWeights = !state.showLootWeights;
      const formula = document.getElementById('weightsFormulaPanel');
      if (formula) formula.hidden = !state.showLootWeights;
      return;
    }
    if (e.target.id === 'resetLootFiltersBtn') {
      state.lootFilters = { search: '', boss: 'ALL', slot: 'ALL', subclass: 'ALL', player: 'ALL' };
      renderLootView(state);
      return;
    }
    const expBtn = e.target.closest('.toggle-loot-expand-btn');
    if (expBtn) {
      const id = Number(expBtn.dataset.dropId);
      if (state.expandedLootDrops.has(id)) state.expandedLootDrops.delete(id);
      else state.expandedLootDrops.add(id);
      renderLootView(state);
    }
  });
}
