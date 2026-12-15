import { escapeHtml } from './dom-helpers.js';
import {
  buildBossDeepDiveBody,
  buildStripTileHtml,
  buildWingStatsLine,
  formatNum,
  getBossImage,
  getShortBossName,
  getTierClass,
} from './raids-stats.js';

const HYJAL_WINGS = [
  'Gatekeeper',
  'North: Undergrove',
  'East: Labyrinth',
  'South: Peaks',
  'Finale',
];

const FALLBACK_BOSSES = [
  { id: 'bandalar', order: 1, name: 'Bandalar, Summit Guardian', wing: 'Gatekeeper' },
  { id: 'old-gloomlurker', order: 2, name: 'Old Gloomlurker', wing: 'North: Undergrove' },
  { id: 'gharalis', order: 3, name: 'Gharalis the Abyssal', wing: 'North: Undergrove' },
  { id: 'kathris', order: 4, name: 'Kathris the Haunted', wing: 'North: Undergrove' },
  { id: 'ancient-of-decay', order: 5, name: 'Ancient of Decay', wing: 'East: Labyrinth' },
  { id: 'time-lost-battalion', order: 6, name: 'Time-Lost Battalion', wing: 'East: Labyrinth' },
  { id: 'sylvestris', order: 7, name: 'Sylvestris Dusksong', wing: 'East: Labyrinth' },
  { id: 'anara', order: 8, name: 'Anara Chillwind', wing: 'South: Peaks' },
  { id: 'elder-minderel', order: 9, name: 'Elder Minderel', wing: 'South: Peaks' },
  { id: 'tracker-stillwind', order: 10, name: 'Tracker Stillwind', wing: 'South: Peaks' },
  { id: 'council-of-thorns', order: 11, name: 'Council of Thorns', wing: 'Finale' },
  { id: 'nythus', order: 12, name: 'Nythus the Dreambound', wing: 'Finale' },
  { id: 'the-wild-king', order: 13, name: 'The Wild King (Valdrus Blackthorne)', wing: 'Finale' },
];

const LOGGED_KILLS = {
  bandalar: '3:56',
  'old-gloomlurker': '6:52',
};

const BOSS_STATUS_BY_ID = {
  bandalar: 'cleared',
  'old-gloomlurker': 'cleared',
  gharalis: 'next',
  kathris: 'projected',
  'ancient-of-decay': 'soon',
  'time-lost-battalion': 'soon',
  sylvestris: 'soon',
};

const WING_ROADMAP = [
  { key: 'Gatekeeper', label: 'Gatekeeper', ratio: '1/1', window: 'Cleared (Wk 1)', pillClass: 'is-cleared', projCount: 0 },
  { key: 'North: Undergrove', label: 'Undergrove', ratio: '1/3', window: 'Next Reset (Wk 1-2)', pillClass: 'is-next', projCount: 2 },
  { key: 'East: Labyrinth', label: 'Labyrinth', ratio: '0/3', window: 'Projected Wk 2-3', pillClass: 'is-soon', projCount: 0 },
  { key: 'South: Peaks', label: 'Peaks', ratio: '0/3', window: 'Projected Wk 3-4', pillClass: 'is-upcoming', projCount: 0 },
  { key: 'Finale', label: 'Finale', ratio: '0/3', window: 'Projected Wk 4-5', pillClass: 'is-upcoming', projCount: 0 },
];

const SEGMENT_LEGEND = [
  { cls: 'seg-cleared', label: 'Cleared (2)' },
  { cls: 'seg-next', label: 'Next Target (1)' },
  { cls: 'seg-projected', label: 'Next Reset Goal (1)' },
  { cls: 'seg-soon', label: 'Projected Wk 2-3 (3)' },
  { cls: 'seg-upcoming', label: 'Remaining (6)' },
];

function getBossStatus(bossId) {
  return BOSS_STATUS_BY_ID[bossId] || 'upcoming';
}

function countDropsByBoss(drops) {
  const counts = new Map();
  for (const drop of drops || []) {
    if (!drop.bossId) continue;
    counts.set(drop.bossId, (counts.get(drop.bossId) || 0) + 1);
  }
  return counts;
}

