import { escapeHtml } from './dom-helpers.js';
import { renderRaidAnalysisSection, renderRaidsSubTab, wireRaidAnalysisEvents } from './raid-analysis-view.js';
import {
  buildBossDeepDiveBody,
  buildStripTileHtml,
  buildWingStatsLine,
  formatNum,
  getBossImage,
  getShortBossName,
  getTierClass,
} from './raids-stats.js';

const HYJAL_WINGS = ['Gatekeeper', 'North: Undergrove', 'East: Labyrinth', 'South: Peaks', 'Finale'];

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

const FALLBACK_CLEARED_IDS = ['bandalar', 'ancient-of-decay', 'time-lost-battalion', 'sylvestris', 'old-gloomlurker', 'gharalis'];
const FALLBACK_KILL_TIMES = { bandalar: '3:05', 'old-gloomlurker': '3:27' };
const FALLBACK_BARROW_CLEARED = 5;
const WING_LABELS = { Gatekeeper: 'Gatekeeper', 'North: Undergrove': 'Undergrove', 'East: Labyrinth': 'Labyrinth', 'South: Peaks': 'Peaks', Finale: 'Finale' };
const WING_WINDOWS = { Gatekeeper: 'Cleared', 'North: Undergrove': 'Next Target', 'East: Labyrinth': 'Next Reset Goal', 'South: Peaks': 'Upcoming', Finale: 'Finale' };

function shortBossName(name) {
  return String(name || '').split(',')[0].replace(/\s*\(.*?\)/, '').trim();
}

function bossEntry(prog, bossId) {
  return prog?.hyjal?.bosses?.[bossId] || {};
}

function getBossStatus(prog, bossId) {
  const entry = bossEntry(prog, bossId);
  if (entry.status) return entry.status;
  return entry.cleared ? 'cleared' : 'upcoming';
}

function getBossKillTime(prog, bossId) {
  return bossEntry(prog, bossId).killTime || null;
}

function countDropsByBoss(drops) {
  const counts = new Map();
  for (const drop of drops || []) {
    if (!drop.bossId) continue;
    counts.set(drop.bossId, (counts.get(drop.bossId) || 0) + 1);
  }
  return counts;
}

function orderedEntries(bossList, bossesMap) {
  return bossList
    .map((boss) => bossesMap[boss.id])
    .filter(Boolean)
    .sort((a, b) => (a.order || 0) - (b.order || 0));
}

function pillForWing(wingEntries, cleared) {
  if (wingEntries.length > 0 && cleared === wingEntries.length) return 'is-cleared';
  if (wingEntries.some((b) => b.status === 'next')) return 'is-next';
  if (wingEntries.some((b) => b.status === 'projected')) return 'is-projected';
  if (wingEntries.some((b) => b.status === 'soon')) return 'is-soon';
  return 'is-upcoming';
}

function windowForWing(wing, wingEntries, cleared) {
  if (wingEntries.length > 0 && cleared === wingEntries.length) return 'Cleared';
  if (wingEntries.some((b) => b.status === 'next')) return 'Next Target';
  return WING_WINDOWS[wing] || 'Upcoming';
}

function buildWings(bossList, bossesMap) {
  const entries = orderedEntries(bossList, bossesMap);
  return HYJAL_WINGS.map((wing) => {
    const wingEntries = entries.filter((b) => b.wing === wing);
    const cleared = wingEntries.filter((b) => b.cleared).length;
    const projCount = wingEntries.filter((b) => b.status === 'next' || b.status === 'projected').length;
    return {
      key: wing, label: WING_LABELS[wing] || wing, cleared, total: wingEntries.length,
      ratio: `${cleared}/${wingEntries.length}`,
      clearedPct: wingEntries.length ? Math.round((cleared / wingEntries.length) * 100) : 0,
      projCount, pillClass: pillForWing(wingEntries, cleared), window: windowForWing(wing, wingEntries, cleared),
    };
  });
}

function buildLegend(bossesMap) {
  const defs = [['cleared', 'Cleared'], ['next', 'Next Target'], ['projected', 'Next Reset Goal'], ['soon', 'Upcoming'], ['upcoming', 'Remaining']];
  return defs.map(([status, label]) => {
    const count = Object.values(bossesMap).filter((b) => b.status === status).length;
    return { cls: `seg-${status}`, label: `${label} (${count})` };
  });
}

