import { compareAuditedPlayers } from '/src/scoring.mjs';
import { compareImpactPlayers } from '/src/impact.mjs';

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
            <span class="player-name" style="color:${escapeHtml(getPlayerClassColor(p))}">${escapeHtml(p.name)}</span>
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
            <strong style="color:${escapeHtml(getPlayerClassColor(p))}">${escapeHtml(p.name)}</strong>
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
            <span class="player-name" style="color:${escapeHtml(getPlayerClassColor(p))}">${escapeHtml(p.name)}</span>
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
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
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

    const row = e.target.closest('.player-row');
    if (!row) return;
    const name = row.dataset.player;
    if (state.expandedPlayers.has(name)) state.expandedPlayers.delete(name);
    else state.expandedPlayers.add(name);
    renderRosterTable();
  });

  rosterBody.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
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
    const row = e.target.closest('.impact-player-row');
    if (!row) return;
    const name = row.dataset.player;
    if (state.expandedImpactPlayers.has(name)) state.expandedImpactPlayers.delete(name);
    else state.expandedImpactPlayers.add(name);
    renderImpactTable();
  });

  impactBody.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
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
  renderRosterTable();
  renderImpactSummary();
  renderImpactTable();
  renderMatrix();
  renderCatalog();
  wireEvents();
}

init().catch((err) => {
  console.error(err);
  document.getElementById('snapshotMeta').textContent = `Error loading audit data: ${err.message}`;
});
