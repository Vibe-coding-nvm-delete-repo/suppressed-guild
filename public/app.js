import { compareAuditedPlayers, playerSlug } from '/src/scoring.mjs';
import { compareImpactPlayers } from '/src/impact.mjs';
import {
  renderCoverageDonutSvg,
  renderMissingBySlotSvg,
  renderCheapVsBisRoiSvg,
  renderTopImpactPlayersSvg,
  renderPlayerComparisonSvg,
} from '/src/infographics.mjs';

const TAB_ROUTES = {
  '/': 'roster',
  '/roster': 'roster',
  '/impact': 'impact',
  '/dps-hps': 'impact',
  '/matrix': 'matrix',
  '/enchants': 'catalog',
  '/catalog': 'catalog',
};

const TAB_CANONICAL_PATH = {
  roster: '/roster',
  impact: '/impact',
  matrix: '/matrix',
  catalog: '/enchants',
};

const TAB_TITLES = {
  roster: 'WoW Forever Raid Enchant Audit — Suppressed',
  impact: 'DPS / HPS & Gold Cost — WoW Forever Raid Enchant Audit',
  matrix: 'Raid Enchant Matrix — WoW Forever Raid Enchant Audit',
  catalog: 'All Enchants Catalog — WoW Forever Raid Enchant Audit',
};

const MATRIX_SLOTS = [
  { key: 'NECK', label: 'Neck' },
  { key: 'BACK', label: 'Back' },
  { key: 'CHEST', label: 'Chest' },
  { key: 'WRIST', label: 'Wrist' },
  { key: 'HANDS', label: 'Hands' },
  { key: 'LEGS', label: 'Legs' },
  { key: 'FEET', label: 'Feet' },
  { key: 'MAIN_HAND', label: 'MH' },
  { key: 'OFF_HAND', label: 'OH' },
  { key: 'RANGED', label: 'Ranged' },
];

const LIGHT_CLASS_COLORS = {
  Warrior: '#7C2D12',
  Paladin: '#BE185D',
  Hunter: '#15803D',
  Rogue: '#A16207',
  Priest: '#334155',
  Shaman: '#1D4ED8',
  Mage: '#0369A1',
  Warlock: '#6D28D9',
  Druid: '#C2410C',
};

const state = {
  audit: null,
  activeTab: 'roster',
  activePlayerSlug: null,
  sortKey: 'missingScore',
  sortDir: 'desc',
  expandedPlayers: new Set(),
  impactSortKey: 'bisImpact',
  impactSortDir: 'desc',
  expandedImpactPlayers: new Set(),
  impactFilters: {
    search: '',
    role: 'ALL',
  },
  filters: {
    search: '',
    role: 'ALL',
    status: 'ALL',
    showUnverified: true,
    showSpecMismatch: true,
  },
  catalogFilters: {
    search: '',
    slot: 'ALL',
    tier: 'ALL',
  },
};

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function safeArmoryUrl(url) {
  if (typeof url !== 'string') return '#';
  const trimmed = url.trim();
  if (
    !trimmed.startsWith('https://foreverarmoury.com/') &&
    !trimmed.startsWith('https://armorywowforever.com/')
  ) {
    return '#';
  }
  return trimmed;
}

function getPlayerSlug(player) {
  return player?.slug || playerSlug(player?.name || '');
}

function renderPlayerProfileLink(player, extraClass = '') {
  const slug = getPlayerSlug(player);
  const href = `/${encodeURIComponent(slug)}`;
  const cls = extraClass ? `player-name player-profile-link ${extraClass}` : 'player-name player-profile-link';
  return `<a class="${cls}" href="${escapeHtml(href)}" data-route="/${escapeHtml(slug)}" style="color:${escapeHtml(
    getPlayerClassColor(player)
  )}">${escapeHtml(player.name)}</a>`;
}

function getPlayerClassColor(player) {
  if (player?.className && LIGHT_CLASS_COLORS[player.className]) {
    return LIGHT_CLASS_COLORS[player.className];
  }
  const color = player?.classColor;
  return typeof color === 'string' && /^#[0-9a-f]{3,6}$/i.test(color.trim()) ? color.trim() : '#334155';
}

function formatDate(iso) {
  if (!iso) return 'Unknown';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatShortDate(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatNum(n, decimals = 1) {
  if (!Number.isFinite(n)) return '0';
  return Number(n).toFixed(decimals);
}

function formatInt(n) {
  if (!Number.isFinite(n)) return '0';
  return Math.round(n).toLocaleString();
}

function getScoreBarColor(score) {
  if (score === null || score === undefined) return '#94A3B8';
  if (score >= 75) return '#DC2626';
  if (score >= 40) return '#D97706';
  return '#16A34A';
}

function verdictClass(verdict) {
  switch (verdict) {
    case 'OK':
      return 'verdict-ok';
    case 'UPGRADEABLE':
      return 'verdict-upgradeable';
    case 'MISSING':
      return 'verdict-missing';
    case 'NON_COMBAT':
    case 'WRONG_ROLE':
      return 'verdict-bad';
    case 'VERIFY':
      return 'verdict-verify';
    default:
      return 'verdict-na';
  }
}

function renderBadges(player) {
  if (!player.badges || player.badges.length === 0) return '';
  return `<div class="badge-row">${player.badges
    .map((b) => {
      let cls = 'badge-dual';
      if (b.code === 'VERIFY') cls = 'badge-verify';
      else if (b.code === 'SPEC_MISMATCH') cls = 'badge-spec';
      else if (b.code === 'LOW_ILVL_GEAR') cls = 'badge-lowilvl';
      return `<span class="badge ${cls}" title="${escapeHtml(b.detail)}">${escapeHtml(b.label)}</span>`;
    })
    .join('')}</div>`;
}

function buildReminderText(player) {
  if (player.status !== 'OK') {
    return `${player.name} (${player.className}, L${player.level}) — Armory blocked (HTTP 403). Please verify enchants in-game.`;
  }
  if (player.shoppingList.length === 0) {
    return `${player.name} — All audited affordable raid enchant slots are covered!`;
  }
  const items = player.shoppingList.map((s) => `${s.label} [${s.slots.join(', ')}]`).join('; ');
  return `@${player.name} (${player.roleLabel}) — Missing Score ${player.missingScore}/100 (${player.missingQty} missing, ${player.upgradeQty} upgradeable). Shopping list: ${items}`;
}

async function copyText(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
    const orig = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => {
      btn.textContent = orig;
    }, 1500);
  } catch {
    btn.textContent = 'Copy Failed';
  }
}

function formatSurvParts(surv) {
  if (!surv) return [];
  const parts = [];
  if (surv.defense > 0) parts.push(`+${formatInt(surv.defense)} Def`);
  if (surv.hp > 0) parts.push(`+${formatInt(surv.hp)} HP (${surv.stamina} Stam)`);
  if (surv.armor > 0) parts.push(`+${formatInt(surv.armor)} Armor`);
  if (surv.mana > 0) parts.push(`+${formatInt(surv.mana)} Mana (${surv.intellect} Int)`);
  if (surv.spirit > 0) parts.push(`+${formatInt(surv.spirit)} Spi`);
  if (surv.minorSpeed > 0) parts.push(surv.minorSpeed > 1 ? `${surv.minorSpeed}x Speed` : '+8% Speed');
  return parts;
}

function survEquals(a, b) {
  if (!a || !b) return false;
  return (
    a.stamina === b.stamina &&
    a.armor === b.armor &&
    a.defense === b.defense &&
    a.intellect === b.intellect &&
    a.spirit === b.spirit &&
    a.minorSpeed === b.minorSpeed
  );
}

