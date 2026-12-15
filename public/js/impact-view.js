import { compareImpactPlayers } from '/src/impact.mjs';
import { renderCheapVsBisRoiSvg, renderTopImpactPlayersSvg } from '/src/infographics.mjs';
import {
  escapeHtml,
  renderPlayerProfileLink,
  formatNum,
  formatInt,
  formatSurvParts,
  survEquals,
  updateSortHeadersForTable,
} from './dom-helpers.js';

function formatThroughputCell(metric, stats) {
  if (metric === 'MITIGATION') {
    return `<span class="badge badge-mitigation" title="Tank stats provide Mitigation / Survivability rather than DPS">0 (Mitigation)</span>`;
  }
  const isHeal = metric === 'HPS';
  const mid = isHeal ? stats.hpsMid : stats.dpsMid;
  const low = isHeal ? stats.hpsLow : stats.dpsLow;
  const high = isHeal ? stats.hpsHigh : stats.dpsHigh;
  const unit = isHeal ? 'eHPS' : 'DPS';
  if (mid === 0) return `<span style="color:var(--text-muted)">0 ${unit}</span>`;
  return `
    <div class="impact-num-main ${isHeal ? 'impact-hps' : 'impact-dps'}">+${formatNum(mid, 2)} ${unit}</div>
    <div class="impact-num-range">[${formatNum(low, 1)}&ndash;${formatNum(high, 1)}]</div>
  `;
}

function formatSurvCell(cheapSurv, bisSurv) {
  const cheapParts = formatSurvParts(cheapSurv);
  const bisParts = formatSurvParts(bisSurv);
  const same = survEquals(cheapSurv, bisSurv);
  if (cheapParts.length === 0 && bisParts.length === 0) return '<span style="color:var(--text-muted)">&mdash;</span>';

  const mainLine = cheapParts.length > 0
    ? `<div class="surv-main">${escapeHtml(cheapParts.join(' · '))}</div>`
    : '<div class="surv-main" style="color:var(--text-muted)">0 Cheap surv</div>';

  if (same) return mainLine;
  const bisText = bisParts.length > 0 ? bisParts.join(' · ') : '0 surv';
  return `${mainLine}<div class="surv-bis-diff">BiS: ${escapeHtml(bisText)}</div>`;
}

export function renderImpactSummary(audit) {
  const imp = audit?.summary?.impact;
  if (!imp) return;

  document.getElementById('impactFightProjections').innerHTML =
    `<strong>Fight Projections (Bandalar ${escapeHtml(imp.fightDurations.bandalarLabel)} + Old Gloomlurker ${escapeHtml(imp.fightDurations.oldGloomlurkerLabel)} = ${escapeHtml(imp.fightDurations.totalLabel)}):</strong> ` +
    `+${formatInt(imp.projections.totalFightExtraDmgCheap)} Cheap / +${formatInt(imp.projections.totalFightExtraDmgBis)} BiS extra dmg &middot; ` +
    `+${formatInt(imp.projections.totalFightExtraHealCheap)} Cheap / +${formatInt(imp.projections.totalFightExtraHealBis)} BiS extra eHeal`;

  document.getElementById('impactMarketNote').textContent = imp.marketNote;
}

export function renderImpactInfographics(audit) {
  const container = document.getElementById('impactVisualOverview');
  if (!container || !audit) return;

  const imp = audit.summary?.impact;
  const players = audit.players || [];

  container.innerHTML = `
    <article class="viz-card">
      <div class="viz-card-head">
        <div>
          <h2 class="viz-card-title">Cheap Minimum vs. Most Expensive BiS ROI</h2>
          <p class="viz-card-sub">${escapeHtml(formatNum(imp?.cheapPctOfBisDps || 0, 1))}% DPS &amp; ${escapeHtml(
            formatNum(imp?.cheapPctOfBisHps || 0, 1)
          )}% eHPS at ${escapeHtml(formatNum(imp?.cheapPctOfBisGold || 0, 1))}% of BiS gold</p>
        </div>
      </div>
      <div class="viz-body">${renderCheapVsBisRoiSvg(imp)}</div>
    </article>
    <article class="viz-card">
      <div class="viz-card-head">
        <div>
          <h2 class="viz-card-title">Top 6 Raid Impact Priorities</h2>
          <p class="viz-card-sub">Highest recoverable DPS / eHPS gains (click any row to open profile)</p>
        </div>
      </div>
      <div class="viz-body">${renderTopImpactPlayersSvg(players)}</div>
    </article>
  `;
}

