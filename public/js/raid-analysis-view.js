import { escapeHtml, getPlayerSlug } from './dom-helpers.js';
import {
  computeRaidDpsOpportunity,
  filterFightPlayers,
  getMirrorComparisons,
} from '/src/raid-analysis.mjs';
import {
  getClassIconUrl,
  getClassSlug,
  getRoleIconUrl,
  getSpecIconUrl,
  getSpellIconUrl,
  wowIconImg,
} from './wow-visuals.js';

const WIPE_SHORT = {
  kathris: 'Kathris the Haunted',
  'ancient-of-decay': 'Ancient of Decay',
  'time-lost-battalion': 'Time-Lost Battalion',
  bandalar: 'Bandalar',
  'old-gloomlurker': 'Old Gloomlurker',
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ROLE_FILTERS = ['ALL', 'DPS', 'Tank', 'Healer'];

function fmt1(v) {
  return Number.isFinite(v) ? v.toFixed(1) : '—';
}

function fmtInt(v) {
  return Number.isFinite(v) ? Math.round(v).toLocaleString() : '—';
}

function fmtSigned(v) {
  return Number.isFinite(v) ? `+${Math.round(v).toLocaleString()}` : '—';
}

function fmtPct1(v) {
  return Number.isFinite(v) ? `${v.toFixed(1)}%` : '—';
}

function fmtParsePct(v) {
  return v == null || !Number.isFinite(Number(v)) ? '—' : String(Math.round(Number(v)));
}

function dateLabel(iso) {
  const parts = String(iso || '').split('-');
  const month = MONTHS[Number(parts[1]) - 1];
  if (!month || !parts[2]) return 'Dec 15';
  return `${month} ${Number(parts[2])}`;
}

function notePlayerInfo(map, name, className, slug) {
  if (!name) return;
  const key = String(name).toLowerCase();
  const prev = map.get(key) || {};
  map.set(key, { className: className || prev.className || '', slug: slug || prev.slug || '' });
}

function seedAuditPlayers(map, players) {
  for (const p of players || []) {
    if (p?.name) notePlayerInfo(map, p.name, p.className || p.class || '', getPlayerSlug(p));
  }
}

function seedFightPlayers(map, fights) {
  for (const fight of fights || []) {
    for (const p of fight?.players || []) {
      if (p?.name) notePlayerInfo(map, p.name, p.className || '', '');
    }
  }
}

function seedRotations(map, rotations) {
  for (const r of rotations || []) {
    if (r?.name) notePlayerInfo(map, r.name, r.className || '', '');
  }
}

function buildPlayerInfoMap(state) {
  const map = new Map();
  seedAuditPlayers(map, state?.audit?.players);
  seedFightPlayers(map, state?.raidAnalysis?.fights);
  seedRotations(map, state?.raidAnalysis?.rotations);
  return map;
}

function playerCell(infoMap, name, className = '') {
  const info = infoMap?.get(String(name || '').toLowerCase()) || {};
  const clsName = className || info.className || '';
  const slugClass = `wow-cls-${getClassSlug(clsName) || 'unknown'}`;
  const inner = `${wowIconImg(getClassIconUrl(clsName), '', 18)}<span>${escapeHtml(name)}</span>`;
  if (!info.slug) return `<strong class="ra-player-name ${slugClass}">${inner}</strong>`;
  return `<a class="ra-player-link ${slugClass}" href="/${escapeHtml(info.slug)}" data-route="/${escapeHtml(info.slug)}">${inner}</a>`;
}

function specRoleIconHtml(row) {
  const specUrl = getSpecIconUrl(row.spec, row.className);
  const url = specUrl.endsWith('inv_misc_questionmark.jpg') ? getRoleIconUrl(row.role) : specUrl;
  return wowIconImg(url, row.spec || row.role || '', 14);
}

export function renderRaidsSubTab(state) {
  const active = state?.raidsSubTab === 'analysis' ? 'analysis' : 'overview';
  const cls = (k) => (active === k ? ' active' : '');
  const current = (k) => (active === k ? 'page' : 'false');
  return `
    <nav class="ra-subtabs" aria-label="Raids views">
      <a href="/raids" data-route="/raids" class="ra-subtab${cls('overview')}" aria-current="${current('overview')}">Overview &amp; Progression</a>
      <a href="/raids/analysis" data-route="/raids/analysis" class="ra-subtab${cls('analysis')}" aria-current="${current('analysis')}">Raid Analysis</a>
    </nav>`;
}

function topLethal(analysis) {
  const kathris = (analysis?.wipeAnalyses || []).find((w) => w.bossId === 'kathris');
  const list = kathris?.lethalAbilities || [];
  return list.length ? list[0] : null;
}

function kpiCard(label, value, sub, extra = '') {
  return `
    <article class="ra-kpi-card">
      <div class="ra-kpi-label">${escapeHtml(label)}</div>
      <div class="ra-kpi-value">${escapeHtml(value)}</div>
      <div class="ra-kpi-sub">${sub}${extra}</div>
    </article>`;
}

function headerHtml(state) {
  const a = state.raidAnalysis || {};
  const report = a.report || {};
  const wall = report.bestWall || {};
  const opp = computeRaidDpsOpportunity(a);
  const lethal = topLethal(a);
  const lethalText = lethal ? `${lethal.name} · ${lethal.deaths} deaths` : 'Malady · 86 deaths';
  const remainK = Number.isFinite(wall.estRemainingDmg) ? `${(wall.estRemainingDmg / 1000).toFixed(1)}k` : '73.7k';
  const wcl = report.url || 'https://forever.warcraftlogs.com/reports/yMAc3Bb1kYK64GNT';
  const link = ` <a class="ra-wcl-link" href="${escapeHtml(wcl)}" target="_blank" rel="noopener noreferrer">WCL report &#8599;</a>`;
  return `
    <section class="ra-card ra-header" aria-label="Raid analysis summary">
      <div class="ra-eyebrow">${escapeHtml(dateLabel(report.date))} Hyjal Summit &middot; ${escapeHtml(fmtInt(report.kills))} Kills &middot; ${escapeHtml(fmtInt(report.wipes))} Wipes</div>
      <h2 class="ra-title">Raid Analysis — Why We Stalled at Kathris</h2>
      <p class="ra-lede">Plain-English root causes from the ${escapeHtml(dateLabel(report.date))} logs, fight-by-fight wipe breakdowns, and the exact rotation fixes worth the most raid DPS next reset.</p>
      <div class="ra-kpi-grid">
        ${kpiCard(`${dateLabel(report.date)} Hyjal Summit`, `${fmtInt(report.kills)} Kills · ${fmtInt(report.wipes)} Wipes`, escapeHtml(report.raidName || 'Hyjal Summit (20-Man)'))}
        ${kpiCard('Kathris Best Pull', wall.wipePct ? `${wall.wipePct}%` : '3.6%', `~${remainK} HP left`)}
        ${kpiCard('#1 Wipe Cause', lethalText, 'Kathris the Haunted, all 6 wipes')}
        ${kpiCard('Est. Rotation DPS Gain', `${fmtSigned(opp.totalEstGainDps)} DPS`, `vs ${fmtSigned(opp.neededRaidDps)} needed`, link)}
      </div>
    </section>`;
}

function wipePillLabel(w) {
  const base = WIPE_SHORT[w.bossId] || String(w.bossName || w.bossId).split(',')[0];
  const suffix = w.status === 'wall' && Number.isFinite(w.bestWipePct) ? ` · ${w.bestWipePct}%` : '';
  return `${base} (${w.wipeCount} wipe${w.wipeCount === 1 ? '' : 's'}${suffix})`;
}

function wipePillsHtml(state, analysis) {
  const selected = state.analysisWipeBoss || 'kathris';
  return (analysis.wipeAnalyses || []).map((w) => {
    const active = w.bossId === selected ? ' active' : '';
    return `<button type="button" class="ra-pill${active}" data-ra-wipe="${escapeHtml(w.bossId)}" aria-pressed="${w.bossId === selected}">${escapeHtml(wipePillLabel(w))}</button>`;
  }).join('');
}

function pullsHtml(wipe) {
  const pulls = (wipe.pulls || []).map((p) => `<span class="ra-pull-pill">Pull ${escapeHtml(p.pull)} &middot; ${escapeHtml(p.wipePct)}% &middot; ${escapeHtml(p.duration)}</span>`);
  if (!pulls.length) return '';
  return `<div class="ra-pull-row" aria-label="Pull progression">${pulls.join('')}</div>`;
}

function lethalRowsHtml(wipe) {
  return (wipe.lethalAbilities || []).map((ab) => `
    <tr>
      <td><span class="ra-lethal-name">${wowIconImg(getSpellIconUrl(ab.name), ab.name || '', 18)}<strong>${escapeHtml(ab.name)}</strong></span></td>
      <td>${escapeHtml(fmtInt(ab.deaths))}</td>
      <td>${Number.isFinite(ab.dmg) ? escapeHtml(fmtInt(ab.dmg)) : '—'}</td>
      <td>${Number.isFinite(ab.sharePct) ? `${ab.sharePct}%` : '—'}</td>
      <td>${escapeHtml(ab.note || '')}</td>
    </tr>`).join('');
}

function utilityListHtml(title, items, infoMap) {
  if (!items?.length) return '';
  const rows = items.map((it) => `<li>${playerCell(infoMap, it.player)}<strong>${escapeHtml(it.count)}</strong></li>`).join('');
  return `<div class="ra-utility-block"><h4>${escapeHtml(title)}</h4><ul class="ra-utility-list">${rows}</ul></div>`;
}

function wipeDetailHtml(wipe, infoMap) {
  if (!wipe) return '<p class="ra-muted">No wipe breakdown available for this boss.</p>';
  const title = wipe.bossId === 'kathris' ? 'Next-Reset Kill Plan' : 'Fixes for Next Time';
  const fixItems = (wipe.fixes || []).map((f) => `<li>${escapeHtml(f)}</li>`).join('');
  const deathItems = (wipe.firstDeaths || []).map((d) => `
    <li class="ra-death-item">
      <span class="ra-death-time">${escapeHtml(d.time)}</span>
      <span class="ra-death-main"><strong>${escapeHtml(d.player)}</strong> — ${escapeHtml(d.ability)} (${escapeHtml(d.dmg)})</span>
      <span class="ra-death-note">${escapeHtml(d.pull)}: ${escapeHtml(d.note)}</span>
    </li>`).join('');
  return `
    ${pullsHtml(wipe)}
    <p class="ra-verdict">${escapeHtml(wipe.verdict || '')}</p>
    <h3 class="ra-subhead">Top Lethal Abilities</h3>
    <div class="ra-table-scroll"><table class="ra-table">
      <thead><tr><th>Ability</th><th>Deaths</th><th>Damage</th><th>Share</th><th>Note</th></tr></thead>
      <tbody>${lethalRowsHtml(wipe)}</tbody>
    </table></div>
    <h3 class="ra-subhead">First-Death Timeline</h3>
    <ul class="ra-death-list">${deathItems}</ul>
    <div class="ra-utility-grid">
      ${utilityListHtml('Dispel Leaders', wipe.utilityBreakdown?.dispels, infoMap)}
      ${utilityListHtml('Interrupt Leaders', wipe.utilityBreakdown?.interrupts, infoMap)}
    </div>
    <h3 class="ra-subhead">${title}</h3>
    <ul class="ra-fix-list">${fixItems}</ul>`;
}

function wipeSectionHtml(state) {
  const analysis = state.raidAnalysis || {};
  const infoMap = buildPlayerInfoMap(state);
  const selected = state.analysisWipeBoss || 'kathris';
  const wipe = (analysis.wipeAnalyses || []).find((w) => w.bossId === selected) || (analysis.wipeAnalyses || [])[0] || null;
  return `
    <section class="ra-card" aria-label="Why we failed, fight by fight">
      <h3 class="ra-section-title">Why We Failed — Fight-by-Fight Wipe Breakdown</h3>
      <div class="ra-pill-row" role="group" aria-label="Wipe boss selector">${wipePillsHtml(state, analysis)}</div>
      ${wipeDetailHtml(wipe, infoMap)}
    </section>`;
}

function priorityClass(priority) {
  const map = { HIGH: 'is-high', MEDIUM: 'is-med', LOW: 'is-low' };
  return map[priority] || 'is-low';
}

function castPillsHtml(rotation) {
  const casts = (rotation.topCasts || []).map((c) => `<span class="ra-cast-pill">${wowIconImg(getSpellIconUrl(c.spell), c.spell || '', 15)}<span>${escapeHtml(c.spell)} ${escapeHtml(c.count)}</span></span>`);
  return casts.length ? `<div class="ra-cast-row">${casts.join('')}</div>` : '';
}

function rotationCellHtml(row) {
  const rot = row.rotation;
  if (!rot) return '<span class="ra-muted">Benchmark execution — no tracked rotation leak.</span>';
  const leaks = (rot.leaks || []).map((leak) => `<li>${escapeHtml(leak)}</li>`).join('');
  return `
    <div class="ra-rot-head">
      <span class="ra-priority-pill ${priorityClass(rot.priority)}">${escapeHtml(rot.priority || '')}</span>
      <span class="ra-gain-badge">Est. ${fmtSigned(rot.estGainDps)} DPS</span>
    </div>
    ${castPillsHtml(rot)}
    <ul class="ra-leak-list">${leaks}</ul>
    <div class="ra-action">${escapeHtml(rot.action || '')}</div>`;
}

function overallMetaHtml(row) {
  if (!row.bestFight) return '';
  const best = row.bestFight;
  const worst = row.worstFight;
  return `<div class="ra-best-worst">Best: ${escapeHtml(best.shortName || best.bossName)} ${fmt1(best.dps)} &middot; Worst: ${escapeHtml(worst.shortName || worst.bossName)} ${fmt1(worst.dps)} &middot; ${escapeHtml(row.fightsCount)} fights</div>`;
}

function fightRowHtml(infoMap, row, index) {
  const specRole = `${row.spec || ''} ${row.className || ''} · ${row.role || ''}`.trim();
  return `
    <tr class="ra-player-row">
      <td>${escapeHtml(index + 1)}. ${playerCell(infoMap, row.name, row.className)}${overallMetaHtml(row)}</td>
      <td><span class="ra-spec-cell">${specRoleIconHtml(row)}<span>${escapeHtml(specRole)}</span></span></td>
      <td class="ra-num">${fmt1(row.dps)}</td>
      <td class="ra-num">${fmtPct1(row.activePct)}</td>
      <td class="ra-num">${fmtParsePct(row.parsePct)}</td>
      <td class="ra-num">${fmt1(row.cpm)}</td>
      <td class="ra-rot-cell">${rotationCellHtml(row)}</td>
    </tr>`;
}

export function renderRaidFightTable(state) {
  const rows = filterFightPlayers(
    state.raidAnalysis,
    state.analysisFight || 'overall',
    state.analysisRole || 'ALL',
    state.analysisSearch || ''
  );
  if (!rows.length) return '<p class="ra-muted">No players match this fight, role and search.</p>';
  const infoMap = buildPlayerInfoMap(state);
  const body = rows.map((row, i) => fightRowHtml(infoMap, row, i)).join('');
  return `
    <div class="ra-table-meta">Showing ${rows.length} player${rows.length === 1 ? '' : 's'}</div>
    <div class="ra-table-scroll"><table class="ra-table ra-fight-table">
      <thead><tr>
        <th>Player</th><th>Spec / Role</th><th>DPS</th><th>Active %</th><th>Parse %</th><th>CPM</th>
        <th>Rotation Breakdown / Key Optimization</th>
      </tr></thead>
      <tbody>${body}</tbody>
    </table></div>`;
}

function fightPillsHtml(state) {
  const analysis = state.raidAnalysis || {};
  const selected = state.analysisFight || 'overall';
  const options = [{ key: 'overall', label: `Overall (${(analysis.fights || []).length} Fights)` }];
  for (const f of analysis.fights || []) options.push({ key: f.key, label: f.shortName || f.bossName || f.key });
  return options.map((opt) => {
    const active = opt.key === selected ? ' active' : '';
    return `<button type="button" class="ra-pill${active}" data-ra-fight="${escapeHtml(opt.key)}" aria-pressed="${opt.key === selected}">${escapeHtml(opt.label)}</button>`;
  }).join('');
}

function rolePillsHtml(state) {
  const selected = state.analysisRole || 'ALL';
  return ROLE_FILTERS.map((role) => {
    const active = role === selected ? ' active' : '';
    return `<button type="button" class="ra-pill ra-role-pill${active}" data-ra-role="${escapeHtml(role)}" aria-pressed="${role === selected}">${escapeHtml(role)}</button>`;
  }).join('');
}

function fightSectionHtml(state) {
  return `
    <section class="ra-card" aria-label="Per-fight and overall DPS with rotation breakdown">
      <h3 class="ra-section-title">Per-Fight &amp; Overall DPS + Rotation Breakdown</h3>
      <div class="ra-pill-row" role="group" aria-label="Fight selector">${fightPillsHtml(state)}</div>
      <div class="ra-controls-row">
        <div class="ra-pill-row ra-role-row" role="group" aria-label="Role filter">${rolePillsHtml(state)}</div>
        <label class="ra-search-label">Search
          <input id="raSearch" class="ra-search-input" type="search" placeholder="Search player, class, or spec..." value="${escapeHtml(state.analysisSearch || '')}" autocomplete="off" />
        </label>
      </div>
      <div id="raTableWrap">${renderRaidFightTable(state)}</div>
    </section>`;
}

function optimizationCardsHtml(state) {
  const items = [...(state.raidAnalysis?.overallOptimizations || [])].sort((x, y) => (x.rank || 0) - (y.rank || 0)).slice(0, 6);
  return items.map((item) => `
    <article class="ra-opt-card">
      <div class="ra-opt-top"><span class="ra-opt-rank">#${escapeHtml(item.rank)}</span><span class="ra-opt-impact">${escapeHtml(item.impact)}</span></div>
      <h4>${escapeHtml(item.title)}</h4>
      <div class="ra-opt-cat">${escapeHtml(item.category)}</div>
      <p>${escapeHtml(item.detail)}</p>
    </article>`).join('');
}

function mirrorIconHtml(m) {
  const specUrl = getSpecIconUrl(m.spec || m.label, m.className);
  const url = specUrl.endsWith('inv_misc_questionmark.jpg') ? getClassIconUrl(m.className) : specUrl;
  return wowIconImg(url, m.label || m.className || '', 22);
}

function mirrorSideHtml(infoMap, side, label) {
  return `
    <div class="ra-mirror-side">
      <div class="ra-mirror-who">${playerCell(infoMap, side.name, side.className)}</div>
      <div class="ra-mirror-label">${escapeHtml(label)} &middot; ${fmt1(side.kathrisDps)} DPS on Kathris</div>
    </div>`;
}

function mirrorCardsHtml(state) {
  const infoMap = buildPlayerInfoMap(state);
  return getMirrorComparisons(state.raidAnalysis).map((m) => {
    const leaks = (m.trailer.rotation?.leaks || []).map((leak) => `<li>${escapeHtml(leak)}</li>`).join('');
    const slugClass = `wow-cls-${getClassSlug(m.className) || 'unknown'}`;
    return `
    <article class="ra-mirror-card wow-class-card ${slugClass}">
      <div class="ra-mirror-spec">${mirrorIconHtml(m)}<span>${escapeHtml(m.label)} — Same-Spec Mirror</span></div>
      <div class="ra-mirror-versus">
        ${mirrorSideHtml(infoMap, m.leader, 'Leader')}
        <span class="ra-gap-badge">Gap ${fmt1(m.gapDps)} DPS</span>
        ${mirrorSideHtml(infoMap, m.trailer, 'Trailer')}
      </div>
      <ul class="ra-leak-list">${leaks}</ul>
      <div class="ra-action">${escapeHtml(m.trailer.rotation?.action || '')}</div>
    </article>`;
  }).join('');
}

function optimizationSectionHtml(state) {
  return `
    <section class="ra-card" aria-label="Overall guild DPS optimization and mirror gaps">
      <h3 class="ra-section-title">Overall Guild DPS Optimization &amp; Same-Spec Mirror Gaps</h3>
      <div class="ra-opt-grid">${optimizationCardsHtml(state)}</div>
      <h3 class="ra-section-title ra-section-gap">Same-Spec Mirror Comparisons (Kathris)</h3>
      <div class="ra-mirror-grid">${mirrorCardsHtml(state)}</div>
    </section>`;
}

export function renderRaidAnalysisSection(state) {
  if (!state?.raidAnalysis?.fights?.length) {
    return `<section class="ra-card"><h2 class="ra-title">Raid Analysis</h2><p class="ra-muted">Raid analysis data is unavailable right now. Check the live WCL report for the full ${escapeHtml(dateLabel(state?.raidAnalysis?.report?.date))} Hyjal logs.</p></section>`;
  }
  return `
    <div class="ra-stack">
      ${headerHtml(state)}
      ${wipeSectionHtml(state)}
      ${fightSectionHtml(state)}
      ${optimizationSectionHtml(state)}
    </div>`;
}

function refreshAnalysis(state, onChange) {
  if (typeof onChange === 'function') { onChange(); return; }
  const root = document.getElementById('raRoot');
  if (root) root.innerHTML = renderRaidAnalysisSection(state);
}

export function wireRaidAnalysisEvents(state, onChange) {
  const panel = document.getElementById('panel-raids');
  if (!panel || panel.dataset.raWired) return;
  panel.dataset.raWired = '1';
  panel.addEventListener('click', (e) => {
    const wipeBtn = e.target.closest('[data-ra-wipe]');
    if (wipeBtn) { state.analysisWipeBoss = wipeBtn.dataset.raWipe; refreshAnalysis(state, onChange); return; }
    const fightBtn = e.target.closest('[data-ra-fight]');
    if (fightBtn) { state.analysisFight = fightBtn.dataset.raFight; refreshAnalysis(state, onChange); return; }
    const roleBtn = e.target.closest('[data-ra-role]');
    if (roleBtn) { state.analysisRole = roleBtn.dataset.raRole; refreshAnalysis(state, onChange); }
  });
  panel.addEventListener('input', (e) => {
    if (e.target.id !== 'raSearch') return;
    state.analysisSearch = e.target.value;
    const wrap = document.getElementById('raTableWrap');
    if (wrap) wrap.innerHTML = renderRaidFightTable(state);
  });
}
