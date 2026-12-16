import { compareAuditedPlayers } from '/src/scoring.mjs';
import { renderCoverageDonutSvg, renderMissingBySlotSvg } from '/src/infographics.mjs';
import {
  escapeHtml,
  safeArmoryUrl,
  renderPlayerProfileLink,
  formatDate,
  formatShortDate,
  formatNum,
  formatInt,
  getScoreBarColor,
  verdictClass,
  renderBadges,
  buildReminderText,
  copyText,
  renderShoppingListHtml,
  updateSortHeadersForTable,
} from './dom-helpers.js';
import { renderImprovementsMonitor } from './improvements-view.js';
import { getClassIconUrl, getClassSlug, getRoleIconUrl, wowIconImg } from './wow-visuals.js';

export function renderKpis(audit) {
  const s = audit.summary;
  const imp = s.impact;
  const cheapSurv = imp?.cheap?.surv || {};

  document.getElementById('snapshotMeta').textContent =
    `Live Blizzard API Sync (via foreverarmoury.com) · ${s.verifiedCount}/${s.totalPlayers} Live · ${formatDate(audit.fetchedAt)}`;

  if (imp) {
    document.getElementById('kpiThroughput').innerHTML =
      `<span class="impact-dps">+${formatNum(imp.cheap.dpsMid, 1)} DPS</span> / <span class="impact-hps">+${formatNum(imp.cheap.hpsMid, 1)} eHPS</span> <span class="kpi-muted">(Cheap)</span>`;
    document.getElementById('kpiThroughputSub').textContent =
      `+${formatNum(imp.bis.dpsMid, 1)} DPS / +${formatNum(imp.bis.hpsMid, 1)} eHPS (Most Expensive BiS)`;

    document.getElementById('kpiSurvLine1').textContent =
      `+${formatInt(cheapSurv.armor)} Armor · +${formatInt(cheapSurv.hp)} HP (+${formatInt(cheapSurv.stamina)} Stam)`;
    document.getElementById('kpiSurvLine2').textContent =
      `+${formatInt(cheapSurv.mana)} Mana (+${formatInt(cheapSurv.intellect)} Int) · +${formatInt(cheapSurv.spirit)} Spi · +${formatInt(cheapSurv.defense)} Def · ${formatInt(cheapSurv.minorSpeed)} Speed`;

    document.getElementById('kpiGold').innerHTML =
      `<span class="impact-ok">~${formatInt(imp.cheap.goldMid)}g</span> <span class="kpi-muted">Cheap vs</span> ~${formatInt(imp.bis.goldMid)}g <span class="kpi-muted">BiS</span>`;
    document.getElementById('kpiGoldSub').textContent =
      `${formatNum(imp.cheapPctOfBisDps, 1)}% DPS at ${formatNum(imp.cheapPctOfBisGold, 1)}% gold (save ~${formatInt(imp.deltaGoldMid)}g)`;
  }

  document.getElementById('kpiCoverage').innerHTML =
    `${s.verifiedCount}/${s.totalPlayers} Live <span class="kpi-muted">&middot;</span> ${s.totalMissingEnchants} missing`;
  document.getElementById('kpiCoverageSub').textContent =
    `${s.coveragePct.toFixed(1)}% covered · ${s.avgMissingScore.toFixed(1)} avg score (+${s.totalUpgradeableEnchants} upg)`;
}