function getFilteredImpactPlayers(state) {
  const f = state.impactFilters;
  const q = f.search.trim().toLowerCase();

  const filtered = state.audit.players.filter((p) => {
    if (f.role !== 'ALL' && p.role !== f.role) return false;
    if (!q) return true;
    const slots = (p.impact?.slotBreakdown || []).map((s) => `${s.slotLabel} ${s.cheap.enchantName} ${s.bis.enchantName}`).join(' ');
    const hay = `${p.name} ${p.className} ${p.roleLabel} ${p.specLabel} ${p.impact?.specProfileLabel || ''} ${slots}`.toLowerCase();
    return hay.includes(q);
  });

  const usingDefault = state.impactSortKey === 'bisImpact' && state.impactSortDir === 'desc';
  return filtered.sort((a, b) =>
    usingDefault ? compareImpactPlayers(a, b, 'default') : compareImpactPlayers(a, b, state.impactSortKey, state.impactSortDir)
  );
}

function formatSlotGainCell(tier, isTank, isHeal, unit) {
  if (isTank) return '<span class="badge badge-mitigation">Mitigation</span>';
  const mid = isHeal ? tier.hpsMid : tier.dpsMid;
  const low = isHeal ? tier.hpsLow : tier.dpsLow;
  const high = isHeal ? tier.hpsHigh : tier.dpsHigh;
  return `+${formatNum(mid, 2)} ${unit} <span style="color:var(--text-muted)">[${formatNum(low, 1)}-${formatNum(high, 1)}]</span>`;
}

function formatSlotOptionCell(tier) {
  const tag = tier.tag ? ` <span class="badge badge-spec">${escapeHtml(tier.tag)}</span>` : '';
  const note = tier.note ? ` · ${escapeHtml(tier.note)}` : '';
  return `<strong>${escapeHtml(tier.enchantName)}</strong>${tag}<div style="font-size:12px;color:var(--text-secondary)">${escapeHtml(tier.statGain)}${note}</div>`;
}

function buildImpactSlotRow(s, isTank, isHeal, unit) {
  const currentNote = s.currentEnchant ? `: ${escapeHtml(s.currentEnchant)}` : '';
  return `
    <tr>
      <td><strong>${escapeHtml(s.slotLabel)}</strong><div style="font-size:12px;color:var(--text-muted)">${escapeHtml(s.verdict)}${currentNote}</div></td>
      <td>${formatSlotOptionCell(s.cheap)}</td>
      <td class="num-cell">${formatSlotGainCell(s.cheap, isTank, isHeal, unit)}</td>
      <td class="num-cell">~${formatNum(s.cheap.goldMid, 0)}g <span style="color:var(--text-muted)">[${formatNum(s.cheap.goldLow, 0)}-${formatNum(s.cheap.goldHigh, 0)}]</span></td>
      <td>${formatSlotOptionCell(s.bis)}</td>
      <td class="num-cell">${formatSlotGainCell(s.bis, isTank, isHeal, unit)}</td>
      <td class="num-cell">~${formatNum(s.bis.goldMid, 0)}g <span style="color:var(--text-muted)">[${formatNum(s.bis.goldLow, 0)}-${formatNum(s.bis.goldHigh, 0)}]</span></td>
    </tr>
  `;
}