function fallbackStatuses() {
  const entries = {};
  let uncleared = 0;
  for (const boss of FALLBACK_BOSSES) {
    const cleared = FALLBACK_CLEARED_IDS.includes(boss.id);
    let status = 'cleared';
    if (!cleared) {
      status = uncleared === 0 ? 'next' : uncleared <= 2 ? 'projected' : uncleared <= 5 ? 'soon' : 'upcoming';
      uncleared += 1;
    }
    entries[boss.id] = {
      id: boss.id, name: boss.name, shortName: shortBossName(boss.name), wing: boss.wing, order: boss.order,
      cleared, status, killTime: FALLBACK_KILL_TIMES[boss.id] || null,
    };
  }
  return entries;
}

function fallbackProgression(bossList) {
  const bossesMap = fallbackStatuses();
  const clearedEntries = Object.values(bossesMap).filter((b) => b.cleared);
  const next = Object.values(bossesMap).find((b) => b.status === 'next') || null;
  return {
    hyjal: {
      clearedCount: clearedEntries.length, total: 13,
      clearedPct: Math.round((clearedEntries.length / 13) * 100),
      clearedBossIds: clearedEntries.map((b) => b.id),
      nextBossId: next ? next.id : null, nextBossName: next ? next.name : null,
      bosses: bossesMap, wings: buildWings(bossList, bossesMap), legend: buildLegend(bossesMap),
    },
    barrowDeeps: { clearedCount: FALLBACK_BARROW_CLEARED, total: 8 },
  };
}

function normalizeLiveBosses(rawBosses, bossList) {
  const map = {};
  for (const boss of bossList) {
    const raw = rawBosses[boss.id] || {};
    map[boss.id] = {
      id: boss.id, name: raw.name || boss.name, shortName: raw.shortName || shortBossName(boss.name),
      wing: raw.wing || boss.wing, order: raw.order || boss.order, cleared: Boolean(raw.cleared),
      status: raw.status || (raw.cleared ? 'cleared' : 'upcoming'), killTime: raw.killTime || null,
    };
  }
  return map;
}

function liveProgression(raw, hyjal, bossList) {
  const bossesMap = normalizeLiveBosses(hyjal.bosses, bossList);
  const clearedEntries = Object.values(bossesMap).filter((b) => b.cleared);
  const next = orderedEntries(bossList, bossesMap).find((b) => b.status === 'next') || null;
  const wings = Array.isArray(hyjal.wings) && hyjal.wings.length > 0 ? hyjal.wings : buildWings(bossList, bossesMap);
  const legend = Array.isArray(hyjal.legend) && hyjal.legend.length > 0 ? hyjal.legend : buildLegend(bossesMap);
  const barrowCount = Number(raw?.barrowDeeps?.clearedCount);
  const barrowCleared = Number.isFinite(barrowCount) ? Math.min(8, Math.max(0, barrowCount)) : FALLBACK_BARROW_CLEARED;
  return {
    hyjal: {
      clearedCount: clearedEntries.length, total: 13,
      clearedPct: Math.round((clearedEntries.length / 13) * 100),
      clearedBossIds: clearedEntries.map((b) => b.id),
      nextBossId: next ? next.id : null, nextBossName: next ? next.name : null,
      bosses: bossesMap, wings, legend,
    },
    barrowDeeps: { clearedCount: barrowCleared, total: 8 },
  };
}

function resolveProgression(state, bossList) {
  const raw = state?.audit?.progression;
  const hyjal = raw?.hyjal;
  if (hyjal?.bosses) {
    const live = liveProgression(raw, hyjal, bossList);
    if (live.hyjal.clearedCount > 0) return live;
  }
  return fallbackProgression(bossList);
}

function nextBossEntry(prog) {
  const hyjal = prog.hyjal;
  if (hyjal.nextBossId && hyjal.bosses[hyjal.nextBossId]) return hyjal.bosses[hyjal.nextBossId];
  return Object.values(hyjal.bosses).find((b) => b.status === 'next') || null;
}

function clearedShortNames(prog) {
  const names = orderedEntries(Object.values(prog.hyjal.bosses), prog.hyjal.bosses)
    .filter((b) => b.cleared)
    .map((b) => b.shortName || shortBossName(b.name));
  return names.length > 0 ? names.join(', ') : 'None yet';
}

function loggedKillsText(prog) {
  const parts = orderedEntries(Object.values(prog.hyjal.bosses), prog.hyjal.bosses)
    .filter((b) => b.killTime)
    .map((b) => `${b.shortName || shortBossName(b.name)} ${b.killTime}`);
  return parts.length > 0 ? parts.join(' · ') : 'No logged kill times';
}