function renderKpis() {
  const s = state.audit.summary;
  const imp = s.impact;
  const cheapSurv = imp?.cheap?.surv || {};

  document.getElementById('snapshotMeta').textContent =
    `Live Blizzard API Sync (via foreverarmoury.com) · ${s.verifiedCount}/${s.totalPlayers} Live · ${formatDate(state.audit.fetchedAt)}`;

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

function renderRosterInfographics() {
  const container = document.getElementById('rosterVisualOverview');
  if (!container || !state.audit) return;

  const s = state.audit.summary;
  const players = state.audit.players || [];
  const totalSlotsNeedingWork = (s.totalMissingEnchants || 0) + (s.totalUpgradeableEnchants || 0);

  container.innerHTML = `
    <article class="viz-card">
      <div class="viz-card-head">
        <div>
          <h2 class="viz-card-title">Raid Enchant Coverage</h2>
          <p class="viz-card-sub">${escapeHtml(s.totalEquippedValid)}/${escapeHtml(
    s.totalApplicableSlots
  )} slots covered &middot; ${escapeHtml(s.totalMissingEnchants)} missing &middot; ${escapeHtml(
    s.totalUpgradeableEnchants
  )} upgradeable</p>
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
          <p class="viz-card-sub">${escapeHtml(totalSlotsNeedingWork)} missing &amp; upgradeable slots across ${escapeHtml(
    s.verifiedCount
  )} players</p>
        </div>
      </div>
      <div class="viz-body">
        ${renderMissingBySlotSvg(players)}
      </div>
    </article>
  `;
}

function getFilteredPlayers() {
  const f = state.filters;
  const q = f.search.trim().toLowerCase();

  const filtered = state.audit.players.filter((p) => {
    if (!f.showUnverified && p.status === 'VERIFY') return false;
    if (!f.showSpecMismatch && p.badges.some((b) => b.code === 'SPEC_MISMATCH')) return false;
    if (f.role !== 'ALL' && p.role !== f.role) return false;

    if (f.status === 'MISSING_ANY' && !(p.status === 'OK' && p.missingQty > 0)) return false;
    if (f.status === 'SCORE_100' && !(p.status === 'OK' && p.missingScore === 100)) return false;
    if (f.status === 'HAS_UPGRADES' && !(p.status === 'OK' && p.upgradeQty > 0)) return false;
    if (f.status === 'VERIFY' && p.status !== 'VERIFY') return false;

    if (q) {
      const hay = [
        p.name,
        p.className,
        p.roleLabel,
        p.specLabel,
        p.guild,
        ...(p.slots || []).map((s) => `${s.slot} ${s.currentEnchant || ''} ${s.recommendedEnchant?.name || ''}`),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });

  const usingDefaultSort = state.sortKey === 'missingScore' && state.sortDir === 'desc';
  return filtered.sort((a, b) =>
    usingDefaultSort
      ? compareAuditedPlayers(a, b, 'default')
      : compareAuditedPlayers(a, b, state.sortKey, state.sortDir)
  );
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

  const slotRows = player.slots
    .map((s) => {
      const currentText = s.currentEnchant
        ? escapeHtml(s.currentEnchant)
        : '<span style="color:var(--text-muted)">None</span>';
      const socketNote = s.socketBonus
        ? `<span class="socket-note">Coating (${escapeHtml(s.socketBonus)}) ignored</span>`
        : '';
      const recText = s.recommendedEnchant
        ? `<strong>${escapeHtml(s.recommendedEnchant.name)}</strong><br><span style="color:var(--text-muted)">${escapeHtml(s.recommendedEnchant.source)}</span>`
        : '<span style="color:var(--ok-text)">Covered</span>';

      return `
        <tr>
          <td><strong>${escapeHtml(s.slotLabel)}</strong></td>
          <td>${s.itemName ? `${escapeHtml(s.itemName)}${s.itemIlvl ? ` <span style="color:var(--text-muted)">(iLvl ${escapeHtml(s.itemIlvl)})</span>` : ''}` : '<span style="color:var(--text-muted)">Empty</span>'}</td>
          <td>${currentText}${socketNote ? `<br>${socketNote}` : ''}</td>
          <td><span class="verdict-badge ${verdictClass(s.verdict)}" title="${escapeHtml(s.reason)}">${escapeHtml(s.verdict)}</span></td>
          <td>${recText}</td>
          <td class="num-cell">${s.applicable ? `${escapeHtml(s.penaltyPoints)} / ${escapeHtml(s.weight)}` : '0'}</td>
        </tr>
      `;
    })
    .join('');

  const shoppingHtml =
    player.shoppingList.length === 0
      ? '<p class="section-sub">No affordable enchants needed.</p>'
      : `<ul class="shopping-list">${player.shoppingList
          .map(
            (item) => `
            <li class="shopping-item">
              <div class="shopping-title">${escapeHtml(item.label)}</div>
              <div class="shopping-meta">Slots: ${escapeHtml(item.slots.join(', '))} &middot; ${escapeHtml(item.effect)}</div>
              <div class="shopping-meta">${escapeHtml(item.source)}</div>
            </li>
          `
          )
          .join('')}</ul>`;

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
                  <tr>
                    <th>Slot</th>
                    <th>Equipped Item</th>
                    <th>Current Enchant</th>
                    <th>Verdict</th>
                    <th>Recommended Affordable</th>
                    <th>Penalty</th>
                  </tr>
                </thead>
                <tbody>${slotRows}</tbody>
              </table>
            </div>
          </div>

          <div class="detail-panel">
            <h3>
              <span>Grouped Shopping List</span>
              <button type="button" class="btn btn-primary btn-sm copy-reminder-btn" data-player="${escapeHtml(player.name)}">
                Copy Raid Reminder
              </button>
            </h3>
            ${shoppingHtml}
          </div>
        </div>
      </td>
    </tr>
  `;
}

function updateSortHeaders() {
  const buttons = document.querySelectorAll('#rosterTable thead .sort-btn');
  for (const btn of buttons) {
    const th = btn.closest('th');
    const key = btn.dataset.sort;
    if (key === state.sortKey) {
      th.setAttribute('aria-sort', state.sortDir === 'asc' ? 'ascending' : 'descending');
    } else {
      th.setAttribute('aria-sort', 'none');
    }
  }
}

function renderRosterTable() {
  updateSortHeaders();
  const players = getFilteredPlayers();
  document.getElementById('rosterVisibleCount').textContent = `Showing ${players.length} of ${state.audit.players.length} players`;

  const tbody = document.getElementById('rosterBody');
  if (players.length === 0) {
    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;color:var(--text-muted);padding:24px;">No players match the current filters.</td></tr>';
    return;
  }

  const rowsHtml = [];
  players.forEach((p, idx) => {
    const isExpanded = state.expandedPlayers.has(p.name);
    const isVerify = p.status !== 'OK';
    const scoreDisplay = isVerify
      ? '<span style="color:var(--text-muted)">&mdash;</span>'
      : `<div class="score-wrap">
           <div class="score-bar"><div class="score-fill" style="width:${p.missingScore}%;background:${getScoreBarColor(p.missingScore)}"></div></div>
           <span class="score-num">${p.missingScore.toFixed(1)}</span>
         </div>`;

    const missingPill = isVerify
      ? '<span style="color:var(--text-muted)">&mdash;</span>'
      : `<span class="qty-pill ${p.missingQty > 0 ? 'qty-bad' : 'qty-ok'}">${p.missingQty}</span>`;

    const upgradePill = isVerify
      ? '<span style="color:var(--text-muted)">&mdash;</span>'
      : `<span class="qty-pill ${p.upgradeQty > 0 ? 'qty-warn' : ''}">${p.upgradeQty}</span>`;

    const equippedPill = isVerify
      ? '<span style="color:var(--text-muted)">&mdash;</span>'
      : `<span class="qty-pill ${p.equippedValidQty > 0 ? 'qty-ok' : 'qty-bad'}">${p.equippedValidQty}</span>`;

    let missingPillsHtml = '';
    if (isVerify) {
      missingPillsHtml = '<span class="badge badge-verify">Armory 403 &mdash; Verify In-Game</span>';
    } else {
      const badChips = p.missingImpactful.map(
        (s) =>
          `<span class="slot-chip chip-bad" title="${escapeHtml(s.reason)}">${escapeHtml(s.slotLabel)}: ${escapeHtml(
            s.recommendedEnchant?.name || 'Missing'
          )}</span>`
      );
      const upgChips = p.upgradeableSlots.map(
        (s) =>
          `<span class="slot-chip chip-warn" title="${escapeHtml(s.reason)}">${escapeHtml(s.slotLabel)}: Upg (${escapeHtml(
            s.currentEnchant
          )})</span>`
      );
      missingPillsHtml =
        badChips.length + upgChips.length > 0
          ? `<div class="missing-pills">${badChips.concat(upgChips).join('')}</div>`
          : '<span class="verdict-badge verdict-ok">All Covered</span>';
    }

    const lastLoginLabel = formatShortDate(p.lastLogin);

    rowsHtml.push(`
      <tr class="player-row ${isExpanded ? 'expanded' : ''}" data-player="${escapeHtml(p.name)}" tabindex="0" aria-expanded="${isExpanded}">
        <td class="col-rank">${idx + 1}</td>
        <td class="player-cell">
          <div class="player-name-row">
            ${renderPlayerProfileLink(p)}
            <a class="armory-link" href="${escapeHtml(safeArmoryUrl(p.armoryUrl))}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">Armory</a>
          </div>
          <div class="player-sub">${escapeHtml(p.className)} &middot; ${escapeHtml(p.guild || 'No Guild')}${lastLoginLabel ? ` &middot; Last Login: ${escapeHtml(lastLoginLabel)}` : ''}</div>
          ${renderBadges(p)}
        </td>
        <td>
          <span class="role-pill">${escapeHtml(p.roleLabel)}</span>
          <div class="spec-sub">${escapeHtml(p.specLabel)}</div>
        </td>
        <td class="score-cell">${scoreDisplay}</td>
        <td>${missingPill}</td>
        <td>${upgradePill}</td>
        <td>${equippedPill}</td>
        <td>${missingPillsHtml}</td>
        <td class="num-cell">${p.gearscore !== null && p.gearscore !== undefined ? escapeHtml(p.gearscore) : '&mdash;'}</td>
        <td class="num-cell">${p.logAvg !== null && p.logAvg !== undefined ? escapeHtml(p.logAvg) : '&mdash;'}</td>
      </tr>
    `);

    if (isExpanded) {
      rowsHtml.push(renderDetailRow(p));
    }
  });

  tbody.innerHTML = rowsHtml.join('');
}

function renderMatrix() {
  const head = document.getElementById('matrixHead');
  const body = document.getElementById('matrixBody');

  head.innerHTML = `
    <tr>
      <th>Player</th>
      ${MATRIX_SLOTS.map((s) => `<th>${escapeHtml(s.label)}</th>`).join('')}
      <th>Score</th>
    </tr>
  `;

  body.innerHTML = state.audit.players
    .map((p) => {
      const cells = MATRIX_SLOTS.map((ms) => {
        if (p.status !== 'OK') {
          return `<td><button type="button" class="matrix-cell-btn verdict-verify" data-player="${escapeHtml(p.name)}" data-slot="${ms.key}" title="Verify in-game (Armory 403)">?</button></td>`;
        }
        const slot = p.slots.find((x) => x.slot === ms.key);
        if (!slot || !slot.applicable) {
          return `<td><span class="verdict-badge verdict-na">&mdash;</span></td>`;
        }
        const shortText =
          slot.verdict === 'OK'
            ? 'OK'
            : slot.verdict === 'UPGRADEABLE'
              ? 'UPG'
              : slot.verdict === 'NON_COMBAT'
                ? 'Utility'
                : slot.verdict === 'WRONG_ROLE'
                  ? 'Role'
                  : 'Miss';
        const tip = `${p.name} - ${slot.slotLabel}: ${slot.currentEnchant || 'None'} -> ${
          slot.recommendedEnchant?.name || 'Covered'
        }`;
        return `<td><button type="button" class="matrix-cell-btn ${verdictClass(slot.verdict)}" data-player="${escapeHtml(
          p.name
        )}" data-slot="${ms.key}" title="${escapeHtml(tip)}">${shortText}</button></td>`;
      }).join('');

      return `
        <tr>
          <td>
            ${renderPlayerProfileLink(p)}
            <div style="font-size:12px;color:var(--text-muted)">${escapeHtml(p.roleLabel)}</div>
          </td>
          ${cells}
          <td class="num-cell"><strong>${p.missingScore !== null ? p.missingScore.toFixed(1) : 'VERIFY'}</strong></td>
        </tr>
      `;
    })
    .join('');
}