function buildProgressBarHtml(bosses, statsMap) {
  const tiles = bosses.map((boss) => {
    const status = getBossStatus(boss.id);
    return buildStripTileHtml(boss, statsMap[boss.id], status);
  }).join('');

  const legend = SEGMENT_LEGEND.map((item) => `
    <span class="raids-legend-item">
      <span class="raids-legend-swatch ${item.cls}" aria-hidden="true"></span>
      <span>${escapeHtml(item.label)}</span>
    </span>
  `).join('');

  return `
    <div class="raids-progress-wrap">
      <div class="raids-kpi-strip" aria-label="Hyjal Summit progression milestones">
        <div class="raids-kpi-step is-cleared">
          <div class="raids-kpi-label">Cleared So Far</div>
          <div class="raids-kpi-val">2 / 13 (15%)</div>
          <div class="raids-kpi-sub">Bandalar &amp; Old Gloomlurker</div>
        </div>
        <div class="raids-kpi-arrow" aria-hidden="true">&rarr;</div>
        <div class="raids-kpi-step is-next">
          <div class="raids-kpi-label">Projected Next Reset</div>
          <div class="raids-kpi-val">4 / 13 (31%)</div>
          <div class="raids-kpi-sub">Finish Undergrove (Gharalis &amp; Kathris)</div>
        </div>
        <div class="raids-kpi-arrow" aria-hidden="true">&rarr;</div>
        <div class="raids-kpi-step is-goal">
          <div class="raids-kpi-label">Full Clear Projection</div>
          <div class="raids-kpi-val">13 / 13 (100%)</div>
          <div class="raids-kpi-sub">Est. 4-5 resets at 2-3 new kills/wk</div>
        </div>
      </div>
      <div class="raids-strip-grid" role="navigation" aria-label="13-boss progression strip">${tiles}</div>
      <div class="raids-seg-legend">${legend}</div>
    </div>
  `;
}

function formatWingBossLine(boss) {
  const status = getBossStatus(boss.id);
  const killTime = LOGGED_KILLS[boss.id];
  const shortName = boss.name.split(',')[0].replace(/\s*\(.*?\)/, '');
  let marker = '&bull;';
  let rightTag = '';

  if (status === 'cleared') {
    marker = '&#10003;';
    rightTag = `<span class="raids-wing-boss-tag is-cleared">${escapeHtml(killTime || 'Cleared')}</span>`;
  } else if (status === 'next') {
    marker = '&rarr;';
    rightTag = '<span class="raids-wing-boss-tag is-next">Next</span>';
  } else if (status === 'projected') {
    marker = '&bull;';
    rightTag = '<span class="raids-wing-boss-tag is-proj">Goal</span>';
  }

  return `
    <a class="raids-wing-boss is-${status}" href="/raids/hyjal?boss=${encodeURIComponent(boss.id)}">
      <span class="raids-wing-boss-name"><span class="raids-wing-mark">${marker}</span> ${escapeHtml(shortName)}</span>
      ${rightTag}
    </a>
  `;
}

function buildWingCardHtml(wingCfg, bosses, statsMap) {
  const wingBosses = bosses.filter((b) => b.wing === wingCfg.key);
  const total = wingBosses.length || 1;
  const clearedCount = wingBosses.filter((b) => getBossStatus(b.id) === 'cleared').length;
  const clearedPct = Math.round((clearedCount / total) * 100);
  const projPct = Math.round((wingCfg.projCount / total) * 100);
  const bossListHtml = wingBosses.map(formatWingBossLine).join('');
  const telemetryHtml = buildWingStatsLine(wingBosses, statsMap);

  return `
    <div class="raids-wing-card">
      <div class="raids-wing-head">
        <span class="raids-wing-name">${escapeHtml(wingCfg.label)}</span>
        <span class="raids-wing-ratio ${wingCfg.pillClass}">${escapeHtml(wingCfg.ratio)}</span>
      </div>
      <div class="raids-wing-window">${escapeHtml(wingCfg.window)}</div>
      ${telemetryHtml}
      <div class="raids-wing-meter" aria-hidden="true">
        <div class="raids-wing-meter-ok" style="width:${clearedPct}%"></div>
        <div class="raids-wing-meter-proj" style="width:${projPct}%"></div>
      </div>
      <div class="raids-wing-bosses">${bossListHtml}</div>
    </div>
  `;
}

