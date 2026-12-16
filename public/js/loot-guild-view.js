import { escapeHtml, getPlayerClassColor, getPlayerSlug } from './dom-helpers.js';
import { wowMediumIconUrl } from './loot-icons.js';

const RAID_META = {
  'hyjal-summit': { name: 'Hyjal Summit', size: 20 },
  'barrow-deeps': { name: 'Barrow Deeps', size: 10 },
};
const RAID_ORDER = ['hyjal-summit', 'barrow-deeps'];

let guildFilters = { search: '', player: 'ALL' };

export function raidIdOf(entry) {
  return entry?.raidId || 'hyjal-summit';
}

export function getLootRaids(loot) {
  if (Array.isArray(loot?.raids) && loot.raids.length > 0) return loot.raids;
  const ids = new Set();
  for (const b of loot?.bosses || []) ids.add(raidIdOf(b));
  for (const d of loot?.drops || []) ids.add(raidIdOf(d));
  const ordered = [...ids].sort((a, b) => RAID_ORDER.indexOf(a) - RAID_ORDER.indexOf(b));
  return ordered.map((id) => ({ id, name: RAID_META[id]?.name || id, size: RAID_META[id]?.size || 20 }));
}

export function raidNameFor(loot, raidId) {
  const raid = getLootRaids(loot).find((r) => r.id === raidId);
  return raid?.name || RAID_META[raidId]?.name || raidId;
}

export function raidSizeFor(loot, raidId) {
  const raid = getLootRaids(loot).find((r) => r.id === raidId);
  return raid?.size || RAID_META[raidId]?.size || 20;
}

function derivedGuildDrop(drop, owner) {
  return {
    raidId: raidIdOf(drop), raidName: raidNameFor(null, raidIdOf(drop)), bossId: drop.bossId, bossName: drop.bossName,
    bossOrder: drop.bossOrder, wing: drop.wing, dropId: drop.id, dropName: drop.name, icon: drop.icon,
    quality: drop.quality, ilvl: drop.ilvl, slot: drop.slot, itemSubclass: drop.itemSubclass,
    wowheadUrl: drop.wowheadUrl || `https://www.wowhead.com/forever/item=${drop.id}`,
    playerName: owner.name, playerSlug: owner.slug, className: owner.className,
    spec: owner.spec || owner.specLabel || '', role: owner.role || '', equippedSlot: owner.slot || drop.slot,
  };
}

export function getGuildDrops(loot) {
  if (Array.isArray(loot?.guildDrops)) return loot.guildDrops;
  const out = [];
  for (const drop of loot?.drops || []) {
    for (const owner of drop.ownedBy || []) out.push(derivedGuildDrop(drop, owner));
  }
  return out;
}

export function renderLootPlayerLink(name, slug, className) {
  const player = { name, slug, className };
  const resolvedSlug = getPlayerSlug(player);
  const href = `/player/${encodeURIComponent(resolvedSlug)}`;
  return `<a class="player-name player-profile-link" href="${escapeHtml(href)}" data-route="${escapeHtml(href)}" style="color:${escapeHtml(getPlayerClassColor(player))}">${escapeHtml(name)}</a>`;
}

export function guildIconUrl(icon) {
  if (!icon) return '';
  return String(icon).startsWith('http') ? String(icon) : wowMediumIconUrl(String(icon));
}

function getFilters(state) {
  return state?.guildDropsFilters || guildFilters;
}

function topRecipients(entries, limit = 5) {
  const counts = new Map();
  for (const e of entries) {
    const current = counts.get(e.playerName) || { name: e.playerName, slug: e.playerSlug, className: e.className, count: 0 };
    current.count += 1;
    counts.set(e.playerName, current);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, limit);
}