function buildProgressBarHtml(bosses, statsMap, prog) {
  const tiles = bosses.map((boss) => {
    const status = getBossStatus(prog, boss.id);
    return buildStripTileHtml(boss, statsMap[boss.id], status);
  }).join('');

  const legend = prog.hyjal.legend.map((item) => `
    <span class="raids-legend-item">
      <span class="raids-legend-swatch ${item.cls}" aria-hidden="true"></span>
      <span>${escapeHtml(item.label)}</span>
    </span>
  `).join('');

  const next = nextBossEntry(prog);
  const nextVal = next ? (next.shortName || shortBossName(next.name)) : 'Full Clear';
  const nextSub = next ? `Finish ${WING_LABELS[next.wing] || next.wing}` : 'All 13 bosses cleared';
  const barrow = prog.barrowDeeps;
  const barrowPct = barrow.total > 0 ? Math.round((barrow.clearedCount / barrow.total) * 100) : 0;

  return `
    <div class="raids-progress-wrap">
      <div class="raids-kpi-strip" aria-label="Hyjal Summit progression milestones">
        <div class="raids-kpi-step is-cleared">
          <div class="raids-kpi-label">Cleared So Far</div>
          <div class="raids-kpi-val">${escapeHtml(prog.hyjal.clearedCount)} / ${escapeHtml(prog.hyjal.total)} (${escapeHtml(prog.hyjal.clearedPct)}%)</div>
          <div class="raids-kpi-sub">${escapeHtml(clearedShortNames(prog))}</div>
        </div>
        <div class="raids-kpi-arrow" aria-hidden="true">&rarr;</div>
        <div class="raids-kpi-step is-next">
          <div class="raids-kpi-label">Next Target</div>
          <div class="raids-kpi-val">${escapeHtml(nextVal)}</div>
          <div class="raids-kpi-sub">${escapeHtml(nextSub)}</div>
        </div>
        <div class="raids-kpi-arrow" aria-hidden="true">&rarr;</div>
        <div class="raids-kpi-step is-goal">
          <div class="raids-kpi-label">Barrow Deeps 10-Man</div>
          <div class="raids-kpi-val">${escapeHtml(barrow.clearedCount)} / ${escapeHtml(barrow.total)}</div>
          <div class="raids-kpi-sub">${escapeHtml(barrowPct)}% through Barrow Deeps</div>
        </div>
      </div>
      <div class="raids-strip-grid" role="navigation" aria-label="13-boss progression strip">${tiles}</div>
      <div class="raids-seg-legend">${legend}</div>
    </div>
  `;
}