function buildWingSectionHtml(bosses, audit, statsMap) {
  const wingCardsHtml = WING_ROADMAP.map((cfg) => buildWingCardHtml(cfg, bosses, statsMap)).join('');
  const summary = audit?.summary || {};
  const coveragePct = Number(summary.coveragePct ?? 57.1).toFixed(1);
  const cheapDps = Number(summary.impact?.cheap?.dpsMid ?? 63.9).toFixed(1);
  const bisDps = Number(summary.impact?.bis?.dpsMid ?? 112.4).toFixed(1);

  return `
    <section class="raids-section-card" aria-label="Wing-by-Wing Progression and Projected Pace">
      <div class="section-head">
        <h2>Wing-by-Wing Progression &amp; Projected Pace</h2>
        <p class="section-sub">Current 2/13 clear baseline mapped against our 4-5 reset Hyjal Summit progression roadmap.</p>
      </div>
      <div class="raids-wing-grid">${wingCardsHtml}</div>
      <div class="raids-wing-callout">
        <div class="raids-callout-text">
          <strong>Raid Enchant Upside:</strong> ${escapeHtml(coveragePct)}% roster coverage &middot;
          <strong>+${escapeHtml(cheapDps)} DPS</strong> (Cheap) to <strong>+${escapeHtml(bisDps)} DPS</strong> (BiS) available for Undergrove &amp; Labyrinth.
        </div>
        <a href="/impact" data-route="/impact" class="btn btn-subtle btn-sm">View DPS &amp; Cost Upside</a>
      </div>
    </section>
  `;
}

function buildBossCardFoot(boss, status, dropsText) {
  const killTime = LOGGED_KILLS[boss.id];
  if (status === 'cleared') {
    return `
      <span>${escapeHtml(dropsText)}</span>
      <span class="raids-kill-pill">${escapeHtml(killTime)} Kill</span>
    `;
  }
  if (status === 'next') {
    return `
      <span>${escapeHtml(dropsText)}</span>
      <span class="raids-status-pill is-next">Next Target</span>
    `;
  }
  if (status === 'projected') {
    return `
      <span>${escapeHtml(dropsText)}</span>
      <span class="raids-status-pill is-projected">Projected Next</span>
    `;
  }
  if (status === 'soon') {
    return `
      <span>${escapeHtml(dropsText)}</span>
      <span class="raids-status-pill is-soon">Wk 2-3</span>
    `;
  }
  return `
    <span>${escapeHtml(dropsText)}</span>
    <span class="raids-boss-cta">Guide &rarr;</span>
  `;
}

function buildBossCardHtml(boss, dropCounts, stat, totalGuilds) {
  const dropCount = dropCounts.get(boss.id) || 0;
  const status = getBossStatus(boss.id);
  const dropsText = dropCount > 0 ? `${dropCount} tracked drops` : 'Boss encounter guide';
  const orderPrefix = status === 'cleared' ? '&#10003; ' : '';
  const imgUrl = getBossImage(boss);
  const shortName = getShortBossName(boss.name);
  const rankBadge = stat?.difficultyRank
    ? `<span class="raids-diff-pill ${getTierClass(stat.difficultyTier)}">#${stat.difficultyRank}/13 ${escapeHtml(stat.difficultyTier)}</span>`
    : '';
  const bodyHtml = buildBossDeepDiveBody(stat, totalGuilds);

  return `
    <a class="raids-boss-card is-${status}" href="/raids/hyjal?boss=${encodeURIComponent(boss.id)}">
      <div class="raids-boss-card-head">
        <img class="raids-boss-thumb" src="${escapeHtml(imgUrl)}" loading="lazy" alt="${escapeHtml(shortName)}" />
        <div class="raids-boss-head-meta">
          <div class="raids-boss-top">
            <span class="raids-boss-order is-${status}">${orderPrefix}Boss #${escapeHtml(boss.order)}</span>
            ${rankBadge}
          </div>
          <div class="raids-boss-name">${escapeHtml(boss.name)}</div>
          <div class="raids-boss-wing">${escapeHtml(boss.wing)}</div>
        </div>
      </div>
      ${bodyHtml}
      <div class="raids-boss-foot">${buildBossCardFoot(boss, status, dropsText)}</div>
    </a>
  `;
}