function renderCatalog() {
  const f = state.catalogFilters;
  const q = f.search.trim().toLowerCase();

  const affordable = state.audit.catalog.affordable.filter((e) => {
    if (f.slot !== 'ALL' && !e.slot.includes(f.slot)) return false;
    if (f.tier !== 'ALL' && e.tier !== f.tier) return false;
    if (q) {
      const hay = `${e.name} ${e.slot} ${e.effect} ${e.source} ${e.roles.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  document.getElementById('affordableCatalogBody').innerHTML = affordable
    .map(
      (e) => `
      <tr>
        <td><strong>${escapeHtml(e.slot)}</strong></td>
        <td><strong>${escapeHtml(e.name)}</strong></td>
        <td>${escapeHtml(e.effect)}</td>
        <td>${escapeHtml(e.roles.join(', '))}</td>
        <td>${escapeHtml(e.source)}</td>
        <td><span class="tier-pill ${e.tier === 'TIER_1_BUDGET' ? 'tier-1' : 'tier-2'}">${
          e.tier === 'TIER_1_BUDGET' ? 'Tier 1 Budget' : 'Tier 2 Mid'
        }</span></td>
        <td class="num-cell">${e.equippedCount}</td>
        <td class="num-cell"><strong>${e.neededCount}</strong></td>
      </tr>
    `
    )
    .join('');

  const seen = state.audit.catalog.seenEnchants.filter((e) => {
    if (f.slot !== 'ALL' && !e.slots.includes(f.slot)) return false;
    if (q) {
      const hay = `${e.name} ${e.slots.join(' ')} ${e.players.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  document.getElementById('seenCatalogBody').innerHTML = seen
    .map(
      (e) => `
      <tr>
        <td><strong>${escapeHtml(e.name)}</strong></td>
        <td class="num-cell">${e.count}</td>
        <td>${escapeHtml(e.slots.join(', '))}</td>
        <td>${e.verdicts
          .map((v) => `<span class="verdict-badge ${verdictClass(v)}">${escapeHtml(v)}</span>`)
          .join(' ')}</td>
        <td>${escapeHtml(e.players.join(', '))}</td>
      </tr>
    `
    )
    .join('');

  document.getElementById('excludedCatalogBody').innerHTML = state.audit.catalog.excluded
    .map(
      (e) => `
      <tr>
        <td><strong>${escapeHtml(e.slot)}</strong></td>
        <td><strong>${escapeHtml(e.name)}</strong></td>
        <td>${escapeHtml(e.effect)}</td>
        <td>${escapeHtml(e.source)}</td>
        <td>${escapeHtml(e.reason)}</td>
      </tr>
    `
    )
    .join('');
}

function formatThroughputCell(metric, stats) {
  if (metric === 'MITIGATION') {
    return `<span class="badge badge-mitigation" title="Tank stats provide Mitigation / Survivability rather than DPS">0 (Mitigation)</span>`;
  }
  const isHeal = metric === 'HPS';
  const mid = isHeal ? stats.hpsMid : stats.dpsMid;
  const low = isHeal ? stats.hpsLow : stats.dpsLow;
  const high = isHeal ? stats.hpsHigh : stats.dpsHigh;
  const unit = isHeal ? 'eHPS' : 'DPS';
  if (mid === 0) {
    return `<span style="color:var(--text-muted)">0 ${unit}</span>`;
  }
  return `
    <div class="impact-num-main ${isHeal ? 'impact-hps' : 'impact-dps'}">+${formatNum(mid, 2)} ${unit}</div>
    <div class="impact-num-range">[${formatNum(low, 1)}&ndash;${formatNum(high, 1)}]</div>
  `;
}

function formatSurvCell(cheapSurv, bisSurv) {
  const cheapParts = formatSurvParts(cheapSurv);
  const bisParts = formatSurvParts(bisSurv);
  const same = survEquals(cheapSurv, bisSurv);

  if (cheapParts.length === 0 && bisParts.length === 0) {
    return '<span style="color:var(--text-muted)">&mdash;</span>';
  }

  const mainLine =
    cheapParts.length > 0
      ? `<div class="surv-main">${escapeHtml(cheapParts.join(' · '))}</div>`
      : '<div class="surv-main" style="color:var(--text-muted)">0 Cheap surv</div>';

  const bisLine =
    !same && bisParts.length > 0
      ? `<div class="surv-bis-diff">BiS: ${escapeHtml(bisParts.join(' · '))}</div>`
      : !same && bisParts.length === 0
        ? '<div class="surv-bis-diff">BiS: 0 surv</div>'
        : '';

  return `${mainLine}${bisLine}`;
}

function renderImpactSummary() {
  const imp = state.audit?.summary?.impact;
  if (!imp) return;

  document.getElementById('impactFightProjections').innerHTML =
    `<strong>Fight Projections (Bandalar ${escapeHtml(imp.fightDurations.bandalarLabel)} + Old Gloomlurker ${escapeHtml(imp.fightDurations.oldGloomlurkerLabel)} = ${escapeHtml(imp.fightDurations.totalLabel)}):</strong> ` +
    `+${formatInt(imp.projections.totalFightExtraDmgCheap)} Cheap / +${formatInt(imp.projections.totalFightExtraDmgBis)} BiS extra dmg &middot; ` +
    `+${formatInt(imp.projections.totalFightExtraHealCheap)} Cheap / +${formatInt(imp.projections.totalFightExtraHealBis)} BiS extra eHeal`;

  document.getElementById('impactMarketNote').textContent = imp.marketNote;
}

function renderImpactInfographics() {
  const container = document.getElementById('impactVisualOverview');
  if (!container || !state.audit) return;

  const imp = state.audit.summary?.impact;
  const players = state.audit.players || [];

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
      <div class="viz-body">
        ${renderCheapVsBisRoiSvg(imp)}
      </div>
    </article>
    <article class="viz-card">
      <div class="viz-card-head">
        <div>
          <h2 class="viz-card-title">Top 6 Raid Impact Priorities</h2>
          <p class="viz-card-sub">Highest recoverable DPS / eHPS gains (click any row to open profile)</p>
        </div>
      </div>
      <div class="viz-body">
        ${renderTopImpactPlayersSvg(players)}
      </div>
    </article>
  `;
}

function updateImpactSortHeaders() {
  const buttons = document.querySelectorAll('#impactTable thead .sort-btn');
  for (const btn of buttons) {
    const th = btn.closest('th');
    const key = btn.dataset.sort;
    if (key === state.impactSortKey) {
      th.setAttribute('aria-sort', state.impactSortDir === 'asc' ? 'ascending' : 'descending');
    } else {
      th.setAttribute('aria-sort', 'none');
    }
  }
}

function getFilteredImpactPlayers() {
  const f = state.impactFilters;
  const q = f.search.trim().toLowerCase();

  const filtered = state.audit.players.filter((p) => {
    if (f.role !== 'ALL' && p.role !== f.role) return false;
    if (q) {
      const slots = (p.impact?.slotBreakdown || [])
        .map((s) => `${s.slotLabel} ${s.cheap.enchantName} ${s.bis.enchantName}`)
        .join(' ');
      const hay = `${p.name} ${p.className} ${p.roleLabel} ${p.specLabel} ${p.impact?.specProfileLabel || ''} ${slots}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const usingDefaultSort = state.impactSortKey === 'bisImpact' && state.impactSortDir === 'desc';
  return filtered.sort((a, b) =>
    usingDefaultSort
      ? compareImpactPlayers(a, b, 'default')
      : compareImpactPlayers(a, b, state.impactSortKey, state.impactSortDir)
  );
}

function renderImpactDetailRow(player) {
  const imp = player.impact;
  if (!imp || imp.slotBreakdown.length === 0) {
    return `
      <tr class="detail-row impact-detail-row">
        <td colspan="10">
          <div class="detail-panel">
            <p class="section-sub">No missing or upgradeable slots for ${escapeHtml(player.name)} (all equipped slots already OK — zero double-counting).</p>
          </div>
        </td>
      </tr>
    `;
  }

  const isHeal = imp.primaryMetric === 'HPS';
  const isTank = imp.primaryMetric === 'MITIGATION';
  const unit = isHeal ? 'eHPS' : 'DPS';

  const slotRows = imp.slotBreakdown
    .map((s) => {
      const cheapGain = isTank
        ? '<span class="badge badge-mitigation">Mitigation</span>'
        : `+${formatNum(isHeal ? s.cheap.hpsMid : s.cheap.dpsMid, 2)} ${unit} <span style="color:var(--text-muted)">[${formatNum(
            isHeal ? s.cheap.hpsLow : s.cheap.dpsLow,
            1
          )}-${formatNum(isHeal ? s.cheap.hpsHigh : s.cheap.dpsHigh, 1)}]</span>`;

      const bisGain = isTank
        ? '<span class="badge badge-mitigation">Mitigation</span>'
        : `+${formatNum(isHeal ? s.bis.hpsMid : s.bis.dpsMid, 2)} ${unit} <span style="color:var(--text-muted)">[${formatNum(
            isHeal ? s.bis.hpsLow : s.bis.dpsLow,
            1
          )}-${formatNum(isHeal ? s.bis.hpsHigh : s.bis.dpsHigh, 1)}]</span>`;

      const cheapTag = s.cheap.tag ? ` <span class="badge badge-spec">${escapeHtml(s.cheap.tag)}</span>` : '';
      const bisTag = s.bis.tag ? ` <span class="badge badge-spec">${escapeHtml(s.bis.tag)}</span>` : '';

      return `
        <tr>
          <td>
            <strong>${escapeHtml(s.slotLabel)}</strong>
            <div style="font-size:12px;color:var(--text-muted)">${escapeHtml(s.verdict)}${s.currentEnchant ? `: ${escapeHtml(s.currentEnchant)}` : ''}</div>
          </td>
          <td>
            <strong>${escapeHtml(s.cheap.enchantName)}</strong>${cheapTag}
            <div style="font-size:12px;color:var(--text-secondary)">${escapeHtml(s.cheap.statGain)}${s.cheap.note ? ` · ${escapeHtml(s.cheap.note)}` : ''}</div>
          </td>
          <td class="num-cell">${cheapGain}</td>
          <td class="num-cell">~${formatNum(s.cheap.goldMid, 0)}g <span style="color:var(--text-muted)">[${formatNum(s.cheap.goldLow, 0)}-${formatNum(s.cheap.goldHigh, 0)}]</span></td>
          <td>
            <strong>${escapeHtml(s.bis.enchantName)}</strong>${bisTag}
            <div style="font-size:12px;color:var(--text-secondary)">${escapeHtml(s.bis.statGain)}${s.bis.note ? ` · ${escapeHtml(s.bis.note)}` : ''}</div>
          </td>
          <td class="num-cell">${bisGain}</td>
          <td class="num-cell">~${formatNum(s.bis.goldMid, 0)}g <span style="color:var(--text-muted)">[${formatNum(s.bis.goldLow, 0)}-${formatNum(s.bis.goldHigh, 0)}]</span></td>
        </tr>
      `;
    })
    .join('');

  const cheapSurvText = formatSurvParts(imp.cheap.surv).join(' · ') || '0';
  const bisSurvText = formatSurvParts(imp.bis.surv).join(' · ') || '0';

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
                <tr>
                  <th>Slot / Status</th>
                  <th>Cheap Minimum Enchant</th>
                  <th>Cheap Gain</th>
                  <th>Cheap Gold</th>
                  <th>Most Expensive BiS</th>
                  <th>BiS Gain</th>
                  <th>BiS Gold</th>
                </tr>
              </thead>
              <tbody>${slotRows}</tbody>
              <tfoot>
                <tr class="impact-total-foot">
                  <td><strong>Total (${imp.missingSlotsCount} slots)</strong></td>
                  <td>
                    Cheap Minimum Total
                    <div style="font-size:12px;color:var(--text-muted)">Surv/Mana: ${escapeHtml(cheapSurvText)}</div>
                  </td>
                  <td class="num-cell"><strong>${
                    isTank ? '0 (Mitigation)' : `+${formatNum(isHeal ? imp.cheap.hpsMid : imp.cheap.dpsMid, 2)} ${unit}`
                  }</strong></td>
                  <td class="num-cell"><strong>~${formatNum(imp.cheap.goldMid, 1)}g</strong></td>
                  <td>
                    Most Expensive BiS Total
                    <div style="font-size:12px;color:var(--text-muted)">Surv/Mana: ${escapeHtml(bisSurvText)}</div>
                  </td>
                  <td class="num-cell"><strong>${
                    isTank ? '0 (Mitigation)' : `+${formatNum(isHeal ? imp.bis.hpsMid : imp.bis.dpsMid, 2)} ${unit}`
                  }</strong></td>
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

function renderImpactTable() {
  updateImpactSortHeaders();
  const players = getFilteredImpactPlayers();
  document.getElementById('impactVisibleCount').textContent = `Showing ${players.length} of ${state.audit.players.length} players`;

  const tbody = document.getElementById('impactBody');
  if (players.length === 0) {
    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;color:var(--text-muted);padding:24px;">No players match the current filters.</td></tr>';
    return;
  }

  const rowsHtml = [];
  players.forEach((p, idx) => {
    const imp = p.impact;
    const isExpanded = state.expandedImpactPlayers.has(p.name);
    const isTank = imp.primaryMetric === 'MITIGATION';
    const isHeal = imp.primaryMetric === 'HPS';
    const unit = isHeal ? 'eHPS' : 'DPS';

    const valueDisplay = isTank
      ? '<span style="color:var(--text-muted)">Mitigation</span>'
      : `<div><strong>${formatNum(imp.valuePer100gCheap, 1)}</strong> <span style="color:var(--text-muted)">${unit}/100g</span></div>
         <div class="impact-num-range">BiS: ${formatNum(imp.valuePer100gBis, 1)}</div>`;

    rowsHtml.push(`
      <tr class="player-row impact-player-row ${isExpanded ? 'expanded' : ''}" data-player="${escapeHtml(p.name)}" tabindex="0" aria-expanded="${isExpanded}">
        <td class="col-rank">${idx + 1}</td>
        <td class="player-cell">
          <div class="player-name-row">
            ${renderPlayerProfileLink(p)}
          </div>
          <div class="player-sub">${escapeHtml(p.className)} &middot; ${escapeHtml(imp.specProfileLabel)}</div>
        </td>
        <td>
          <span class="role-pill">${escapeHtml(p.roleLabel)}</span>
          <div class="spec-sub">${escapeHtml(p.specLabel)}</div>
        </td>
        <td><span class="qty-pill ${imp.missingSlotsCount > 0 ? 'qty-warn' : 'qty-ok'}">${imp.missingSlotsCount}</span></td>
        <td class="num-cell">${formatThroughputCell(imp.primaryMetric, imp.cheap)}</td>
        <td class="num-cell">${formatThroughputCell(imp.primaryMetric, imp.bis)}</td>
        <td class="surv-cell">${formatSurvCell(imp.cheap.surv, imp.bis.surv)}</td>
        <td class="num-cell">
          <div><strong>~${formatNum(imp.cheap.goldMid, 1)}g</strong></div>
          <div class="impact-num-range">[${formatNum(imp.cheap.goldLow, 0)}&ndash;${formatNum(imp.cheap.goldHigh, 0)}g]</div>
        </td>
        <td class="num-cell">
          <div><strong>~${formatNum(imp.bis.goldMid, 1)}g</strong></div>
          <div class="impact-num-range">+${formatNum(imp.deltaGoldMid, 1)}g vs Cheap</div>
        </td>
        <td class="num-cell">${valueDisplay}</td>
      </tr>
    `);

    if (isExpanded) {
      rowsHtml.push(renderImpactDetailRow(p));
    }
  });

  tbody.innerHTML = rowsHtml.join('');
}

function renderProfilePage(player) {
  const panel = document.getElementById('panel-profile');
  const slug = getPlayerSlug(player);
  const players = state.audit.players || [];
  const idx = players.findIndex((p) => getPlayerSlug(p) === slug);
  const prevPlayer = players.length > 1 ? players[(idx - 1 + players.length) % players.length] : null;
  const nextPlayer = players.length > 1 ? players[(idx + 1) % players.length] : null;
  const prevSlug = prevPlayer ? getPlayerSlug(prevPlayer) : '';
  const nextSlug = nextPlayer ? getPlayerSlug(nextPlayer) : '';

  const imp = player.impact;
  const isVerify = player.status !== 'OK';
  const applicableSlots = (player.slots || []).filter((s) => s.applicable);
  const impBySlot = new Map((imp?.slotBreakdown || []).map((s) => [s.slot, s]));

  const isHeal = imp?.primaryMetric === 'HPS';
  const isTank = imp?.primaryMetric === 'MITIGATION';
  const unit = isHeal ? 'eHPS' : 'DPS';

  // KPI 1: Enchant Score
  const scoreMain = isVerify ? 'VERIFY (403)' : `${player.missingScore.toFixed(1)} / 100`;
  const scoreSub = isVerify
    ? 'Armory endpoint blocked; verify in-game'
    : `${player.equippedValidQty}/${applicableSlots.length} covered &middot; ${player.missingQty} missing &middot; ${player.upgradeQty} upgrades`;

  // KPI 2: DPS / HPS Recoverable
  let throughputMain = '0 DPS (Mitigation)';
  let throughputSub = 'Tank survivability &amp; threat mitigation slots only';
  if (!isTank && imp) {
    const cheapVal = isHeal ? imp.cheap.hpsMid : imp.cheap.dpsMid;
    const bisVal = isHeal ? imp.bis.hpsMid : imp.bis.dpsMid;
    const fightCheap = isHeal ? imp.fightExtraHealCheapMid : imp.fightExtraDmgCheapMid;
    const fightBis = isHeal ? imp.fightExtraHealBisMid : imp.fightExtraDmgBisMid;
    const fightUnit = isHeal ? 'eHeal' : 'dmg';
    throughputMain = `<span class="${isHeal ? 'impact-hps' : 'impact-dps'}">+${formatNum(cheapVal, 2)} ${unit}</span> <span class="kpi-muted">Cheap</span> vs +${formatNum(bisVal, 2)} ${unit} <span class="kpi-muted">BiS</span>`;
    throughputSub = `+${formatInt(fightCheap)} Cheap / +${formatInt(fightBis)} BiS ${fightUnit} over 10m 48s fight`;
  }

  // KPI 3: Survivability & Mana Lost
  const cheapSurv = imp?.cheap?.surv || { stamina: 0, hp: 0, armor: 0, defense: 0, intellect: 0, mana: 0, spirit: 0, minorSpeed: 0 };
  const bisSurv = imp?.bis?.surv || cheapSurv;
  const survMain = `+${formatInt(cheapSurv.armor)} Armor &middot; +${formatInt(cheapSurv.hp)} HP (+${formatInt(cheapSurv.stamina)} Stam)`;
  const survSub = `+${formatInt(cheapSurv.mana)} Mana (+${formatInt(cheapSurv.intellect)} Int) &middot; +${formatInt(cheapSurv.spirit)} Spirit &middot; +${formatInt(cheapSurv.defense)} Def &middot; ${formatInt(cheapSurv.minorSpeed)} Minor Speed${
    !survEquals(cheapSurv, bisSurv) ? ` &middot; BiS: ${escapeHtml(formatSurvParts(bisSurv).join(' · ') || '0')}` : ''
  }`;

  // KPI 4: Estimated Gold Cost
  const goldMain = imp
    ? `<span class="impact-ok">~${formatNum(imp.cheap.goldMid, 1)}g</span> <span class="kpi-muted">Cheap</span> vs ~${formatNum(imp.bis.goldMid, 1)}g <span class="kpi-muted">BiS</span>`
    : '0g';
  const goldSub = imp
    ? `Cheap [${formatNum(imp.cheap.goldLow, 0)}&ndash;${formatNum(imp.cheap.goldHigh, 0)}g] &middot; BiS [${formatNum(imp.bis.goldLow, 0)}&ndash;${formatNum(imp.bis.goldHigh, 0)}g] &middot; Save ~${formatNum(imp.deltaGoldMid, 1)}g`
    : 'No missing slots';

  const formatSlotTier = (tierData, fallbackText) => {
    if (!tierData) return `<span style="color:var(--text-muted)">${fallbackText}</span>`;
    const tagHtml = tierData.tag ? ` <span class="badge badge-spec">${escapeHtml(tierData.tag)}</span>` : '';
    const gainHtml = isTank
      ? '<span class="badge badge-mitigation">Mitigation</span>'
      : `<span class="${isHeal ? 'impact-hps' : 'impact-dps'}">+${formatNum(
          isHeal ? tierData.hpsMid : tierData.dpsMid,
          2
        )} ${unit}</span>`;
    return `
      <div><strong>${escapeHtml(tierData.enchantName)}</strong>${tagHtml}</div>
      <div class="profile-slot-sub">${escapeHtml(tierData.statGain)}</div>
      <div class="profile-slot-metrics">${gainHtml} &middot; <strong>~${formatNum(tierData.goldMid, 0)}g</strong> <span style="color:var(--text-muted)">[${formatNum(tierData.goldLow, 0)}&ndash;${formatNum(tierData.goldHigh, 0)}g]</span></div>
    `;
  };

  const slotRowsHtml = isVerify
    ? `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:20px;">Armory returned HTTP 403 anti-bot gate for ${escapeHtml(player.name)}. Verify enchants in-game.</td></tr>`
    : (player.slots || [])
        .map((s) => {
          const impSlot = impBySlot.get(s.slot);
          const itemDisplay = s.itemName
            ? `<strong>${escapeHtml(s.itemName)}</strong>${s.itemIlvl ? ` <span style="color:var(--text-muted)">(iLvl ${escapeHtml(s.itemIlvl)})</span>` : ''}`
            : '<span style="color:var(--text-muted)">Empty</span>';
          const currentDisplay = s.currentEnchant
            ? escapeHtml(s.currentEnchant)
            : '<span style="color:var(--text-muted)">None</span>';
          const socketNote = s.socketBonus
            ? `<div class="socket-note">Coating (${escapeHtml(s.socketBonus)}) ignored</div>`
            : '';

          let cheapHtml;
          let bisHtml;
          if (impSlot) {
            cheapHtml = formatSlotTier(impSlot.cheap, '&mdash;');
            bisHtml = formatSlotTier(impSlot.bis, '&mdash;');
          } else if (s.verdict === 'OK') {
            cheapHtml = '<span style="color:var(--ok-text);font-weight:600">Covered (0g)</span>';
            bisHtml = '<span style="color:var(--ok-text);font-weight:600">Covered</span>';
          } else {
            cheapHtml = '<span style="color:var(--text-muted)">&mdash;</span>';
            bisHtml = '<span style="color:var(--text-muted)">&mdash;</span>';
          }

          return `
            <tr>
              <td>
                <strong>${escapeHtml(s.slotLabel)}</strong>
                <div style="font-size:11.5px;color:var(--text-muted)">${s.applicable ? `${s.weight} pts` : 'N/A'}</div>
              </td>
              <td>${itemDisplay}</td>
              <td>${currentDisplay}${socketNote}</td>
              <td><span class="verdict-badge ${verdictClass(s.verdict)}" title="${escapeHtml(s.reason)}">${escapeHtml(s.verdict)}</span></td>
              <td>${cheapHtml}</td>
              <td>${bisHtml}</td>
            </tr>
          `;
        })
        .join('');

  const shoppingHtml =
    !player.shoppingList || player.shoppingList.length === 0
      ? '<p class="section-sub">All applicable raid enchant slots are covered!</p>'
      : `<ul class="shopping-list">${player.shoppingList
          .map(
            (item) => `
            <li class="shopping-item">
              <div class="shopping-title">${escapeHtml(item.label)}</div>
              <div class="shopping-meta">Slots: ${escapeHtml(item.slots.join(', '))} &middot; ${escapeHtml(item.effect)}</div>
              <div class="shopping-meta">${escapeHtml(item.source)}</div>
            </li>
          `
          )
          .join('')}</ul>`;

  panel.innerHTML = `
    <div class="profile-topbar">
      <div class="profile-nav-left">
        <a class="btn btn-subtle" href="/roster" data-route="/roster">&larr; Back to Roster</a>
        ${
          prevPlayer
            ? `<a class="btn btn-subtle" href="/${escapeHtml(prevSlug)}" data-route="/${escapeHtml(prevSlug)}">&larr; ${escapeHtml(prevPlayer.name)}</a>`
            : ''
        }
        ${
          nextPlayer
            ? `<a class="btn btn-subtle" href="/${escapeHtml(nextSlug)}" data-route="/${escapeHtml(nextSlug)}">${escapeHtml(nextPlayer.name)} &rarr;</a>`
            : ''
        }
      </div>
      <div class="profile-nav-right">
        <button type="button" class="btn btn-subtle copy-profile-link-btn" data-slug="${escapeHtml(slug)}">Copy Profile Link</button>
        <a class="btn btn-primary" href="${escapeHtml(safeArmoryUrl(player.armoryUrl))}" target="_blank" rel="noopener noreferrer">Forever Armoury &nearr;</a>
      </div>
    </div>

    <section class="profile-hero-card">
      <div class="profile-hero-main">
        <div>
          <div class="profile-eyebrow">Suppressed &middot; Level ${escapeHtml(player.level)} ${escapeHtml(player.className)} &middot; ${escapeHtml(player.roleLabel)}</div>
          <h2 class="profile-player-name" style="color:${escapeHtml(getPlayerClassColor(player))}">${escapeHtml(player.name)}</h2>
          <div class="profile-meta-line">
            Spec: <strong>${escapeHtml(player.specLabel)}</strong> &middot;
            Guild: <strong>${escapeHtml(player.guild || 'Suppressed')}</strong> &middot;
            Last Login: <strong>${escapeHtml(formatDate(player.lastLogin))}</strong>
          </div>
          <div class="profile-meta-line">
            Avg iLvl: <strong>${player.averageIlvl ?? '&mdash;'}</strong> &middot;
            GearScore: <strong>${player.gearscore ?? '&mdash;'}</strong> &middot;
            Weapon Group: <strong>${escapeHtml(player.weaponGroup)}</strong>
          </div>
          ${renderBadges(player)}
        </div>

        <div class="profile-hero-widgets">
          <div class="profile-donut-box">
            <div class="kpi-label">Slot Coverage</div>
            ${renderCoverageDonutSvg({
              covered: isVerify ? 0 : player.equippedValidQty,
              missing: isVerify ? 0 : player.missingQty,
              upgradeable: isVerify ? 0 : player.upgradeQty,
              total: isVerify ? 0 : applicableSlots.length,
              size: 112,
            })}
          </div>

          <div class="profile-parses-box">
            <div class="kpi-label">Last 20-Man Hyjal Raid Parses</div>
            <div class="profile-parses-grid">
              <div class="parse-stat">
                <span class="parse-label">Log Avg</span>
                <span class="parse-value">${player.logAvg !== null && player.logAvg !== undefined ? escapeHtml(player.logAvg) : '&mdash;'}</span>
              </div>
              <div class="parse-stat">
                <span class="parse-label">Bandalar 3:56</span>
                <span class="parse-value">${player.bandalar !== null && player.bandalar !== undefined ? escapeHtml(player.bandalar) : '&mdash;'}</span>
              </div>
              <div class="parse-stat">
                <span class="parse-label">Old Gloomlurker 6:52</span>
                <span class="parse-value">${player.oldGloor !== null && player.oldGloor !== undefined ? escapeHtml(player.oldGloor) : '&mdash;'}</span>
              </div>
              ${
                player.tankAvg !== null && player.tankAvg !== undefined
                  ? `<div class="parse-stat"><span class="parse-label">Tank Avg</span><span class="parse-value">${escapeHtml(player.tankAvg)}</span></div>`
                  : ''
              }
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="kpi-grid profile-kpi-grid" aria-label="Player Enchant Summary">
      <article class="kpi-card">
        <div class="kpi-label">Enchant Score</div>
        <div class="kpi-value">${scoreMain}</div>
        <div class="kpi-sub">${scoreSub}</div>
      </article>
      <article class="kpi-card">
        <div class="kpi-label">DPS / HPS Recoverable</div>
        <div class="kpi-value kpi-value-sm">${throughputMain}</div>
        <div class="kpi-sub">${throughputSub}</div>
      </article>
      <article class="kpi-card">
        <div class="kpi-label">Survivability &amp; Mana Lost</div>
        <div class="kpi-value kpi-value-sm">${survMain}</div>
        <div class="kpi-sub">${survSub}</div>
      </article>
      <article class="kpi-card">
        <div class="kpi-label">Estimated Gold Cost</div>
        <div class="kpi-value kpi-value-sm">${goldMain}</div>
        <div class="kpi-sub">${goldSub}</div>
      </article>
    </section>

    <section class="viz-card profile-comparison-card" aria-label="Cheap Minimum vs Most Expensive BiS Comparison">
      <div class="viz-card-head">
        <div>
          <h2 class="viz-card-title">Cheap Minimum vs. Most Expensive BiS</h2>
          <p class="viz-card-sub">Per-player throughput &amp; gold cost comparison across missing / upgradeable slots</p>
        </div>
      </div>
      <div class="viz-body">
        ${renderPlayerComparisonSvg(player)}
      </div>
    </section>

    <div class="profile-content-grid">
      <div class="detail-panel profile-slots-panel">
        <h3>
          <span>Slot-by-Slot Gear &amp; Enchant Audit</span>
          <span class="section-sub">Weighted Penalty: ${escapeHtml(player.weightedMissingPoints ?? 0)} / ${escapeHtml(player.totalApplicableWeight ?? 0)} pts</span>
        </h3>
        <div class="table-scroll">
          <table class="audit-table profile-slot-table">
            <thead>
              <tr>
                <th scope="col">Slot</th>
                <th scope="col">Equipped Item</th>
                <th scope="col">Current Enchant</th>
                <th scope="col">Verdict</th>
                <th scope="col">Cheap Minimum</th>
                <th scope="col">Most Expensive BiS</th>
              </tr>
            </thead>
            <tbody>${slotRowsHtml}</tbody>
          </table>
        </div>
      </div>

      <div class="detail-panel profile-shopping-panel">
        <h3>
          <span>Grouped Shopping List</span>
          <button type="button" class="btn btn-primary btn-sm copy-reminder-btn" data-player="${escapeHtml(player.name)}">
            Copy Whisper / Discord Reminder
          </button>
        </h3>
        ${shoppingHtml}
      </div>
    </div>
  `;
}

function findPlayerByRouteSegment(segment) {
  let decoded = segment;
  try {
    decoded = decodeURIComponent(segment);
  } catch {
    return null;
  }
  const normalizedSlug = playerSlug(decoded);
  const lowerDecoded = decoded.toLowerCase();
  return (
    (state.audit.players || []).find(
      (p) => getPlayerSlug(p) === normalizedSlug || p.name.toLowerCase() === lowerDecoded
    ) || null
  );
}

function resolveRoute(pathname) {
  let clean = pathname || '/';
  if (clean.length > 1 && clean.endsWith('/')) {
    clean = clean.slice(0, -1);
  }
  const lower = clean.toLowerCase();
  if (TAB_ROUTES[lower]) {
    return { view: 'tab', tab: TAB_ROUTES[lower], fallbackNotice: null };
  }
  if (/^\/[^/]+$/.test(clean)) {
    const player = findPlayerByRouteSegment(clean.slice(1));
    if (player) {
      return { view: 'profile', player, fallbackNotice: null };
    }
  }
  return {
    view: 'tab',
    tab: 'roster',
    fallbackNotice: `Route "${clean}" was not found. Showing Raid Roster Table.`,
  };
}

function applyRoute(pathname, { push = false, replace = false } = {}) {
  const resolved = resolveRoute(pathname);
  const banner = document.getElementById('routeFallbackBanner');
  if (banner) {
    if (resolved.fallbackNotice) {
      banner.innerHTML = `<span>${escapeHtml(resolved.fallbackNotice)}</span><button type="button" class="btn btn-subtle btn-sm dismiss-banner-btn">Dismiss</button>`;
      banner.hidden = false;
    } else {
      banner.hidden = true;
      banner.innerHTML = '';
    }
  }

  const raidKpiGrid = document.getElementById('raidKpiGrid');
  const profilePanel = document.getElementById('panel-profile');

  if (resolved.view === 'profile') {
    const slug = getPlayerSlug(resolved.player);
    state.activeTab = 'profile';
    state.activePlayerSlug = slug;
    if (raidKpiGrid) raidKpiGrid.hidden = true;

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.classList.remove('active');
      btn.setAttribute('aria-selected', 'false');
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      const isProfile = panel.id === 'panel-profile';
      panel.classList.toggle('active', isProfile);
      panel.hidden = !isProfile;
    });

    renderProfilePage(resolved.player);
    document.title = `${resolved.player.name} — WoW Forever Raid Enchant Audit`;

    const targetUrl = `/${slug}`;
    if (push && window.location.pathname !== targetUrl) {
      window.history.pushState({ route: targetUrl }, '', targetUrl);
    } else if (replace && window.location.pathname !== targetUrl) {
      window.history.replaceState({ route: targetUrl }, '', targetUrl);
    }
    return;
  }

  state.activePlayerSlug = null;
  if (raidKpiGrid) raidKpiGrid.hidden = false;
  if (profilePanel) profilePanel.hidden = true;
  switchTab(resolved.tab);
  document.title = TAB_TITLES[resolved.tab] || TAB_TITLES.roster;

  const targetUrl = TAB_CANONICAL_PATH[resolved.tab] || '/roster';
  if (push && window.location.pathname !== targetUrl) {
    window.history.pushState({ route: targetUrl }, '', targetUrl);
  } else if ((replace || resolved.fallbackNotice) && window.location.pathname !== targetUrl) {
    window.history.replaceState({ route: targetUrl }, '', targetUrl);
  }
}

function switchTab(tabName) {
  state.activeTab = tabName;
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    const active = panel.id === `panel-${tabName}`;
    panel.classList.toggle('active', active);
    panel.hidden = !active;
  });
}

function wireEvents() {
  document.addEventListener('click', (e) => {
    const dismissBtn = e.target.closest('.dismiss-banner-btn');
    if (dismissBtn) {
      const banner = document.getElementById('routeFallbackBanner');
      if (banner) banner.hidden = true;
      return;
    }

    const routeLink = e.target.closest('a[data-route]');
    if (
      routeLink &&
      e.button === 0 &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.shiftKey &&
      !e.altKey
    ) {
      e.preventDefault();
      e.stopPropagation();
      applyRoute(routeLink.getAttribute('data-route'), { push: true });
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  });

  window.addEventListener('popstate', () => {
    applyRoute(window.location.pathname);
  });

  const profilePanel = document.getElementById('panel-profile');
  profilePanel.addEventListener('click', (e) => {
    const copyLinkBtn = e.target.closest('.copy-profile-link-btn');
    if (copyLinkBtn) {
      const slug = copyLinkBtn.dataset.slug;
      copyText(`${window.location.origin}/${slug}`, copyLinkBtn);
      return;
    }

    const copyReminderBtn = e.target.closest('.copy-reminder-btn');
    if (copyReminderBtn) {
      const player = state.audit.players.find((p) => p.name === copyReminderBtn.dataset.player);
      if (player) copyText(buildReminderText(player), copyReminderBtn);
    }
  });

  document.querySelectorAll('#rosterTable thead .sort-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.sort;
      if (state.sortKey === key) {
        state.sortDir = state.sortDir === 'desc' ? 'asc' : 'desc';
      } else {
        state.sortKey = key;
        state.sortDir = key === 'name' || key === 'role' ? 'asc' : 'desc';
      }
      renderRosterTable();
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
    if (!row) return;
    const name = row.dataset.player;
    if (state.expandedPlayers.has(name)) state.expandedPlayers.delete(name);
    else state.expandedPlayers.add(name);
    renderRosterTable();
  });

  rosterBody.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.target.closest('a, button')) return;
    const row = e.target.closest('.player-row');
    if (!row || e.target.closest('a,button')) return;
    e.preventDefault();
    const name = row.dataset.player;
    if (state.expandedPlayers.has(name)) state.expandedPlayers.delete(name);
    else state.expandedPlayers.add(name);
    renderRosterTable();
  });

  document.getElementById('rosterSearch').addEventListener('input', (e) => {
    state.filters.search = e.target.value;
    renderRosterTable();
  });

  document.getElementById('roleFilter').addEventListener('change', (e) => {
    state.filters.role = e.target.value;
    renderRosterTable();
  });

  document.getElementById('statusFilter').addEventListener('change', (e) => {
    state.filters.status = e.target.value;
    renderRosterTable();
  });

  document.getElementById('toggleUnverified').addEventListener('change', (e) => {
    state.filters.showUnverified = e.target.checked;
    renderRosterTable();
  });

  document.getElementById('toggleSpecMismatch').addEventListener('change', (e) => {
    state.filters.showSpecMismatch = e.target.checked;
    renderRosterTable();
  });

  document.getElementById('resetFiltersBtn').addEventListener('click', () => {
    state.filters = {
      search: '',
      role: 'ALL',
      status: 'ALL',
      showUnverified: true,
      showSpecMismatch: true,
    };
    document.getElementById('rosterSearch').value = '';
    document.getElementById('roleFilter').value = 'ALL';
    document.getElementById('statusFilter').value = 'ALL';
    document.getElementById('toggleUnverified').checked = true;
    document.getElementById('toggleSpecMismatch').checked = true;
    renderRosterTable();
  });

  document.getElementById('matrixBody').addEventListener('click', (e) => {
    const btn = e.target.closest('.matrix-cell-btn');
    if (!btn) return;
    const player = state.audit.players.find((p) => p.name === btn.dataset.player);
    if (!player) return;
    const inspector = document.getElementById('matrixInspector');
    inspector.hidden = false;

    if (player.status !== 'OK') {
      inspector.innerHTML = `<strong>${escapeHtml(player.name)}</strong> (${escapeHtml(
        player.className
      )} L${player.level}): Armory returned HTTP 403. Verify enchants in-game.`;
      return;
    }

    const slot = player.slots.find((s) => s.slot === btn.dataset.slot);
    if (!slot) return;
    inspector.innerHTML = `
      <strong>${escapeHtml(player.name)}</strong> &mdash; <strong>${escapeHtml(slot.slotLabel)}</strong>
      (${escapeHtml(slot.itemName || 'Empty')}) &middot;
      Verdict: <span class="verdict-badge ${verdictClass(slot.verdict)}">${escapeHtml(slot.verdict)}</span> &middot;
      Current: <strong>${escapeHtml(slot.currentEnchant || 'None')}</strong> &middot;
      Recommended: <strong>${escapeHtml(slot.recommendedEnchant?.name || 'Covered')}</strong>
      <div class="section-sub">${escapeHtml(slot.reason)}</div>
    `;
  });

  document.getElementById('catalogSearch').addEventListener('input', (e) => {
    state.catalogFilters.search = e.target.value;
    renderCatalog();
  });
  document.getElementById('catalogSlotFilter').addEventListener('change', (e) => {
    state.catalogFilters.slot = e.target.value;
    renderCatalog();
  });
  document.getElementById('catalogTierFilter').addEventListener('change', (e) => {
    state.catalogFilters.tier = e.target.value;
    renderCatalog();
  });

  document.getElementById('copyAllSummaryBtn').addEventListener('click', (e) => {
    const top = state.audit.players
      .filter((p) => p.status === 'OK' && p.missingQty > 0)
      .slice(0, 8)
      .map((p) => `- ${p.name} (${p.roleLabel}): ${p.missingScore}/100 (${p.missingQty} missing)`)
      .join('\n');
    const summary = `WoW Forever Raid Enchant Audit (${state.audit.summary.verifiedCount}/${state.audit.summary.totalPlayers} verified, Avg Missing Score: ${state.audit.summary.avgMissingScore}):\n${top}`;
    copyText(summary, e.currentTarget);
  });

  document.querySelectorAll('#impactTable thead .sort-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.sort;
      if (state.impactSortKey === key) {
        state.impactSortDir = state.impactSortDir === 'desc' ? 'asc' : 'desc';
      } else {
        state.impactSortKey = key;
        state.impactSortDir = key === 'name' || key === 'role' ? 'asc' : 'desc';
      }
      renderImpactTable();
    });
  });

  const impactBody = document.getElementById('impactBody');
  impactBody.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return;
    const row = e.target.closest('.impact-player-row');
    if (!row) return;
    const name = row.dataset.player;
    if (state.expandedImpactPlayers.has(name)) state.expandedImpactPlayers.delete(name);
    else state.expandedImpactPlayers.add(name);
    renderImpactTable();
  });

  impactBody.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.target.closest('a, button')) return;
    const row = e.target.closest('.impact-player-row');
    if (!row || e.target.closest('a,button')) return;
    e.preventDefault();
    const name = row.dataset.player;
    if (state.expandedImpactPlayers.has(name)) state.expandedImpactPlayers.delete(name);
    else state.expandedImpactPlayers.add(name);
    renderImpactTable();
  });

  document.getElementById('impactSearch').addEventListener('input', (e) => {
    state.impactFilters.search = e.target.value;
    renderImpactTable();
  });

  document.getElementById('impactRoleFilter').addEventListener('change', (e) => {
    state.impactFilters.role = e.target.value;
    renderImpactTable();
  });
}

async function loadData() {
  const inlineEl = document.getElementById('audit-data-inline');
  if (inlineEl && inlineEl.textContent.trim()) {
    return JSON.parse(inlineEl.textContent);
  }
  const res = await fetch('/data/audit.json');
  if (!res.ok) throw new Error(`Failed to load audit.json: HTTP ${res.status}`);
  return res.json();
}

async function init() {
  state.audit = await loadData();
  renderKpis();
  renderRosterInfographics();
  renderRosterTable();
  renderImpactSummary();
  renderImpactInfographics();
  renderImpactTable();
  renderMatrix();
  renderCatalog();
  wireEvents();
  applyRoute(window.location.pathname);
}

init().catch((err) => {
  console.error(err);
  document.getElementById('snapshotMeta').textContent = `Error loading audit data: ${err.message}`;
});