function formatWingBossLine(boss, prog) {
  const status = getBossStatus(prog, boss.id);
  const killTime = getBossKillTime(prog, boss.id);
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

function buildWingCardHtml(wingCfg, bosses, statsMap, prog) {
  const wingBosses = bosses.filter((b) => b.wing === wingCfg.key);
  const total = wingBosses.length || 1;
  const clearedCount = Number(wingCfg.cleared) || 0;
  const clearedPct = Math.round((clearedCount / total) * 100);
  const projPct = Math.round(((Number(wingCfg.projCount) || 0) / total) * 100);
  const bossListHtml = wingBosses.map((b) => formatWingBossLine(b, prog)).join('');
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

function buildWingSectionHtml(bosses, audit, statsMap, prog) {
  const wingCardsHtml = prog.hyjal.wings.map((cfg) => buildWingCardHtml(cfg, bosses, statsMap, prog)).join('');
  const summary = audit?.summary || {};
  const coveragePct = Number(summary.coveragePct ?? 70.6).toFixed(1);
  const cheapDps = Number(summary.impact?.cheap?.dpsMid ?? 30.7).toFixed(1);
  const bisDps = Number(summary.impact?.bis?.dpsMid ?? 49.8).toFixed(1);
  const nextWingBoss = nextBossEntry(prog);
  const nextText = nextWingBoss ? (nextWingBoss.name || nextWingBoss.shortName || '') : 'Full clear';

  return `
    <section class="raids-section-card" aria-label="Wing-by-Wing Progression and Projected Pace">
      <div class="section-head">
        <h2>Wing-by-Wing Progression &amp; Projected Pace</h2>
        <p class="section-sub">Current ${escapeHtml(prog.hyjal.clearedCount)}/${escapeHtml(prog.hyjal.total)} clear mapped against our 4-5 reset Hyjal Summit progression roadmap.</p>
      </div>
      <div class="raids-wing-grid">${wingCardsHtml}</div>
      <div class="raids-wing-callout">
        <div class="raids-callout-text">
          <strong>Raid Enchant Upside:</strong> ${escapeHtml(coveragePct)}% roster coverage &middot;
          <strong>+${escapeHtml(cheapDps)} DPS</strong> (Cheap) to <strong>+${escapeHtml(bisDps)} DPS</strong> (BiS) available for ${escapeHtml(nextText)} &amp; remaining bosses.
        </div>
        <a href="/impact" data-route="/impact" class="btn btn-subtle btn-sm">View DPS &amp; Cost Upside</a>
      </div>
    </section>
  `;
}

function buildBossCardFoot(boss, status, dropsText, prog) {
  const killTime = getBossKillTime(prog, boss.id);
  if (status === 'cleared') {
    return `
      <span>${escapeHtml(dropsText)}</span>
      <span class="raids-kill-pill">${escapeHtml(killTime ? `${killTime} Kill` : 'Cleared')}</span>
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
      <span class="raids-status-pill is-soon">Upcoming</span>
    `;
  }
  return `
    <span>${escapeHtml(dropsText)}</span>
    <span class="raids-boss-cta">Guide &rarr;</span>
  `;
}

function buildBossCardHtml(boss, dropCounts, stat, totalGuilds, prog) {
  const dropCount = dropCounts.get(boss.id) || 0;
  const status = getBossStatus(prog, boss.id);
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
      <div class="raids-boss-foot">${buildBossCardFoot(boss, status, dropsText, prog)}</div>
    </a>
  `;
}

function raidsLootContext(loot) {
  const bosses = (loot.bosses?.length ? loot.bosses : FALLBACK_BOSSES).filter((b) => (b.raidId || 'hyjal-summit') === 'hyjal-summit');
  const hyjalDrops = (loot.drops || []).filter((d) => (d.raidId || 'hyjal-summit') === 'hyjal-summit');
  const totalDrops = hyjalDrops.length || 138;
  return { bosses, hyjalDrops, totalDrops, dropsLabel: (loot.drops?.length || 0) > hyjalDrops.length ? `${totalDrops} Hyjal drops (${loot.drops.length} total)` : `${totalDrops} drops`, guildDropCount: loot.guildDrops?.length || 12 };
}

export function renderRaidsView(state) {
  const panel = document.getElementById('panel-raids');
  if (!panel) return;
  if (state.raidsSubTab === 'analysis') {
    panel.innerHTML = `${renderRaidsSubTab(state)}<div id="raRoot">${renderRaidAnalysisSection(state)}</div>`;
    return;
  }

  const loot = state.loot || {};
  const hyjalStats = state.hyjalStats || {};
  const statsMap = hyjalStats.bosses || {};
  const totalGuilds = hyjalStats.totalLoggingGuilds || 2805;
  const { bosses, hyjalDrops, totalDrops, dropsLabel, guildDropCount } = raidsLootContext(loot);
  const dropCounts = countDropsByBoss(hyjalDrops);
  const prog = resolveProgression(state, bosses);
  const next = nextBossEntry(prog);
  const nextText = next ? (next.name || next.shortName || '') : 'Full clear';
  const progressBarHtml = buildProgressBarHtml(bosses, statsMap, prog);
  const wingSectionHtml = buildWingSectionHtml(bosses, state.audit, statsMap, prog);
  const bossCardsHtml = bosses.map((boss) => buildBossCardHtml(boss, dropCounts, statsMap[boss.id], totalGuilds, prog)).join('');

  panel.innerHTML = `
    ${renderRaidsSubTab(state)}
    <div class="raids-stack">
      <section class="raids-hero-card" aria-label="Hyjal Summit Active Raid Tier">
        <div class="raids-hero-top">
          <div>
            <div class="raids-eyebrow">Active Raid Tier &middot; 20-Man Progression</div>
            <h2 class="raids-hero-title">Hyjal Summit (20-Man)</h2>
            <p class="raids-hero-sub">
              Full 13-boss annotated strategy hub across 5 wings (${escapeHtml(HYJAL_WINGS.join(' · '))})
              paired with Suppressed Guild's live <strong>${escapeHtml(dropsLabel)}</strong> Loot Council priority engine.
            </p>
          </div>
          <div class="raids-hero-actions">
            <a href="/raids/hyjal" class="btn btn-primary">Open 13-Boss Strategy Guide</a>
            <a href="/loot" data-route="/loot" class="btn btn-subtle">Open Hyjal Loot Council</a>
            <a href="/loot?view=guild-drops" data-route="/loot?view=guild-drops" class="btn btn-subtle">Guild Drops (${guildDropCount})</a>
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
            <div class="raids-meta-value">${escapeHtml(loggedKillsText(prog))}</div>
            <div class="raids-meta-sub">${escapeHtml(prog.hyjal.clearedCount)}/${escapeHtml(prog.hyjal.total)} cleared &middot; Next: ${escapeHtml(nextText)}</div>
          </div>
          <div class="raids-meta-box">
            <div class="raids-meta-label">Loot Council Tracking</div>
            <div class="raids-meta-value">${escapeHtml(dropsLabel)} Tracked</div>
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

export function wireRaidsEvents(state) {
  wireRaidAnalysisEvents(state, () => renderRaidsView(state));
}
