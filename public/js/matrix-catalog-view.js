import {
  MATRIX_SLOTS,
  escapeHtml,
  renderPlayerProfileLink,
  verdictClass,
} from './dom-helpers.js';

const MATRIX_SHORT_LABELS = {
  OK: 'OK',
  UPGRADEABLE: 'UPG',
  NON_COMBAT: 'Utility',
  WRONG_ROLE: 'Role',
};

function buildMatrixCellHtml(p, ms) {
  if (p.status !== 'OK') {
    return `<td><button type="button" class="matrix-cell-btn verdict-verify" data-player="${escapeHtml(p.name)}" data-slot="${ms.key}" title="Verify in-game (Armory 403)">?</button></td>`;
  }
  const slot = p.slots.find((x) => x.slot === ms.key);
  if (!slot || !slot.applicable) {
    return '<td><span class="verdict-badge verdict-na">&mdash;</span></td>';
  }
  const shortText = MATRIX_SHORT_LABELS[slot.verdict] || 'Miss';
  const tip = `${p.name} - ${slot.slotLabel}: ${slot.currentEnchant || 'None'} -> ${slot.recommendedEnchant?.name || 'Covered'}`;
  return `<td><button type="button" class="matrix-cell-btn ${verdictClass(slot.verdict)}" data-player="${escapeHtml(p.name)}" data-slot="${ms.key}" title="${escapeHtml(tip)}">${shortText}</button></td>`;
}

function formatMatrixUpdatedAt(iso) {
  if (!iso) return '\u2014';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  });
}

export function renderMatrix(audit) {
  const updatedEl = document.getElementById('matrixLastUpdated');
  if (updatedEl) {
    const ts = audit?.fetchedAt || audit?.generatedAt || '';
    updatedEl.textContent = `Last updated: ${formatMatrixUpdatedAt(ts)}`;
    updatedEl.title = ts;
  }

  const head = document.getElementById('matrixHead');
  const body = document.getElementById('matrixBody');

  head.innerHTML = `
    <tr>
      <th>Player</th>
      ${MATRIX_SLOTS.map((s) => `<th>${escapeHtml(s.label)}</th>`).join('')}
      <th>Score</th>
    </tr>
  `;

  body.innerHTML = audit.players
    .map((p) => {
      const cells = MATRIX_SLOTS.map((ms) => buildMatrixCellHtml(p, ms)).join('');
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

function renderAffordableCatalog(affordable, f, q) {
  const rows = affordable.filter((e) => {
    if (f.slot !== 'ALL' && !e.slot.includes(f.slot)) return false;
    if (f.tier !== 'ALL' && e.tier !== f.tier) return false;
    if (!q) return true;
    return `${e.name} ${e.slot} ${e.effect} ${e.source} ${e.roles.join(' ')}`.toLowerCase().includes(q);
  });

  document.getElementById('affordableCatalogBody').innerHTML = rows
    .map(
      (e) => `
      <tr>
        <td><strong>${escapeHtml(e.slot)}</strong></td>
        <td><strong>${escapeHtml(e.name)}</strong></td>
        <td>${escapeHtml(e.effect)}</td>
        <td>${escapeHtml(e.roles.join(', '))}</td>
        <td>${escapeHtml(e.source)}</td>
        <td><span class="tier-pill ${e.tier === 'TIER_1_BUDGET' ? 'tier-1' : 'tier-2'}">${e.tier === 'TIER_1_BUDGET' ? 'Tier 1 Budget' : 'Tier 2 Mid'}</span></td>
        <td class="num-cell">${e.equippedCount}</td>
        <td class="num-cell"><strong>${e.neededCount}</strong></td>
      </tr>
    `
    )
    .join('');
}

function renderSeenCatalog(seenEnchants, f, q) {
  const rows = seenEnchants.filter((e) => {
    if (f.slot !== 'ALL' && !e.slots.includes(f.slot)) return false;
    if (!q) return true;
    return `${e.name} ${e.slots.join(' ')} ${e.players.join(' ')}`.toLowerCase().includes(q);
  });

  document.getElementById('seenCatalogBody').innerHTML = rows
    .map(
      (e) => `
      <tr>
        <td><strong>${escapeHtml(e.name)}</strong></td>
        <td class="num-cell">${e.count}</td>
        <td>${escapeHtml(e.slots.join(', '))}</td>
        <td>${e.verdicts.map((v) => `<span class="verdict-badge ${verdictClass(v)}">${escapeHtml(v)}</span>`).join(' ')}</td>
        <td>${escapeHtml(e.players.join(', '))}</td>
      </tr>
    `
    )
    .join('');
}

function renderExcludedCatalog(excluded) {
  document.getElementById('excludedCatalogBody').innerHTML = excluded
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

export function renderCatalog(state) {
  const f = state.catalogFilters;
  const q = f.search.trim().toLowerCase();
  renderAffordableCatalog(state.audit.catalog.affordable, f, q);
  renderSeenCatalog(state.audit.catalog.seenEnchants, f, q);
  renderExcludedCatalog(state.audit.catalog.excluded);
}

export function wireMatrixCatalogEvents(state) {
  document.getElementById('matrixBody').addEventListener('click', (e) => {
    const btn = e.target.closest('.matrix-cell-btn');
    if (!btn) return;
    const player = state.audit.players.find((p) => p.name === btn.dataset.player);
    if (!player) return;

    const inspector = document.getElementById('matrixInspector');
    inspector.hidden = false;
    if (player.status !== 'OK') {
      inspector.innerHTML = `<strong>${escapeHtml(player.name)}</strong> (${escapeHtml(player.className)} L${player.level}): Armory returned HTTP 403. Verify enchants in-game.`;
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

  document.getElementById('catalogSearch').addEventListener('input', (e) => { state.catalogFilters.search = e.target.value; renderCatalog(state); });
  document.getElementById('catalogSlotFilter').addEventListener('change', (e) => { state.catalogFilters.slot = e.target.value; renderCatalog(state); });
  document.getElementById('catalogTierFilter').addEventListener('change', (e) => { state.catalogFilters.tier = e.target.value; renderCatalog(state); });
}