function renderImpactDetailRow(player) {
  const imp = player.impact;
  if (!imp || imp.slotBreakdown.length === 0) {
    return `
      <tr class="detail-row impact-detail-row">
        <td colspan="10"><div class="detail-panel"><p class="section-sub">No missing or upgradeable slots for ${escapeHtml(player.name)} (all equipped slots already OK — zero double-counting).</p></div></td>
      </tr>
    `;
  }

  const isHeal = imp.primaryMetric === 'HPS';
  const isTank = imp.primaryMetric === 'MITIGATION';
  const unit = isHeal ? 'eHPS' : 'DPS';
  const slotRows = imp.slotBreakdown.map((s) => buildImpactSlotRow(s, isTank, isHeal, unit)).join('');
  const cheapSurvText = formatSurvParts(imp.cheap.surv).join(' · ') || '0';
  const bisSurvText = formatSurvParts(imp.bis.surv).join(' · ') || '0';
  const totalCheapLabel = isTank ? '0 (Mitigation)' : `+${formatNum(isHeal ? imp.cheap.hpsMid : imp.cheap.dpsMid, 2)} ${unit}`;
  const totalBisLabel = isTank ? '0 (Mitigation)' : `+${formatNum(isHeal ? imp.bis.hpsMid : imp.bis.dpsMid, 2)} ${unit}`;

  return `
    <tr class="detail-row impact-detail-row">
      <td colspan="10">
        <div class="detail-panel">
          <h3>
            <span>Slot-by-Slot Comparison &mdash; ${escapeHtml(player.name)} (${escapeHtml(imp.specProfileLabel)})</span>
            <span class="section-sub">Already-equipped OK enchants excluded (0 double-counting) &middot; Save ~${formatNum(imp.deltaGoldMid, 1)}g with Cheap Minimum</span>
          </h3>
          <div class="table-scroll">
            <table class="slot-detail-table">
              <thead>
                <tr><th>Slot / Status</th><th>Cheap Minimum Enchant</th><th>Cheap Gain</th><th>Cheap Gold</th><th>Most Expensive BiS</th><th>BiS Gain</th><th>BiS Gold</th></tr>
              </thead>
              <tbody>${slotRows}</tbody>
              <tfoot>
                <tr class="impact-total-foot">
                  <td><strong>Total (${imp.missingSlotsCount} slots)</strong></td>
                  <td>Cheap Minimum Total<div style="font-size:12px;color:var(--text-muted)">Surv/Mana: ${escapeHtml(cheapSurvText)}</div></td>
                  <td class="num-cell"><strong>${totalCheapLabel}</strong></td>
                  <td class="num-cell"><strong>~${formatNum(imp.cheap.goldMid, 1)}g</strong></td>
                  <td>Most Expensive BiS Total<div style="font-size:12px;color:var(--text-muted)">Surv/Mana: ${escapeHtml(bisSurvText)}</div></td>
                  <td class="num-cell"><strong>${totalBisLabel}</strong></td>
                  <td class="num-cell"><strong>~${formatNum(imp.bis.goldMid, 1)}g</strong></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </td>
    </tr>
  `;
}

