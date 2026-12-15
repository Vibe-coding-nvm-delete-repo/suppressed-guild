import { escapeHtml } from './dom-helpers.js';

export const BOSS_IMAGE_BY_ID = {
  bandalar: '/hyjal/assets/fight/00-bandalar-hero.jpg',
  'old-gloomlurker': '/hyjal/assets/fight/old-gloomlurker/00-hero.jpg',
  gharalis: '/hyjal/assets/fight/gharalis/00-hero.jpg',
  kathris: '/hyjal/assets/fight/kathris/00-hero.jpg',
  'ancient-of-decay': '/hyjal/assets/fight/ancient-of-decay/00-hero.jpg',
  'time-lost-battalion': '/hyjal/assets/fight/time-lost-battalion/00-hero.jpg',
  sylvestris: '/hyjal/assets/fight/sylvestris/00-hero.jpg',
  anara: '/hyjal/assets/fight/anara/00-hero.jpg',
  'elder-minderel': '/hyjal/assets/fight/elder-minderel/00-hero.jpg',
  'tracker-stillwind': '/hyjal/assets/fight/tracker-stillwind/00-hero.jpg',
  'council-of-thorns': '/hyjal/assets/fight/council-of-thorns/00-hero.jpg',
  nythus: '/hyjal/assets/fight/nythus/00-hero.jpg',
  'the-wild-king': '/hyjal/assets/fight/the-wild-king/00-hero.jpg',
};

export function getBossImage(boss) {
  return boss?.image || BOSS_IMAGE_BY_ID[boss?.id] || '/hyjal/assets/fight/00-bandalar-hero.jpg';
}

export function getShortBossName(name) {
  return String(name || '').split(',')[0].replace(/\s*\(.*?\)/, '').trim();
}

export function getTierClass(tier) {
  if (tier === 'Easy') return 'tier-easy';
  if (tier === 'Moderate') return 'tier-moderate';
  if (tier === 'Hard') return 'tier-hard';
  if (tier === 'Very Hard') return 'tier-very-hard';
  if (tier === 'Wall') return 'tier-wall';
  return 'tier-unknown';
}

export function formatWipeDelta(stat) {
  if (!stat || stat.wipeDelta == null) return '—';
  if (stat.wipeDelta < 0) return `↓${Math.abs(stat.wipeDelta)}%`;
  if (stat.wipeDelta > 0) return `↑${stat.wipeDelta}%`;
  return '0%';
}

export function formatNum(val) {
  return val != null ? Number(val).toLocaleString('en-US') : '—';
}

export function buildStripTileHtml(boss, stat, status) {
  const shortName = getShortBossName(boss.name);
  const imgUrl = getBossImage(boss);
  const href = `/raids/hyjal?boss=${encodeURIComponent(boss.id)}`;
  const prefix = status === 'cleared' ? '&#10003; ' : '';
  const tier = stat?.difficultyTier || '—';
  const tierCls = getTierClass(tier);
  const wipeStr = stat?.wipePctPostNerf != null ? `${stat.wipePctPostNerf}% wipe` : '—';
  const deltaStr = formatWipeDelta(stat);
  const clearedStr = stat?.guildsCleared != null ? `${formatNum(stat.guildsCleared)} · ${Math.round(stat.guildClearPct)}%` : '—';
  const killStr = stat?.typicalKillTime ? `Avg ${stat.typicalKillTime}` : '—';
  const topDeath = stat?.topDeaths?.[0]?.name || '—';

  return `
    <div class="raids-strip-tile is-${status}">
      <div class="raids-strip-head">
        <span class="raids-strip-num is-${status}">${prefix}#${escapeHtml(boss.order)}</span>
        <span class="raids-diff-pill ${tierCls}">${escapeHtml(tier)}</span>
      </div>
      <a class="raids-strip-photo-link" href="${href}" tabindex="-1" aria-hidden="true">
        <img class="raids-strip-photo" src="${escapeHtml(imgUrl)}" loading="lazy" alt="" />
      </a>
      <a class="raids-strip-name" href="${href}">${escapeHtml(shortName)}</a>
      <div class="raids-strip-stats">
        <div class="raids-strip-stat"><strong>${escapeHtml(wipeStr)}</strong> <span>(${escapeHtml(deltaStr)})</span></div>
        <div class="raids-strip-stat">${escapeHtml(clearedStr)}</div>
        <div class="raids-strip-stat">${escapeHtml(killStr)}</div>
        <div class="raids-strip-killer" title="Top killer: ${escapeHtml(topDeath)}">&#9760; ${escapeHtml(topDeath)}</div>
      </div>
    </div>
  `;
}