export function renderRosterInfographics(audit) {
  const container = document.getElementById('rosterVisualOverview');
  if (!container || !audit) return;

  const s = audit.summary;
  const players = audit.players || [];
  const totalSlotsNeedingWork = (s.totalMissingEnchants || 0) + (s.totalUpgradeableEnchants || 0);

  container.innerHTML = `
    <article class="viz-card">
      <div class="viz-card-head">
        <div>
          <h2 class="viz-card-title">Raid Enchant Coverage</h2>
          <p class="viz-card-sub">${escapeHtml(s.totalEquippedValid)}/${escapeHtml(s.totalApplicableSlots)} slots covered &middot; ${escapeHtml(s.totalMissingEnchants)} missing &middot; ${escapeHtml(s.totalUpgradeableEnchants)} upgradeable</p>
        </div>
        <span class="viz-pill">${escapeHtml(s.coveragePct.toFixed(1))}%</span>
      </div>
      <div class="viz-body viz-body-donut">
        ${renderCoverageDonutSvg({
          covered: s.totalEquippedValid,
          missing: s.totalMissingEnchants,
          upgradeable: s.totalUpgradeableEnchants,
          total: s.totalApplicableSlots,
          size: 120,
        })}
      </div>
    </article>
    <article class="viz-card">
      <div class="viz-card-head">
        <div>
          <h2 class="viz-card-title">Biggest Missing Slots Across the Raid</h2>
          <p class="viz-card-sub">${escapeHtml(totalSlotsNeedingWork)} missing &amp; upgradeable slots across ${escapeHtml(s.verifiedCount)} players</p>
        </div>
      </div>
      <div class="viz-body">${renderMissingBySlotSvg(players)}</div>
    </article>
  `;
}

export function renderRosterImprovements(changelog) {
  const mount = document.getElementById('rosterImprovementsMount');
  if (!mount) return '';
  const html = renderImprovementsMonitor(changelog, { showChangelogLink: true, compact: false });
  mount.innerHTML = html;
  return html;
}

const STATUS_FILTERS = {
  ALL: () => true,
  MISSING_ANY: (p) => p.status === 'OK' && p.missingQty > 0,
  SCORE_100: (p) => p.status === 'OK' && p.missingScore === 100,
  HAS_UPGRADES: (p) => p.status === 'OK' && p.upgradeQty > 0,
  VERIFY: (p) => p.status !== 'OK',
};

function matchesRosterSearch(p, q) {
  if (!q) return true;
  const slotText = (p.slots || []).map((s) => `${s.slot} ${s.currentEnchant || ''} ${s.recommendedEnchant?.name || ''}`).join(' ');
  const hay = `${p.name} ${p.className} ${p.roleLabel} ${p.specLabel} ${p.guild || ''} ${slotText}`.toLowerCase();
  return hay.includes(q);
}

function matchesRosterFilters(p, f, q) {
  if (!f.showUnverified && p.status === 'VERIFY') return false;
  if (!f.showSpecMismatch && p.badges.some((b) => b.code === 'SPEC_MISMATCH')) return false;
  if (f.role !== 'ALL' && p.role !== f.role) return false;
  const statusFn = STATUS_FILTERS[f.status];
  if (statusFn && !statusFn(p)) return false;
  return matchesRosterSearch(p, q);
}

function getFilteredPlayers(state) {
  const f = state.filters;
  const q = f.search.trim().toLowerCase();
  const filtered = state.audit.players.filter((p) => matchesRosterFilters(p, f, q));
  const usingDefault = state.sortKey === 'missingScore' && state.sortDir === 'desc';
  return filtered.sort((a, b) =>
    usingDefault ? compareAuditedPlayers(a, b, 'default') : compareAuditedPlayers(a, b, state.sortKey, state.sortDir)
  );
}

function buildSlotBreakdownRow(s) {
  const currentText = s.currentEnchant ? escapeHtml(s.currentEnchant) : '<span style="color:var(--text-muted)">None</span>';
  const socketNote = s.socketBonus ? `<br><span class="socket-note">Coating (${escapeHtml(s.socketBonus)}) ignored</span>` : '';
  const recText = s.recommendedEnchant
    ? `<strong>${escapeHtml(s.recommendedEnchant.name)}</strong><br><span style="color:var(--text-muted)">${escapeHtml(s.recommendedEnchant.source)}</span>`
    : '<span style="color:var(--ok-text)">Covered</span>';
  const itemText = s.itemName
    ? `${escapeHtml(s.itemName)}${s.itemIlvl ? ` <span style="color:var(--text-muted)">(iLvl ${escapeHtml(s.itemIlvl)})</span>` : ''}`
    : '<span style="color:var(--text-muted)">Empty</span>';

  return `
    <tr>
      <td><strong>${escapeHtml(s.slotLabel)}</strong></td>
      <td>${itemText}</td>
      <td>${currentText}${socketNote}</td>
      <td><span class="verdict-badge ${verdictClass(s.verdict)}" title="${escapeHtml(s.reason)}">${escapeHtml(s.verdict)}</span></td>
      <td>${recText}</td>
      <td class="num-cell">${s.applicable ? `${escapeHtml(s.penaltyPoints)} / ${escapeHtml(s.weight)}` : '0'}</td>
    </tr>
  `;
}

