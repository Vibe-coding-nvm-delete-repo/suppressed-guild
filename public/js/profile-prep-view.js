import { escapeHtml } from './dom-helpers.js';

function loadChecklistState(slug) {
  try {
    const raw = window.localStorage.getItem(`sg_prep_${slug}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveChecklistState(slug, map) {
  try {
    window.localStorage.setItem(`sg_prep_${slug}`, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function buildEasyUpgradesHtml(player) {
  const upgrades = player.easyUpgrades || [];
  const rows = upgrades.length > 0
    ? upgrades.map((u) => {
        const tierCls = u.tier === 'TIER_A' ? 'tier-badge-a' : 'tier-badge-b';
        const tierLabel = u.tier === 'TIER_A' ? 'Tier A Priority' : 'Tier B';
        return `
          <tr>
            <td><strong>${escapeHtml(u.slotLabel)}</strong></td>
            <td><strong>${escapeHtml(u.itemName)}</strong> <span class="loot-pill">${escapeHtml(u.quality)} &middot; iLvl ${escapeHtml(u.ilvl ?? '?')}</span></td>
            <td><strong>${u.slotPts.toFixed(1)}</strong> <span style="color:var(--text-muted)">(-${u.gapPts.toFixed(1)} vs median)</span></td>
            <td><span class="verdict-badge ${tierCls}">${tierLabel}</span></td>
            <td>${escapeHtml(u.reason)}</td>
          </tr>
        `;
      }).join('')
    : '<tr><td colspan="5" style="text-align:center;color:var(--ok-text);font-weight:600;padding:14px;">All non-cosmetic gear slots meet raid-ready pre-BiS thresholds!</td></tr>';

  return `
    <section class="detail-panel" aria-label="Easy Pre-Raid Gear Upgrades">
      <div class="prep-summary-row">
        <div>
          <h3 style="margin:0;">Easy Pre-Raid Gear Upgrades</h3>
          <p class="section-sub" style="margin:2px 0 0;">Weakest non-cosmetic slots to replace before Hyjal Summit (Cosmetic Shirt/Tabard/Ammo excluded)</p>
        </div>
        <div class="prep-score-badges">
          <span class="loot-pill loot-pill-stat">Gear Score: ${escapeHtml((player.gearPointsTotal ?? 0).toFixed(1))} pts</span>
          <span class="loot-pill">Median Slot: ${escapeHtml((player.medianSlotPts ?? 0).toFixed(1))} pts</span>
          <span class="loot-pill">${upgrades.length} Flagged Slots</span>
        </div>
      </div>
      <div class="table-scroll">
        <table class="audit-table">
          <thead>
            <tr>
              <th scope="col">Slot</th>
              <th scope="col">Current Item</th>
              <th scope="col">Slot Score</th>
              <th scope="col">Priority</th>
              <th scope="col">Why Upgrade Before Raid</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>
  `;
}

function buildConsumableCheckbox(item, checkedMap, slug) {
  const key = `cons_${item.id}`;
  const checked = Boolean(checkedMap[key]);
  return `
    <label class="prep-check-item ${checked ? 'checked' : ''}">
      <input type="checkbox" class="prep-checkbox" data-slug="${escapeHtml(slug)}" data-key="${escapeHtml(key)}" ${checked ? 'checked' : ''} />
      <div>
        <div class="prep-check-title">[${escapeHtml(item.category)}] ${escapeHtml(item.name)} &times; ${escapeHtml(item.qty)}</div>
        <div class="prep-check-sub">${escapeHtml(item.detail)}</div>
      </div>
    </label>
  `;
}

function buildBossCheckbox(boss, checkedMap, slug) {
  const key = `boss_${boss.bossId}`;
  const checked = Boolean(checkedMap[key]);
  const tags = [
    ...(boss.resists || []).map((r) => `<span class="loot-pill loot-pill-boss">${escapeHtml(r)}</span>`),
    ...(boss.consumables || []).map((c) => `<span class="loot-pill loot-pill-rare">${escapeHtml(c)}</span>`),
    ...(boss.classDuties || []).map((d) => `<span class="loot-pill loot-pill-stat">${escapeHtml(d)}</span>`),
  ].join('');
  return `
    <label class="prep-check-item ${checked ? 'checked' : ''}">
      <input type="checkbox" class="prep-checkbox" data-slug="${escapeHtml(slug)}" data-key="${escapeHtml(key)}" ${checked ? 'checked' : ''} />
      <div>
        <div class="prep-check-title">#${boss.order} ${escapeHtml(boss.bossName)} <span style="font-weight:500;color:var(--text-muted)">(${escapeHtml(boss.wing)})</span></div>
        <div class="prep-check-sub">${escapeHtml(boss.wipeRuleTitle)}</div>
        ${tags ? `<div class="prep-boss-tags">${tags}</div>` : ''}
      </div>
    </label>
  `;
}

function buildRaidPrepChecklistHtml(player, slug) {
  const prep = player.raidPrepChecklist;
  if (!prep) return '';
  const checkedMap = loadChecklistState(slug);
  const consumables = prep.roleConsumables || [];
  const bosses = prep.bossChecklists || [];
  const totalCount = consumables.length + bosses.length;
  const doneCount = [
    ...consumables.map((c) => `cons_${c.id}`),
    ...bosses.map((b) => `boss_${b.bossId}`),
  ].filter((k) => checkedMap[k]).length;

  return `
    <section class="detail-panel" aria-label="Hyjal Summit Pre-Raid Consumable and Resist Checklist">
      <div class="prep-summary-row">
        <div>
          <h3 style="margin:0;">Hyjal Summit Pre-Raid Consumable &amp; Resist Checklist</h3>
          <p class="section-sub" style="margin:2px 0 0;">Role-tailored for <strong>${escapeHtml(prep.roleLabel)}</strong> (${escapeHtml(player.className)}) &middot; Saved automatically in browser</p>
        </div>
        <div class="prep-score-badges">
          <span id="prepProgressBadge" class="loot-pill loot-pill-stat">${doneCount} / ${totalCount} Ready</span>
          <button type="button" class="btn btn-subtle btn-sm reset-prep-checklist-btn" data-slug="${escapeHtml(slug)}">Reset Checklist</button>
        </div>
      </div>
      <div class="prep-checklist-grid">
        <div>
          <h4 style="margin:0 0 8px;font-size:13.5px;">Role Core Consumables (${consumables.length})</h4>
          <div class="prep-check-list">
            ${consumables.map((c) => buildConsumableCheckbox(c, checkedMap, slug)).join('')}
          </div>
        </div>
        <div>
          <h4 style="margin:0 0 8px;font-size:13.5px;">Boss-by-Boss Hyjal Resist &amp; Utility Prep (${bosses.length} Bosses)</h4>
          <div class="prep-check-list">
            ${bosses.map((b) => buildBossCheckbox(b, checkedMap, slug)).join('')}
          </div>
        </div>
      </div>
    </section>
  `;
}

export function renderProfilePrepSections(player, slug) {
  return `
    <div class="profile-prep-stack">
      ${buildEasyUpgradesHtml(player)}
      ${buildRaidPrepChecklistHtml(player, slug)}
    </div>
  `;
}

export function wireProfilePrepEvents() {
  const panel = document.getElementById('panel-profile');
  if (!panel) return;

  panel.addEventListener('change', (e) => {
    if (!e.target.classList.contains('prep-checkbox')) return;
    const { slug, key } = e.target.dataset;
    const map = loadChecklistState(slug);
    map[key] = e.target.checked;
    saveChecklistState(slug, map);
    e.target.closest('.prep-check-item')?.classList.toggle('checked', e.target.checked);
    const total = panel.querySelectorAll('.prep-checkbox').length;
    const done = panel.querySelectorAll('.prep-checkbox:checked').length;
    const badge = document.getElementById('prepProgressBadge');
    if (badge) badge.textContent = `${done} / ${total} Ready`;
  });

  panel.addEventListener('click', (e) => {
    const resetBtn = e.target.closest('.reset-prep-checklist-btn');
    if (!resetBtn) return;
    const { slug } = resetBtn.dataset;
    saveChecklistState(slug, {});
    panel.querySelectorAll('.prep-checkbox').forEach((cb) => {
      cb.checked = false;
      cb.closest('.prep-check-item')?.classList.remove('checked');
    });
    const total = panel.querySelectorAll('.prep-checkbox').length;
    const badge = document.getElementById('prepProgressBadge');
    if (badge) badge.textContent = `0 / ${total} Ready`;
  });
}