export function buildWingStatsLine(wingBosses, statsMap) {
  const stats = wingBosses.map((b) => statsMap?.[b.id]).filter(Boolean);
  if (!stats.length) return '';
  const wipes = stats.map((s) => s.wipePctPostNerf).filter((v) => v != null);
  const clears = stats.map((s) => s.guildsCleared).filter((v) => v != null);
  const avgWipe = wipes.length ? Math.round(wipes.reduce((a, b) => a + b, 0) / wipes.length) : null;
  const minClear = clears.length ? Math.min(...clears) : null;
  const maxClear = clears.length ? Math.max(...clears) : null;
  const wipeText = avgWipe != null ? `Avg ${avgWipe}% wipe` : '';
  const clearText = minClear != null
    ? (minClear === maxClear ? `${formatNum(minClear)} cleared` : `${formatNum(minClear)}–${formatNum(maxClear)} cleared`)
    : '';
  const joined = [wipeText, clearText].filter(Boolean).join(' · ');
  return joined ? `<div class="raids-wing-telemetry">${escapeHtml(joined)}</div>` : '';
}

function buildDeathRowHtml(d) {
  const parts = [`${formatNum(d.deaths)} deaths`];
  if (d.firstDeaths != null) parts.push(`${d.firstDeaths} 1st`);
  if (d.dmgSharePct != null) parts.push(`${d.dmgSharePct}% dmg`);
  return `
    <div class="raids-death-row">
      <span class="raids-death-name">${escapeHtml(d.name)}</span>
      <span class="raids-death-meta">${escapeHtml(parts.join(' · '))}</span>
    </div>
  `;
}

function buildLogCell(label, val, sub) {
  return `
    <div class="raids-log-cell">
      <div class="raids-log-lbl">${escapeHtml(label)}</div>
      <div class="raids-log-val">${escapeHtml(val)}</div>
      <div class="raids-log-sub">${escapeHtml(sub || '—')}</div>
    </div>
  `;
}

function buildLogGridHtml(stat, totalGuilds) {
  const wipeMain = stat.wipePctPostNerf != null ? `${stat.wipePctPostNerf}%` : '—';
  const wipeSub = [
    stat.wipePctPreNerf != null ? `was ${stat.wipePctPreNerf}%` : null,
    stat.postNerfWipes != null ? `${stat.postNerfWipes}W / ${stat.postNerfKills}K` : null,
  ].filter(Boolean).join(' · ');

  const clearMain = formatNum(stat.guildsCleared);
  const clearSub = stat.guildClearPct != null ? `${stat.guildClearPct}% of ${formatNum(totalGuilds)}` : '';
  const killMain = stat.typicalKillTime ? `${stat.typicalKillTime} avg` : '—';
  const killSub = stat.fastestKillTime ? `${stat.fastestKillTime} fast` : '';

  return `
    <div class="raids-log-grid" aria-label="Post-nerf log metrics (11-14 Dec)">
      ${buildLogCell('Wipe Rate', wipeMain, wipeSub)}
      ${buildLogCell('Guilds Cleared', clearMain, clearSub)}
      ${buildLogCell('Kill Time', killMain, killSub)}
    </div>
  `;
}

export function buildBossDeepDiveBody(stat, totalGuilds) {
  if (!stat) return '';
  const deathsHtml = (stat.topDeaths || []).slice(0, 3).map(buildDeathRowHtml).join('');
  const nerfHtml = stat.nerfSummary
    ? `<div class="raids-nerf-note"><strong>10–11 Dec Nerf:</strong> ${escapeHtml(stat.nerfSummary)}</div>`
    : '';

  return `
    ${buildLogGridHtml(stat, totalGuilds)}
    ${deathsHtml ? `<div class="raids-deaths-box"><div class="raids-deaths-title">People Die Most On</div>${deathsHtml}</div>` : ''}
    ${nerfHtml}
  `;
}