function renderDetailRow(player) {
  if (player.status !== 'OK') {
    return `
      <tr class="detail-row">
        <td colspan="10">
          <div class="detail-panel">
            <h3>
              <span>Verification Required &mdash; ${escapeHtml(player.name)}</span>
              <a class="armory-link" href="${escapeHtml(safeArmoryUrl(player.armoryUrl))}" target="_blank" rel="noopener noreferrer">Open Armory</a>
            </h3>
            <p class="section-sub">
              Level ${escapeHtml(player.level)} ${escapeHtml(player.className)} in Guild <strong>${escapeHtml(player.guild || 'Suppressed')}</strong>.
              Armory character endpoint returned HTTP 403 anti-bot gate, so missing enchant score is intentionally omitted (<code>null</code>) rather than guessed.
            </p>
          </div>
        </td>
      </tr>
    `;
  }

  return `
    <tr class="detail-row">
      <td colspan="10">
        <div class="detail-grid">
          <div class="detail-panel">
            <h3>
              <span>Slot Breakdown (${escapeHtml(player.weaponGroup)} weapon group)</span>
              <span class="section-sub">Weighted Penalty: ${escapeHtml(player.weightedMissingPoints)} / ${escapeHtml(player.totalApplicableWeight)} pts</span>
            </h3>
            <div class="table-scroll">
              <table class="slot-detail-table">
                <thead>
                  <tr><th>Slot</th><th>Equipped Item</th><th>Current Enchant</th><th>Verdict</th><th>Recommended Affordable</th><th>Penalty</th></tr>
                </thead>
                <tbody>${player.slots.map(buildSlotBreakdownRow).join('')}</tbody>
              </table>
            </div>
          </div>
          <div class="detail-panel">
            <h3>
              <span>Grouped Shopping List</span>
              <button type="button" class="btn btn-primary btn-sm copy-reminder-btn" data-player="${escapeHtml(player.name)}">Copy Raid Reminder</button>
            </h3>
            ${renderShoppingListHtml(player.shoppingList)}
          </div>
        </div>
      </td>
    </tr>
  `;
}

function buildMissingPillsHtml(p, isVerify) {
  if (isVerify) return '<span class="badge badge-verify">Armory 403 &mdash; Verify In-Game</span>';
  const badChips = p.missingImpactful.map(
    (s) => `<span class="slot-chip chip-bad" title="${escapeHtml(s.reason)}">${escapeHtml(s.slotLabel)}: ${escapeHtml(s.recommendedEnchant?.name || 'Missing')}</span>`
  );
  const upgChips = p.upgradeableSlots.map(
    (s) => `<span class="slot-chip chip-warn" title="${escapeHtml(s.reason)}">${escapeHtml(s.slotLabel)}: Upg (${escapeHtml(s.currentEnchant)})</span>`
  );
  return badChips.length + upgChips.length > 0
    ? `<div class="missing-pills">${badChips.concat(upgChips).join('')}</div>`
    : '<span class="verdict-badge verdict-ok">All Covered</span>';
}

function talentMatchTone(matchPct) {
  if (matchPct >= 90) return 'is-optimal';
  if (matchPct >= 75) return 'is-minor';
  return 'is-respec';
}