function buildImpactRowHtml(p, idx, isExpanded) {
  const imp = p.impact;
  const isTank = imp.primaryMetric === 'MITIGATION';
  const unit = imp.primaryMetric === 'HPS' ? 'eHPS' : 'DPS';
  const valueDisplay = isTank
    ? '<span style="color:var(--text-muted)">Mitigation</span>'
    : `<div><strong>${formatNum(imp.valuePer100gCheap, 1)}</strong> <span style="color:var(--text-muted)">${unit}/100g</span></div><div class="impact-num-range">BiS: ${formatNum(imp.valuePer100gBis, 1)}</div>`;

  return `
    <tr class="player-row impact-player-row ${isExpanded ? 'expanded' : ''}" data-player="${escapeHtml(p.name)}" tabindex="0" aria-expanded="${isExpanded}">
      <td class="col-rank">${idx + 1}</td>
      <td class="player-cell">
        <div class="player-name-row">${renderPlayerProfileLink(p)}</div>
        <div class="player-sub">${escapeHtml(p.className)} &middot; ${escapeHtml(imp.specProfileLabel)}</div>
      </td>
      <td><span class="role-pill">${escapeHtml(p.roleLabel)}</span><div class="spec-sub">${escapeHtml(p.specLabel)}</div></td>
      <td><span class="qty-pill ${imp.missingSlotsCount > 0 ? 'qty-warn' : 'qty-ok'}">${imp.missingSlotsCount}</span></td>
      <td class="num-cell">${formatThroughputCell(imp.primaryMetric, imp.cheap)}</td>
      <td class="num-cell">${formatThroughputCell(imp.primaryMetric, imp.bis)}</td>
      <td class="surv-cell">${formatSurvCell(imp.cheap.surv, imp.bis.surv)}</td>
      <td class="num-cell"><div><strong>~${formatNum(imp.cheap.goldMid, 1)}g</strong></div><div class="impact-num-range">[${formatNum(imp.cheap.goldLow, 0)}&ndash;${formatNum(imp.cheap.goldHigh, 0)}g]</div></td>
      <td class="num-cell"><div><strong>~${formatNum(imp.bis.goldMid, 1)}g</strong></div><div class="impact-num-range">+${formatNum(imp.deltaGoldMid, 1)}g vs Cheap</div></td>
      <td class="num-cell">${valueDisplay}</td>
    </tr>
  `;
}

export function renderImpactTable(state) {
  updateSortHeadersForTable('#impactTable', state.impactSortKey, state.impactSortDir);
  const players = getFilteredImpactPlayers(state);
  document.getElementById('impactVisibleCount').textContent = `Showing ${players.length} of ${state.audit.players.length} players`;

  const tbody = document.getElementById('impactBody');
  if (players.length === 0) {
    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;color:var(--text-muted);padding:24px;">No players match the current filters.</td></tr>';
    return;
  }

  const rowsHtml = [];
  players.forEach((p, idx) => {
    const isExpanded = state.expandedImpactPlayers.has(p.name);
    rowsHtml.push(buildImpactRowHtml(p, idx, isExpanded));
    if (isExpanded) rowsHtml.push(renderImpactDetailRow(p));
  });
  tbody.innerHTML = rowsHtml.join('');
}

function toggleImpactExpanded(state, name) {
  if (state.expandedImpactPlayers.has(name)) state.expandedImpactPlayers.delete(name);
  else state.expandedImpactPlayers.add(name);
  renderImpactTable(state);
}

export function wireImpactEvents(state) {
  document.querySelectorAll('#impactTable thead .sort-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.sort;
      state.impactSortDir = state.impactSortKey === key ? (state.impactSortDir === 'desc' ? 'asc' : 'desc') : key === 'name' || key === 'role' ? 'asc' : 'desc';
      state.impactSortKey = key;
      renderImpactTable(state);
    });
  });

  const impactBody = document.getElementById('impactBody');
  impactBody.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return;
    const row = e.target.closest('.impact-player-row');
    if (row) toggleImpactExpanded(state, row.dataset.player);
  });

  impactBody.addEventListener('keydown', (e) => {
    if ((e.key !== 'Enter' && e.key !== ' ') || e.target.closest('a, button')) return;
    const row = e.target.closest('.impact-player-row');
    if (!row) return;
    e.preventDefault();
    toggleImpactExpanded(state, row.dataset.player);
  });

  document.getElementById('impactSearch').addEventListener('input', (e) => { state.impactFilters.search = e.target.value; renderImpactTable(state); });
  document.getElementById('impactRoleFilter').addEventListener('change', (e) => { state.impactFilters.role = e.target.value; renderImpactTable(state); });
}
