import { escapeHtml } from './dom-helpers.js';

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
  bandalar: '3:56 Kill',
  'old-gloomlurker': '6:52 Kill',
};

function countDropsByBoss(drops) {
  const counts = new Map();
  for (const drop of drops || []) {
    if (!drop.bossId) continue;
    counts.set(drop.bossId, (counts.get(drop.bossId) || 0) + 1);
  }
  return counts;
}

function buildBossCardHtml(boss, dropCounts) {
  const dropCount = dropCounts.get(boss.id) || 0;
  const killLabel = LOGGED_KILLS[boss.id] || '';
  const killBadge = killLabel
    ? `<span class="raids-kill-pill">${escapeHtml(killLabel)}</span>`
    : '';
  const dropsText = dropCount > 0 ? `${dropCount} tracked drops` : 'Boss encounter guide';

  return `
    <a class="raids-boss-card" href="/raids/hyjal?boss=${encodeURIComponent(boss.id)}">
      <div class="raids-boss-top">
        <span class="raids-boss-order">Boss #${escapeHtml(boss.order)}</span>
        <span class="raids-boss-wing">${escapeHtml(boss.wing)}</span>
      </div>
      <div class="raids-boss-name">${escapeHtml(boss.name)}</div>
      <div class="raids-boss-foot">
        <span>${escapeHtml(dropsText)}</span>
        ${killBadge || '<span class="raids-boss-cta">Guide &rarr;</span>'}
      </div>
    </a>
  `;
}

export function renderRaidsView(state) {
  const panel = document.getElementById('panel-raids');
  if (!panel) return;

  const loot = state.loot || {};
  const bosses = loot.bosses?.length ? loot.bosses : FALLBACK_BOSSES;
  const totalDrops = loot.drops?.length || 85;
  const dropCounts = countDropsByBoss(loot.drops);
  const bossCardsHtml = bosses.map((boss) => buildBossCardHtml(boss, dropCounts)).join('');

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

      <section class="raids-section-card" aria-label="Hyjal Summit Boss Quick Jump">
        <div class="section-head">
          <h2>Hyjal Summit Quick-Jump (13 Bosses)</h2>
          <p class="section-sub">Click any boss below to open its full strategy sheet, wipe-rule callouts, and role responsibilities.</p>
        </div>
        <div class="raids-boss-grid">
          ${bossCardsHtml}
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
