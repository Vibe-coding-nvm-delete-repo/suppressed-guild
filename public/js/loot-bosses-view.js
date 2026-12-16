import { escapeHtml } from './dom-helpers.js';
import { getBossMonogram, getShortBossName, isBarrowDeepsBoss } from './loot-icons.js';
import { getBossImage } from './raids-stats.js';
import { getGuildDrops, getLootRaids, raidIdOf, renderLootPlayerLink } from './loot-guild-view.js';

const STATUS_LABELS = {
  cleared: 'Cleared',
  next: 'Next',
  projected: 'Projected',
  soon: 'Soon',
  upcoming: 'Upcoming',
};

function dropsForBoss(loot, boss) {
  return (loot?.drops || []).filter((d) => d.bossId === boss.id && raidIdOf(d) === raidIdOf(boss));
}

function guildDropsForBoss(loot, boss) {
  return getGuildDrops(loot).filter((g) => g.bossId === boss.id && raidIdOf(g) === raidIdOf(boss));
}

function bossPortraitHtml(boss) {
  if (isBarrowDeepsBoss(boss)) {
    return `<span class="loot-boss-monogram" aria-hidden="true">${escapeHtml(getBossMonogram(boss))}</span>`;
  }
  const src = boss.bossImage || getBossImage({ ...boss, image: boss.image || boss.bossImage });
  return `<img class="loot-boss-thumb loot-boss-portrait" src="${escapeHtml(src || '')}" alt="" width="44" height="44" loading="lazy" decoding="async" />`;
}

function statusPillHtml(state, boss) {
  if (raidIdOf(boss) !== 'hyjal-summit') return '';
  const entry = state?.audit?.progression?.hyjal?.bosses?.[boss.id];
  if (!entry) return '';
  const status = entry.status || (entry.cleared ? 'cleared' : '');
  if (!status) return '';
  const label = STATUS_LABELS[status] || status;
  return `<span class="loot-pill loot-boss-status is-${escapeHtml(status)}">${escapeHtml(label)}</span>`;
}

function wonStripHtml(bossGuildDrops) {
  if (bossGuildDrops.length === 0) return '';
  const items = bossGuildDrops.map((g) =>
    `<li>${escapeHtml(g.dropName)} · ${renderLootPlayerLink(g.playerName, g.playerSlug, g.className)}</li>`).join('');
  return `<div class="loot-boss-won"><strong>Won by Guild (${bossGuildDrops.length})</strong><ul>${items}</ul></div>`;
}

function notLoggedNoteHtml(boss, dropCount) {
  if (dropCount > 0 || !isBarrowDeepsBoss(boss)) return '';
  return '<p class="loot-boss-not-logged">Loot table not yet logged on Wowhead Forever</p>';
}

function viewDropsButtonHtml(boss, dropCount) {
  if (dropCount === 0) return '';
  return `<button type="button" class="btn btn-subtle btn-sm loot-boss-view-btn" data-boss-jump="${escapeHtml(boss.id)}" data-raid-jump="${escapeHtml(raidIdOf(boss))}">View ${dropCount} Drops</button>`;
}

function buildBossCardHtml(state, loot, boss) {
  const raidId = raidIdOf(boss);
  const dropCount = dropsForBoss(loot, boss).length;
  const bossGuildDrops = guildDropsForBoss(loot, boss);
  return `<article class="loot-card loot-boss-card" data-boss-id="${escapeHtml(boss.id)}" data-raid-id="${escapeHtml(raidId)}">
    <div class="loot-boss-card-head">
      ${bossPortraitHtml(boss)}
      <div>
        <div>#${escapeHtml(boss.order ?? '?')} ${escapeHtml(getShortBossName(boss))}</div>
        <div class="player-sub">${escapeHtml(boss.name || '')} · ${escapeHtml(boss.wing || '')}</div>
      </div>
    </div>
    <div class="loot-meta-pills">
      ${statusPillHtml(state, boss)}
      <span class="loot-pill">${dropCount} drops</span>
    </div>
    ${wonStripHtml(bossGuildDrops)}
    ${notLoggedNoteHtml(boss, dropCount)}
    ${viewDropsButtonHtml(boss, dropCount)}
  </article>`;
}

function buildRaidSectionHtml(state, loot, raid, bosses) {
  const raidBosses = bosses.filter((b) => raidIdOf(b) === raid.id).sort((a, b) => (a.order || 0) - (b.order || 0));
  if (raidBosses.length === 0) return '';
  const cards = raidBosses.map((boss) => buildBossCardHtml(state, loot, boss)).join('');
  return `<section class="loot-bosses-raid" data-raid-id="${escapeHtml(raid.id)}">
    <h3>${escapeHtml(raid.name)} <span class="loot-pill">${escapeHtml(raid.size || '')}-Man</span>
      <span class="player-sub">${raidBosses.length} bosses</span></h3>
    <div class="loot-boss-grid">${cards}</div>
  </section>`;
}

export function renderBossesView(state) {
  const loot = state?.loot || {};
  const activeRaid = state?.lootRaid || 'all';
  const raids = getLootRaids(loot).filter((r) => activeRaid === 'all' || r.id === activeRaid);
  const sections = raids.map((raid) => buildRaidSectionHtml(state, loot, raid, loot.bosses || [])).join('');
  return `<div class="loot-bosses-view">
    <h2>By Boss</h2>
    ${sections || '<div class="loot-card"><p class="section-sub">No bosses available for this raid filter.</p></div>'}
  </div>`;
}

export function handleBossJump(state, button) {
  const bossId = button?.dataset?.bossJump;
  const raidId = button?.dataset?.raidJump;
  if (!bossId || !state) return false;
  state.lootView = 'council';
  if (raidId) state.lootRaid = raidId;
  if (!state.lootFilters) state.lootFilters = { bosses: new Set(), slots: new Set(), types: new Set() };
  state.lootFilters.bosses = new Set([bossId]);
  state.lootFilters.slots = new Set();
  state.lootFilters.types = new Set();
  return true;
}