function buildKpiStripHtml(state, loot, allEntries, scopedEntries) {
  const perRaid = getLootRaids(loot).map((raid) => {
    const count = allEntries.filter((e) => raidIdOf(e) === raid.id).length;
    return `<span class="loot-pill">${escapeHtml(raid.name)} ${escapeHtml(raid.size || RAID_META[raid.id]?.size || '')}-Man: <strong>${count}</strong></span>`;
  }).join(' ');
  const topHtml = topRecipients(scopedEntries).map((r) =>
    `<span class="loot-pill">${renderLootPlayerLink(r.name, r.slug, r.className)} <strong>${r.count}</strong></span>`).join(' ') || '<span class="loot-pill">None yet</span>';
  const scopeNote = state?.lootRaid && state.lootRaid !== 'all' ? ` in ${raidNameFor(loot, state.lootRaid)}` : '';
  return `<section class="loot-guild-kpis" aria-label="Guild drops summary">
    <span class="loot-pill loot-pill-boss">Total Confirmed Guild Drops: <strong>${allEntries.length}</strong></span>
    ${perRaid}
    <span class="loot-guild-top">Top Recipients${escapeHtml(scopeNote)}: ${topHtml}</span>
  </section>`;
}

function buildToolbarHtml(state, entries) {
  const filters = getFilters(state);
  const names = [...new Set(entries.map((e) => e.playerName))].sort((a, b) => a.localeCompare(b));
  const options = names.map((n) => `<option value="${escapeHtml(n)}"${n === filters.player ? ' selected' : ''}>${escapeHtml(n)}</option>`).join('');
  return `<div class="controls-bar loot-toolbar-row loot-guild-toolbar">
    <div class="control-group search-group">
      <label for="guildDropsSearch" class="sr-only">Search guild drops</label>
      <input id="guildDropsSearch" type="search" value="${escapeHtml(filters.search)}" placeholder="Search item, boss, or player..." autocomplete="off" />
    </div>
    <div class="control-group">
      <label for="guildDropsPlayer" class="control-label">Player</label>
      <select id="guildDropsPlayer"><option value="ALL">All Raiders</option>${options}</select>
    </div>
    <button id="resetGuildDropsBtn" type="button" class="btn btn-subtle">Clear</button>
  </div>`;
}

function wowheadUrlFor(entry) {
  return entry.wowheadUrl || `https://www.wowhead.com/forever/item=${entry.dropId}`;
}

function buildGuildRowHtml(entry) {
  const searchText = [entry.dropName, entry.bossName, entry.playerName, entry.className, entry.spec, entry.slot, entry.itemSubclass]
    .filter(Boolean).join(' ').toLowerCase();
  const subclass = entry.itemSubclass ? ` · ${escapeHtml(entry.itemSubclass)}` : '';
  return `<tr data-guild-drop-row data-raid-id="${escapeHtml(raidIdOf(entry))}" data-player-name="${escapeHtml(entry.playerName || '')}" data-search-text="${escapeHtml(searchText)}">
    <td><img class="loot-item-icon" src="${escapeHtml(guildIconUrl(entry.icon))}" alt="" width="28" height="28" loading="lazy" decoding="async" data-loot-tip="${escapeHtml(entry.dropId)}" />
      <a class="loot-item-link" data-loot-tip="${escapeHtml(entry.dropId)}" href="${escapeHtml(wowheadUrlFor(entry))}" target="_blank" rel="noopener noreferrer">${escapeHtml(entry.dropName)}</a>
      <div class="player-sub">iLvl ${escapeHtml(entry.ilvl ?? '?')}${subclass}</div></td>
    <td>#${escapeHtml(entry.bossOrder ?? '?')} ${escapeHtml(entry.bossName || '')}<div class="player-sub">${escapeHtml(entry.wing || '')}</div></td>
    <td>${renderLootPlayerLink(entry.playerName, entry.playerSlug, entry.className)}</td>
    <td>${escapeHtml(entry.className || '')}${entry.spec ? ` · ${escapeHtml(entry.spec)}` : ''}</td>
    <td>${escapeHtml(entry.slot || entry.equippedSlot || '')}</td>
  </tr>`;
}