function buildMetaBadgeHtml(p) {
  const ta = p.talentAudit;
  if (!ta) return '';
  if (ta.status === 'UNVERIFIED' || !Number.isFinite(ta.matchPct)) {
    return '<span class="meta-badge is-unverified" title="Meta build comparison unavailable">Meta Build Unverified</span>';
  }
  const top = (ta.missingTalents || [])[0] || null;
  const tip = top
    ? `Missing: ${top.name} (${top.playerRank}/${top.metaRank})${top.critical ? ' · Critical' : ''}`
    : 'Matches top meta build';
  const sub = top
    ? `<div class="meta-missing-sub">Missing ${escapeHtml(top.name)} ${escapeHtml(top.playerRank)}/${escapeHtml(top.metaRank)}</div>`
    : '';
  return `<span class="meta-badge ${talentMatchTone(ta.matchPct)}" title="${escapeHtml(tip)}">Meta Build ${escapeHtml(ta.matchPct)}%</span>${sub}`;
}

function buildQtyPill(val, cls) {
  return `<span class="qty-pill ${cls}">${val}</span>`;
}

function buildScoreDisplay(p, isVerify, dash) {
  if (isVerify) return dash;
  return `<div class="score-wrap"><div class="score-bar"><div class="score-fill" style="width:${p.missingScore}%;background:${getScoreBarColor(p.missingScore)}"></div></div><span class="score-num">${p.missingScore.toFixed(1)}</span></div>`;
}

function buildQtyCells(p, isVerify, dash) {
  if (isVerify) return `<td>${dash}</td><td>${dash}</td><td>${dash}</td>`;
  return [
    `<td>${buildQtyPill(p.missingQty, p.missingQty > 0 ? 'qty-bad' : 'qty-ok')}</td>`,
    `<td>${buildQtyPill(p.upgradeQty, p.upgradeQty > 0 ? 'qty-warn' : '')}</td>`,
    `<td>${buildQtyPill(p.equippedValidQty, p.equippedValidQty > 0 ? 'qty-ok' : 'qty-bad')}</td>`,
  ].join('');
}

function buildRosterRowHtml(p, idx, isExpanded) {
  const isVerify = p.status !== 'OK';
  const dash = '<span style="color:var(--text-muted)">&mdash;</span>';
  const lastLoginLabel = formatShortDate(p.lastLogin);
  const loginPart = lastLoginLabel ? ` &middot; Last Login: ${escapeHtml(lastLoginLabel)}` : '';
  return `
    <tr class="player-row ${isExpanded ? 'expanded' : ''}" data-player="${escapeHtml(p.name)}" tabindex="0" aria-expanded="${isExpanded}">
      <td class="col-rank">${idx + 1}</td>
      <td class="player-cell">
        <div class="player-name-row">
          ${wowIconImg(getClassIconUrl(p.className), '', 18)}${renderPlayerProfileLink(p, `wow-cls-${getClassSlug(p.className) || 'unknown'}`)}
          <a class="armory-link" href="${escapeHtml(safeArmoryUrl(p.armoryUrl))}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">Armory</a>
        </div>
        <div class="player-sub">${escapeHtml(p.className)} &middot; ${escapeHtml(p.guild || 'No Guild')}${loginPart}</div>
        ${renderBadges(p)}
      </td>
      <td><span class="role-pill">${wowIconImg(getRoleIconUrl(p.roleLabel || p.role), '', 14)}<span>${escapeHtml(p.roleLabel)}</span></span><div class="spec-sub">${escapeHtml(p.specLabel)}</div>${buildMetaBadgeHtml(p)}</td>
      <td class="score-cell">${buildScoreDisplay(p, isVerify, dash)}</td>
      ${buildQtyCells(p, isVerify, dash)}
      <td>${buildMissingPillsHtml(p, isVerify)}</td>
      <td class="num-cell">${p.gearscore ?? '&mdash;'}</td>
      <td class="num-cell">${p.logAvg ?? '&mdash;'}</td>
    </tr>
  `;
}