export function renderRaidsView(state) {
  const panel = document.getElementById('panel-raids');
  if (!panel) return;

  const loot = state.loot || {};
  const hyjalStats = state.hyjalStats || {};
  const statsMap = hyjalStats.bosses || {};
  const totalGuilds = hyjalStats.totalLoggingGuilds || 2789;
  const bosses = loot.bosses?.length ? loot.bosses : FALLBACK_BOSSES;
  const totalDrops = loot.drops?.length || 85;
  const dropCounts = countDropsByBoss(loot.drops);
  const progressBarHtml = buildProgressBarHtml(bosses, statsMap);
  const wingSectionHtml = buildWingSectionHtml(bosses, state.audit, statsMap);
  const bossCardsHtml = bosses.map((boss) => buildBossCardHtml(boss, dropCounts, statsMap[boss.id], totalGuilds)).join('');

  panel.innerHTML = `
    <div class="raids-stack">
      <section class="raids-hero-card" aria-label="Hyjal Summit Active Raid Tier">
        <div class="raids-hero-top">
          <div>
            <div class="raids-eyebrow">Active Raid Tier &middot; 20-Man Progression</div>
            <h2 class="raids-hero-title">Hyjal Summit (20-Man)</h2>
            <p class="raids-hero-sub">
              Full 13-boss annotated strategy hub across 5 wings (${escapeHtml(HYJAL_WINGS.join(' · '))})
              paired with Suppressed Guild's live <strong>${totalDrops}-drop</strong> Loot Council priority engine.
            </p>
          </div>
          <div class="raids-hero-actions">
            <a href="/raids/hyjal" class="btn btn-primary">Open 13-Boss Strategy Guide</a>
            <a href="/loot" data-route="/loot" class="btn btn-subtle">Open Hyjal Loot Council</a>
          </div>
        </div>

        ${progressBarHtml}

        <div class="raids-meta-grid">
          <div class="raids-meta-box">
            <div class="raids-meta-label">Encounters</div>
            <div class="raids-meta-value">${bosses.length} Bosses</div>
            <div class="raids-meta-sub">135 annotated screenshots &amp; role cards</div>
          </div>
          <div class="raids-meta-box">
            <div class="raids-meta-label">Wing Progression</div>
            <div class="raids-meta-value">${HYJAL_WINGS.length} Wings</div>
            <div class="raids-meta-sub">${escapeHtml(HYJAL_WINGS.join(', '))}</div>
          </div>
          <div class="raids-meta-box">
            <div class="raids-meta-label">Logged Guild Kills</div>
            <div class="raids-meta-value">Bandalar 3:56 &middot; Old Gloomlurker 6:52</div>
            <div class="raids-meta-sub">Baseline 648s fight duration model</div>
          </div>
          <div class="raids-meta-box">
            <div class="raids-meta-label">Loot Council Tracking</div>
            <div class="raids-meta-value">${totalDrops} Drops Tracked</div>
            <div class="raids-meta-sub">Scored against 19 live armory snapshots</div>
          </div>
        </div>
      </section>

      ${wingSectionHtml}

      <section class="raids-section-card" aria-label="Hyjal Summit Boss Quick Jump">
        <div class="section-head">
          <h2>Hyjal Summit Quick-Jump (13 Bosses)</h2>
          <p class="section-sub">Click any boss below to open its full strategy sheet, wipe-rule callouts, and role responsibilities.</p>
        </div>
        <div class="raids-boss-grid">
          ${bossCardsHtml}
        </div>
        <div class="raids-source-note">
          Post-nerf log telemetry: 11-14 Dec 2026 across ${escapeHtml(formatNum(totalGuilds))} logging guilds &middot; talentsforever.com / WoW Forever Progress
        </div>
      </section>

      <section class="raids-placeholder-card" aria-label="Upcoming WoW Forever Raid Tiers">
        <div>
          <h3 style="margin:0 0 4px;font-size:16px;color:var(--text-primary);">Next WoW Forever Raid Tiers</h3>
          <p class="section-sub" style="margin:0;">
            Upcoming WoW Forever raid wings, boss guides, and Loot Council stat weights will appear here as Suppressed Guild unlocks new tiers.
          </p>
        </div>
        <a href="/roster" data-route="/roster" class="btn btn-subtle btn-sm">Check Raid Readiness</a>
      </section>
    </div>
  `;
}
