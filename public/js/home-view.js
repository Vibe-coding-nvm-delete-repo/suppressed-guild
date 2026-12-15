import { compareAuditedPlayers } from '/src/scoring.mjs';
import {
  escapeHtml,
  formatNum,
  formatInt,
  getPlayerSlug,
  renderPlayerProfileLink,
} from './dom-helpers.js';

function formatRelativeTime(iso) {
  if (!iso) return 'Recent';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const diffMin = Math.round((Date.now() - d.getTime()) / 60000);
  if (diffMin >= 0 && diffMin < 60) return `${Math.max(1, diffMin)}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr >= 0 && diffHr < 48) return `${diffHr}h ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getTagClass(tag) {
  const lower = String(tag || '').toLowerCase();
  if (lower === 'forever' || lower === 'hyjal') return 'home-tag-forever';
  if (lower === 'hotfix') return 'home-tag-hotfix';
  if (lower === 'classic' || lower === 'blue post') return 'home-tag-classic';
  return 'home-tag-default';
}

const DEFAULT_STATS = {
  verifiedCount: 19,
  totalPlayers: 19,
  coveragePct: 57.1,
  totalMissingEnchants: 0,
  totalUpgradeableEnchants: 0,
  dpsMid: 63.9,
  hpsMid: 13.2,
  goldMid: 851,
  cheapPctOfBisDps: 67.8,
  cheapPctOfBisGold: 42.8,
  dropsCount: 85,
  bossCount: 13,
};

function getSummaryStats(audit, loot) {
  const s = audit?.summary || {};
  const imp = s.impact || {};
  const cheap = imp.cheap || {};
  return {
    ...DEFAULT_STATS,
    ...s,
    ...imp,
    ...cheap,
    dropsCount: loot?.drops?.length || DEFAULT_STATS.dropsCount,
    bossCount: loot?.bosses?.length || DEFAULT_STATS.bossCount,
  };
}

function buildQuickJumpCards(st) {
  const cards = [
    {
      title: 'Raid Roster',
      stat: `${st.verifiedCount}/${st.totalPlayers} Live · ${formatNum(st.coveragePct, 1)}% Enchants`,
      sub: `${st.totalMissingEnchants} missing · ${st.totalUpgradeableEnchants} upgradeable slots`,
      href: '/roster',
      spa: true,
    },
    {
      title: 'DPS / HPS & Cost',
      stat: `+${formatNum(st.dpsMid, 1)} DPS Cheap · ~${formatInt(st.goldMid)}g`,
      sub: `+${formatNum(st.hpsMid, 1)} eHPS · ${formatNum(st.cheapPctOfBisDps, 1)}% DPS at ${formatNum(st.cheapPctOfBisGold, 1)}% cost`,
      href: '/impact',
      spa: true,
    },
    {
      title: 'Loot Council',
      stat: `${st.dropsCount} Hyjal Drops Ranked`,
      sub: 'BIS / Upgrade scoring across all 19 raiders',
      href: '/loot',
      spa: true,
    },
    {
      title: 'Hyjal Summit Guide',
      stat: `${st.bossCount} Bosses · Bandalar 3:56 / Old Gloor 6:52`,
      sub: '135 annotated screenshots & role assignments',
      href: '/raids/hyjal',
      spa: false,
    },
  ];

  return cards
    .map((c) => {
      const routeAttr = c.spa ? ` data-route="${escapeHtml(c.href)}"` : '';
      return `
        <a class="home-jump-card" href="${escapeHtml(c.href)}"${routeAttr}>
          <div class="home-jump-title">${escapeHtml(c.title)}</div>
          <div class="home-jump-stat">${escapeHtml(c.stat)}</div>
          <div class="home-jump-sub">${escapeHtml(c.sub)}</div>
        </a>
      `;
    })
    .join('');
}

function buildWowheadItemHtml(item) {
  const pills = (item.tags && item.tags.length > 0 ? item.tags : [item.category || 'News'])
    .slice(0, 3)
    .map((tag) => `<span class="home-news-tag ${getTagClass(tag)}">${escapeHtml(tag)}</span>`)
    .join('');

  return `
    <li class="home-news-item">
      <div class="home-news-meta">
        <div class="home-news-tags">${pills}</div>
        <span class="home-news-time">${escapeHtml(formatRelativeTime(item.pubDate))}</span>
      </div>
      <a class="home-news-title" href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title)}</a>
      ${item.excerpt ? `<p class="home-news-excerpt">${escapeHtml(item.excerpt)}</p>` : ''}
    </li>
  `;
}

function buildBluePostHtml(post) {
  return `
    <li class="home-news-item">
      <div class="home-news-meta">
        <span class="home-news-tag home-tag-blue">${escapeHtml(post.author || 'Blizzard')}</span>
        <span class="home-news-time">${escapeHtml(formatRelativeTime(post.pubDate))}</span>
      </div>
      <a class="home-news-title" href="${escapeHtml(post.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(post.title)}</a>
      ${post.excerpt ? `<p class="home-news-excerpt">${escapeHtml(post.excerpt)}</p>` : ''}
    </li>
  `;
}

function buildPriorityCardsHtml(audit) {
  const top3 = (audit?.players || [])
    .filter((p) => p.status === 'OK' && p.missingQty > 0)
    .slice()
    .sort((a, b) => compareAuditedPlayers(a, b, 'default'))
    .slice(0, 3);

  if (top3.length === 0) {
    return '<p class="section-sub">All audited raiders are 100% enchanted.</p>';
  }

  return top3
    .map((p, idx) => {
      const slug = getPlayerSlug(p);
      const cheapGold = Math.round(p.impact?.cheap?.goldMid || 0);
      const firstGap = p.missingImpactful?.[0]?.slotLabel || p.upgradeableSlots?.[0]?.slotLabel || 'Enchants';
      return `
        <article class="home-priority-card">
          <div class="home-priority-head">
            <span class="home-priority-rank">#${idx + 1}</span>
            ${renderPlayerProfileLink(p)}
            <span class="home-priority-score">${p.missingScore.toFixed(1)}/100</span>
          </div>
          <div class="home-priority-meta">
            <span>${escapeHtml(p.roleLabel)} &middot; ${escapeHtml(p.specLabel)}</span>
            <span>${escapeHtml(p.missingQty)} missing &middot; ~${formatInt(cheapGold)}g</span>
          </div>
          <div class="home-priority-foot">
            <span class="home-priority-gap">Top gap: ${escapeHtml(firstGap)}</span>
            <a class="home-priority-cta" href="/${escapeHtml(slug)}" data-route="/${escapeHtml(slug)}">Inspect &rarr;</a>
          </div>
        </article>
      `;
    })
    .join('');
}

function buildNewsListHtml(items, rowBuilder, emptyLabel) {
  if (!Array.isArray(items) || items.length === 0) {
    return `<p class="section-sub">No ${escapeHtml(emptyLabel)} cached yet. Run <code>node scripts/fetch-news.mjs</code>.</p>`;
  }
  return `<ul class="home-news-list">${items.map(rowBuilder).join('')}</ul>`;
}

export function renderHomeView(state) {
  const panel = document.getElementById('panel-home');
  if (!panel) return;

  const st = getSummaryStats(state.audit, state.loot);
  const news = state.news || {};
  const syncLabel = news.fetchedAt ? formatRelativeTime(news.fetchedAt) : 'hourly';
  const wowheadListHtml = buildNewsListHtml(news.wowheadNews, buildWowheadItemHtml, 'Wowhead headlines');
  const blueListHtml = buildNewsListHtml(news.bluePosts, buildBluePostHtml, 'Blizzard Blue Posts');

  panel.innerHTML = `
    <div class="home-stack">
      <section class="home-hero-card" aria-label="Suppressed Guild Overview">
        <div class="home-hero-top">
          <div>
            <div class="home-eyebrow">WoW Forever &middot; US PvP &middot; ${escapeHtml(st.verifiedCount)}/${escapeHtml(st.totalPlayers)} Live Armory Sync</div>
            <h2 class="home-hero-title">Suppressed Guild Raid Hub</h2>
            <p class="home-hero-sub">
              Live raid enchant audit, Cheap vs. BiS throughput &amp; gold modeling, 85-drop Hyjal Loot Council, and 13-boss annotated strategy sheets.
            </p>
          </div>
          <div class="home-hero-actions">
            <a href="/roster" data-route="/roster" class="btn btn-primary">Open Raid Roster</a>
            <a href="/raids/hyjal" class="btn btn-subtle">Hyjal 13-Boss Guide</a>
          </div>
        </div>
        <div class="home-jump-grid" aria-label="Guild Quick Jump">
          ${buildQuickJumpCards(st)}
        </div>
      </section>

      <section class="home-priorities-card" aria-label="Top 3 Raid Priorities">
        <div class="home-section-head">
          <div>
            <h3>Top 3 Raid Priorities</h3>
            <p class="section-sub">Highest missing-score raiders ready for fast gold-efficient enchant upgrades.</p>
          </div>
          <a href="/roster" data-route="/roster" class="btn btn-subtle btn-sm">Full Roster (${escapeHtml(st.totalPlayers)})</a>
        </div>
        <div class="home-priorities-grid">
          ${buildPriorityCardsHtml(state.audit)}
        </div>
      </section>

      <section class="home-news-grid" aria-label="Live News and Blizzard Dev Updates">
        <article class="home-news-card">
          <div class="home-section-head">
            <div>
              <h3>Wowhead News (WoW Forever &amp; Classic)</h3>
              <p class="section-sub">WoW Forever &amp; Classic headlines prioritized first &middot; synced ${escapeHtml(syncLabel)}</p>
            </div>
            <a class="btn btn-subtle btn-sm" href="https://www.wowhead.com/news" target="_blank" rel="noopener noreferrer">Wowhead &nearr;</a>
          </div>
          ${wowheadListHtml}
        </article>

        <article class="home-news-card">
          <div class="home-section-head">
            <div>
              <h3>Blizzard Blue Posts &amp; Dev Updates</h3>
              <p class="section-sub">Updated hourly via $0 GitHub Actions &middot; Official Blue Tracker</p>
            </div>
            <div class="home-social-links">
              <a class="btn btn-subtle btn-sm" href="https://x.com/Warcraft" target="_blank" rel="noopener noreferrer">@Warcraft</a>
              <a class="btn btn-subtle btn-sm" href="https://x.com/WarcraftDevs" target="_blank" rel="noopener noreferrer">@WarcraftDevs</a>
            </div>
          </div>
          ${blueListHtml}
        </article>
      </section>
    </div>
  `;
}