export function renderRosterTable(state) {
  updateSortHeadersForTable('#rosterTable', state.sortKey, state.sortDir);
  const players = getFilteredPlayers(state);
  document.getElementById('rosterVisibleCount').textContent = `Showing ${players.length} of ${state.audit.players.length} players`;

  const tbody = document.getElementById('rosterBody');
  if (players.length === 0) {
    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;color:var(--text-muted);padding:24px;">No players match the current filters.</td></tr>';
    return;
  }

  const rowsHtml = [];
  players.forEach((p, idx) => {
    const isExpanded = state.expandedPlayers.has(p.name);
    rowsHtml.push(buildRosterRowHtml(p, idx, isExpanded));
    if (isExpanded) rowsHtml.push(renderDetailRow(p));
  });
  tbody.innerHTML = rowsHtml.join('');
}

function toggleExpandedRow(state, name) {
  if (state.expandedPlayers.has(name)) state.expandedPlayers.delete(name);
  else state.expandedPlayers.add(name);
  renderRosterTable(state);
}

export function wireRosterEvents(state) {
  document.querySelectorAll('#rosterTable thead .sort-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.sort;
      state.sortDir = state.sortKey === key ? (state.sortDir === 'desc' ? 'asc' : 'desc') : key === 'name' || key === 'role' ? 'asc' : 'desc';
      state.sortKey = key;
      renderRosterTable(state);
    });
  });

  const rosterBody = document.getElementById('rosterBody');
  rosterBody.addEventListener('click', (e) => {
    const copyBtn = e.target.closest('.copy-reminder-btn');
    if (copyBtn) {
      e.stopPropagation();
      const player = state.audit.players.find((p) => p.name === copyBtn.dataset.player);
      if (player) copyText(buildReminderText(player), copyBtn);
      return;
    }
    if (e.target.closest('a, button')) return;
    const row = e.target.closest('.player-row');
    if (row) toggleExpandedRow(state, row.dataset.player);
  });

  rosterBody.addEventListener('keydown', (e) => {
    if ((e.key !== 'Enter' && e.key !== ' ') || e.target.closest('a, button')) return;
    const row = e.target.closest('.player-row');
    if (!row) return;
    e.preventDefault();
    toggleExpandedRow(state, row.dataset.player);
  });

  document.getElementById('rosterSearch').addEventListener('input', (e) => { state.filters.search = e.target.value; renderRosterTable(state); });
  document.getElementById('roleFilter').addEventListener('change', (e) => { state.filters.role = e.target.value; renderRosterTable(state); });
  document.getElementById('statusFilter').addEventListener('change', (e) => { state.filters.status = e.target.value; renderRosterTable(state); });
  document.getElementById('toggleUnverified').addEventListener('change', (e) => { state.filters.showUnverified = e.target.checked; renderRosterTable(state); });
  document.getElementById('toggleSpecMismatch').addEventListener('change', (e) => { state.filters.showSpecMismatch = e.target.checked; renderRosterTable(state); });

  document.getElementById('resetFiltersBtn').addEventListener('click', () => {
    state.filters = { search: '', role: 'ALL', status: 'ALL', showUnverified: true, showSpecMismatch: true };
    document.getElementById('rosterSearch').value = '';
    document.getElementById('roleFilter').value = 'ALL';
    document.getElementById('statusFilter').value = 'ALL';
    document.getElementById('toggleUnverified').checked = true;
    document.getElementById('toggleSpecMismatch').checked = true;
    renderRosterTable(state);
  });

  document.getElementById('copyAllSummaryBtn').addEventListener('click', (e) => {
    const top = state.audit.players
      .filter((p) => p.status === 'OK' && p.missingQty > 0)
      .slice(0, 8)
      .map((p) => `- ${p.name} (${p.roleLabel}): ${p.missingScore}/100 (${p.missingQty} missing)`)
      .join('\n');
    const summary = `Suppressed Guild Raid Enchant Audit (${state.audit.summary.verifiedCount}/${state.audit.summary.totalPlayers} verified, Avg Missing Score: ${state.audit.summary.avgMissingScore}):\n${top}`;
    copyText(summary, e.currentTarget);
  });
}