function buildRaidSectionHtml(state, loot, raid, entries) {
  const scoped = entries.filter((e) => raidIdOf(e) === raid.id);
  const raiderCount = new Set(scoped.map((e) => e.playerName)).size;
  const rows = scoped.map(buildGuildRowHtml).join('');
  return `<section class="loot-guild-raid" data-guild-raid-section data-raid-id="${escapeHtml(raid.id)}">
    <h3>${escapeHtml(raid.name)} <span class="loot-pill">${escapeHtml(raid.size || RAID_META[raid.id]?.size || '')}-Man</span>
      <span class="player-sub">${scoped.length} drops won by ${raiderCount} raiders</span></h3>
    <div class="table-scroll"><table class="audit-table loot-guild-table">
      <thead><tr><th scope="col">Item</th><th scope="col">Boss</th><th scope="col">Who Got It</th><th scope="col">Class &amp; Spec</th><th scope="col">Slot</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
  </section>`;
}

export function renderGuildDropsView(state) {
  const loot = state?.loot || {};
  const entries = getGuildDrops(loot);
  const raids = getLootRaids(loot);
  const activeRaid = state?.lootRaid || 'all';
  const scoped = activeRaid === 'all' ? entries : entries.filter((e) => raidIdOf(e) === activeRaid);
  const raiderTotal = state?.audit?.players?.length ?? entries.length;
  const sections = raids.map((raid) => buildRaidSectionHtml(state, loot, raid, scoped)).join('');
  const emptyHidden = scoped.length > 0 ? ' hidden' : '';
  return `<div class="loot-guild-view">
    <h2>Guild Drops: Who Got What</h2>
    <p class="loot-guild-scope">Confirmed from live armory snapshots of ${raiderTotal} guild raiders (currently equipped raid drops).</p>
    ${buildKpiStripHtml(state, loot, entries, scoped)}
    ${buildToolbarHtml(state, entries)}
    <p class="table-meta-bar"><span id="guildDropsVisibleCount">Showing ${scoped.length} of ${scoped.length} guild drops</span></p>
    ${sections}
    <div id="guildDropsEmptyState" class="loot-card"${emptyHidden}><p class="section-sub">No guild drops match your filters.</p></div>
  </div>`;
}

function guildRowMatches(row, filters) {
  if (filters.player !== 'ALL' && row.dataset.playerName !== filters.player) return false;
  const q = String(filters.search || '').trim().toLowerCase();
  return !q || String(row.dataset.searchText || '').includes(q);
}

export function applyGuildDropsFilters(state) {
  const filters = getFilters(state);
  const rows = [...document.querySelectorAll('[data-guild-drop-row]')];
  let visible = 0;
  for (const row of rows) {
    const hide = !guildRowMatches(row, filters);
    row.hidden = hide;
    if (!hide) visible += 1;
  }
  for (const section of document.querySelectorAll('[data-guild-raid-section]')) {
    const sectionVisible = [...section.querySelectorAll('[data-guild-drop-row]')].some((r) => !r.hidden);
    section.hidden = !sectionVisible;
  }
  const countEl = document.getElementById('guildDropsVisibleCount');
  if (countEl) countEl.textContent = `Showing ${visible} of ${rows.length} guild drops`;
  const emptyEl = document.getElementById('guildDropsEmptyState');
  if (emptyEl) emptyEl.hidden = visible > 0;
  return visible;
}

export function resetGuildDropsFilters(state) {
  const filters = getFilters(state);
  filters.search = '';
  filters.player = 'ALL';
  const searchEl = document.getElementById('guildDropsSearch');
  const playerEl = document.getElementById('guildDropsPlayer');
  if (searchEl) searchEl.value = '';
  if (playerEl) playerEl.value = 'ALL';
  return applyGuildDropsFilters(state);
}

export function wireGuildDropsEvents(state) {
  const panel = document.getElementById('panel-loot');
  if (!panel) return;
  panel.addEventListener('input', (e) => {
    if (e.target.id !== 'guildDropsSearch') return;
    getFilters(state).search = e.target.value;
    applyGuildDropsFilters(state);
  });
  panel.addEventListener('change', (e) => {
    if (e.target.id !== 'guildDropsPlayer') return;
    getFilters(state).player = e.target.value;
    applyGuildDropsFilters(state);
  });
  panel.addEventListener('click', (e) => {
    if (e.target.id !== 'resetGuildDropsBtn') return;
    resetGuildDropsFilters(state);
  });
}
