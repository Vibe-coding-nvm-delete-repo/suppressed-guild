import { compareAuditedPlayers } from '/src/scoring.mjs';
import { renderCoverageDonutSvg } from '/src/infographics.mjs';
import { iconSvg } from './icons.js';
import { renderImprovementsMonitor } from './improvements-view.js';
import {
  escapeHtml,
  formatNum,
  formatInt,
  getPlayerSlug,
  getScoreBarColor,
  renderPlayerProfileLink,
} from './dom-helpers.js';
import { getClassIconUrl, getClassSlug, wowIconImg } from './wow-visuals.js';

const DEFAULT_STATS = {
  verifiedCount: 19,
  totalPlayers: 19,
  coveragePct: 70.6,
  totalEquippedValid: 115,
  totalApplicableSlots: 163,
  totalMissingEnchants: 44,
  totalUpgradeableEnchants: 4,
  dpsMid: 30.7,
  hpsMid: 13.2,
  goldMid: 633,
  cheapPctOfBisDps: 61.7,
  cheapPctOfBisGold: 42.8,
  dropsCount: 85,
  bossCount: 13,
};

const NEWS_FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'FOREVER', label: 'WoW Forever' },
  { id: 'HYJAL', label: 'Hyjal' },
  { id: 'HOTFIX', label: 'Hotfixes' },
];

const NEWS_DEFAULT_LIMIT = 5;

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

function classSlugClass(className) {
  return `wow-cls-${getClassSlug(className) || 'unknown'}`;
}

function getTagClass(tag) {
  const lower = String(tag || '').toLowerCase();
  if (lower === 'forever' || lower === 'hyjal') return 'home-tag-forever';
  if (lower === 'hotfix') return 'home-tag-hotfix';
  if (lower === 'classic' || lower === 'blue post') return 'home-tag-classic';
  if (lower === 'blizzard') return 'home-tag-blue';
  return 'home-tag-default';
}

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

function countClearedBosses(hyjal) {
  const bosses = hyjal?.bosses;
  if (!bosses || typeof bosses !== 'object') return 0;
  return Object.values(bosses).filter((b) => b?.cleared).length;
}

function resolveClearedCount(hyjal) {
  const declared = Number(hyjal?.clearedCount);
  if (Number.isFinite(declared) && declared > 0) return declared;
  const counted = countClearedBosses(hyjal);
  return counted > 0 ? counted : 6;
}

function resolveBarrowCount(prog) {
  const declared = Number(prog?.barrowDeeps?.clearedCount);
  if (Number.isFinite(declared) && declared > 0) return Math.min(8, declared);
  return 5;
}

function resolveNextBossName(hyjal, clearedCount) {
  const declared = hyjal?.nextBossName;
  if (declared) return declared;
  const bosses = hyjal?.bosses;
  if (bosses && typeof bosses === 'object') {
    const next = Object.values(bosses).find((b) => b?.status === 'next');
    if (next?.name) return next.name;
  }
  return clearedCount >= 13 ? 'Full clear' : 'Kathris the Haunted';
}

function getProgressionSummary(state) {
  const prog = state?.audit?.progression;
  const hyjal = prog?.hyjal;
  const clearedCount = resolveClearedCount(hyjal);
  const total = Number(hyjal?.total) || 13;
  return {
    clearedCount,
    total,
    barrowCleared: resolveBarrowCount(prog),
    barrowTotal: Number(prog?.barrowDeeps?.total) || 8,
    nextBossName: resolveNextBossName(hyjal, clearedCount),
  };
}

function buildQuickJumpCards(st, progSummary) {
  const cards = [
    {
      title: 'Raid Roster',
      stat: `${st.verifiedCount}/${st.totalPlayers} Live · ${formatNum(st.coveragePct, 1)}% Covered`,
      sub: `${st.totalMissingEnchants} missing · ${st.totalUpgradeableEnchants} upgradeable slots`,
      href: '/roster',
      spa: true,
      icon: 'users',
      tone: 'blue',
    },
    {
      title: 'DPS / HPS & Cost',
      stat: `+${formatNum(st.dpsMid, 1)} DPS Cheap · ~${formatInt(st.goldMid)}g`,
      sub: `+${formatNum(st.hpsMid, 1)} eHPS · ${formatNum(st.cheapPctOfBisDps, 1)}% DPS at ${formatNum(st.cheapPctOfBisGold, 1)}% cost`,
      href: '/impact',
      spa: true,
      icon: 'trending',
      tone: 'emerald',
    },
    {
      title: 'Loot Council',
      stat: `${st.dropsCount} Hyjal Drops Ranked`,
      sub: `${st.bossCount} bosses scored across ${st.totalPlayers} live raiders`,
      href: '/loot',
      spa: true,
      icon: 'crown',
      tone: 'amber',
    },
    {
      title: 'Hyjal Summit Guide',
      stat: `${progSummary.clearedCount}/${progSummary.total} Cleared · Barrow ${progSummary.barrowCleared}/${progSummary.barrowTotal}`,
      sub: `Next: ${progSummary.nextBossName}`,
      href: '/raids/hyjal',
      spa: false,
      icon: 'swords',
      tone: 'violet',
    },
  ];

  return cards
    .map((c) => {
      const routeAttr = c.spa ? ` data-route="${escapeHtml(c.href)}"` : '';
      return `
        <a class="home-jump-card" href="${escapeHtml(c.href)}"${routeAttr}>
          <div class="home-jump-top">
            <span class="home-jump-icon home-tone-${c.tone}">${iconSvg(c.icon, { size: 18 })}</span>
            <span class="home-jump-arrow">${iconSvg('chevronRight', { size: 15 })}</span>
          </div>
          <div class="home-jump-title">${escapeHtml(c.title)}</div>
          <div class="home-jump-stat">${escapeHtml(c.stat)}</div>
          <div class="home-jump-sub">${escapeHtml(c.sub)}</div>
        </a>
      `;
    })
    .join('');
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
      const score = Number(p.missingScore || 0);
      const pct = Math.max(0, Math.min(100, Math.round(score)));
      const barColor = getScoreBarColor(score);
      const firstGap = p.missingImpactful?.[0]?.slotLabel || p.upgradeableSlots?.[0]?.slotLabel || 'Enchants';
      return `
        <article class="home-priority-card">
          <div class="home-priority-head">
            <span class="home-priority-rank">#${idx + 1}</span>
            ${wowIconImg(getClassIconUrl(p.className), '', 16)}${renderPlayerProfileLink(p, classSlugClass(p.className))}
            <span class="home-priority-score">${score.toFixed(1)}/100</span>
          </div>
          <div class="home-score-track" aria-hidden="true">
            <div class="home-score-fill" style="width:${pct}%;background:${barColor}"></div>
          </div>
          <div class="home-priority-meta">
            <span>${escapeHtml(p.roleLabel)} &middot; ${escapeHtml(p.specLabel)}</span>
            <span>${escapeHtml(p.missingQty)} missing &middot; ~${formatInt(cheapGold)}g</span>
          </div>
          <div class="home-priority-foot">
            <span class="home-priority-gap">Top gap: ${escapeHtml(firstGap)}</span>
            <a class="home-priority-cta" href="/${escapeHtml(slug)}" data-route="/${escapeHtml(slug)}">Inspect ${iconSvg('chevronRight', { size: 13 })}</a>
          </div>
        </article>
      `;
    })
    .join('');
}

const NEWS_FILTER_RULES = {
  FOREVER: { tag: 'forever', re: /\bforever\b/i },
  HYJAL: { tag: 'hyjal', re: /\bhyjal\b/i },
  HOTFIX: { tag: 'hotfix', re: /\bhotfix(?:es)?\b/i },
};

function matchesNewsFilter(item, filterId) {
  const rule = NEWS_FILTER_RULES[filterId];
  if (!rule) return true;
  const tags = Array.isArray(item.tags) ? item.tags : [];
  if (tags.some((t) => String(t).toLowerCase() === rule.tag)) return true;
  const hay = `${item.title || ''} ${item.excerpt || ''} ${item.category || ''}`;
  return rule.re.test(hay);
}

function buildNewsTagsHtml(tags, fallback) {
  const list = Array.isArray(tags) && tags.length > 0 ? tags : [fallback];
  return list
    .slice(0, 3)
    .map((tag) => `<span class="home-news-tag ${getTagClass(tag)}">${escapeHtml(tag)}</span>`)
    .join('');
}

function buildWowheadItemHtml(item) {
  return `
    <li class="home-news-item">
      <div class="home-news-meta">
        <div class="home-news-tags">${buildNewsTagsHtml(item.tags, item.category || 'News')}</div>
        <span class="home-news-time">${escapeHtml(formatRelativeTime(item.pubDate))}</span>
      </div>
      <a class="home-news-title" href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title)}</a>
      ${item.excerpt ? `<p class="home-news-excerpt">${escapeHtml(item.excerpt)}</p>` : ''}
    </li>
  `;
}

function buildBluePostHtml(post) {
  const tagsHtml = buildNewsTagsHtml(post.tags, 'Blizzard');
  const authorPill = `<span class="home-news-author">${escapeHtml(post.author || 'Blizzard')}</span>`;
  return `
    <li class="home-news-item">
      <div class="home-news-meta">
        <div class="home-news-tags">${tagsHtml}${authorPill}</div>
        <span class="home-news-time">${escapeHtml(formatRelativeTime(post.pubDate))}</span>
      </div>
      <a class="home-news-title" href="${escapeHtml(post.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(post.title)}</a>
      ${post.excerpt ? `<p class="home-news-excerpt">${escapeHtml(post.excerpt)}</p>` : ''}
    </li>
  `;
}

function buildNewsColumnBody(items, rowBuilder, colKey, expanded, emptyLabel) {
  if (!Array.isArray(items) || items.length === 0) {
    return `<p class="section-sub">No ${escapeHtml(emptyLabel)} match this filter.</p>`;
  }
  const visible = expanded ? items : items.slice(0, NEWS_DEFAULT_LIMIT);
  const toggleBtn =
    items.length > NEWS_DEFAULT_LIMIT
      ? `<div class="home-news-more"><button type="button" class="btn btn-subtle btn-sm home-news-toggle" data-news-col="${colKey}">${
          expanded ? 'Show top 5' : `Show all ${items.length}`
        }</button></div>`
      : '';
  return `<ul class="home-news-list">${visible.map(rowBuilder).join('')}</ul>${toggleBtn}`;
}

function buildNewsFilterPills(activeFilter) {
  return NEWS_FILTERS.map((f) => {
    const active = f.id === activeFilter;
    return `<button type="button" class="home-filter-pill${active ? ' active' : ''}" data-news-filter="${f.id}" aria-pressed="${active}">${escapeHtml(f.label)}</button>`;
  }).join('');
}

export function renderHomeView(state) {
  const panel = document.getElementById('panel-home');
  if (!panel) return;

  const st = getSummaryStats(state.audit, state.loot);
  const progSummary = getProgressionSummary(state);
  const news = state.news || {};
  const activeFilter = state.homeNewsFilter || 'ALL';
  const expanded = state.homeNewsExpanded || { wowhead: false, blue: false };
  const syncLabel = news.fetchedAt ? formatRelativeTime(news.fetchedAt) : 'hourly';

  const filteredWowhead = (news.wowheadNews || []).filter((i) => matchesNewsFilter(i, activeFilter));
  const filteredBlue = (news.bluePosts || []).filter((p) => matchesNewsFilter(p, activeFilter));

  const donutSvg = renderCoverageDonutSvg({
    covered: st.totalEquippedValid,
    missing: st.totalMissingEnchants,
    upgradeable: st.totalUpgradeableEnchants,
    total: st.totalApplicableSlots,
    size: 92,
  });

  panel.innerHTML = `
    <div class="home-stack">
      <section class="home-hero-card" aria-label="Suppressed Guild Overview">
        <div class="home-hero-layout">
          <div class="home-hero-main">
            <div class="home-eyebrow"><span class="home-eyebrow-dot" aria-hidden="true"></span>SUPPRESSED GUILD &middot; US PVP &middot; ALLIANCE</div>
            <h2 class="home-hero-title">Suppressed Guild Command Center</h2>
            <p class="home-hero-sub">
              ${escapeHtml(st.verifiedCount)}/${escapeHtml(st.totalPlayers)} live armory sync, Cheap vs. BiS enchant math, ${escapeHtml(st.dropsCount)}-drop Hyjal Loot Council &amp; ${escapeHtml(st.bossCount)}-boss guides.
            </p>
            <div class="home-hero-actions">
              <a href="/roster" data-route="/roster" class="btn btn-primary">${iconSvg('users', { size: 15 })} Open Raid Roster</a>
              <a href="/raids/hyjal" class="btn btn-subtle">${iconSvg('swords', { size: 15 })} Hyjal 13-Boss Guide</a>
            </div>
          </div>

          <div class="home-hero-telemetry">
            <div class="home-readiness-box">
              <div class="home-telemetry-head">
                <span class="home-telemetry-label">Raid Enchant Readiness</span>
                <span class="home-telemetry-badge">${formatNum(st.coveragePct, 1)}% Covered</span>
              </div>
              <div class="home-donut-wrap">${donutSvg}</div>
            </div>
            <a href="/raids/hyjal" class="home-hyjal-progress">
              <span class="home-hyjal-pill">Hyjal Progress &middot; ${escapeHtml(progSummary.clearedCount)}/${escapeHtml(progSummary.total)} Cleared</span>
              <span class="home-hyjal-kills">Barrow Deeps ${escapeHtml(progSummary.barrowCleared)}/${escapeHtml(progSummary.barrowTotal)} &middot; Next: ${escapeHtml(progSummary.nextBossName)}</span>
            </a>
          </div>
        </div>
      </section>

      <section aria-label="Guild Improvements">
        ${renderImprovementsMonitor(state.changelog, { showChangelogLink: true, compact: false })}
      </section>

      <section class="home-jump-grid" aria-label="Guild Quick Jump">
        ${buildQuickJumpCards(st, progSummary)}
      </section>

      <section class="home-priorities-card" aria-label="Top 3 Raid Priorities">
        <div class="home-section-head">
          <div class="home-head-with-icon">
            <span class="home-head-icon home-tone-red">${iconSvg('alert', { size: 16 })}</span>
            <div>
              <h3>Top 3 Raid Priorities</h3>
              <p class="section-sub">Highest missing-score raiders ready for fast gold-efficient enchant upgrades.</p>
            </div>
          </div>
          <a href="/roster" data-route="/roster" class="btn btn-subtle btn-sm">Full Roster (${escapeHtml(st.totalPlayers)})</a>
        </div>
        <div class="home-priorities-grid">${buildPriorityCardsHtml(state.audit)}</div>
      </section>

      <section class="home-news-wrap" aria-label="Live News and Blizzard Dev Updates">
        <div class="home-news-toolbar">
          <div class="home-news-toolbar-title">Live Guild Intel &amp; Patch Feed</div>
          <div class="home-filter-pills" role="group" aria-label="Filter News Feed">
            ${buildNewsFilterPills(activeFilter)}
          </div>
        </div>

        <div class="home-news-grid">
          <article class="home-news-card">
            <div class="home-section-head">
              <div class="home-head-with-icon">
                <span class="home-head-icon home-source-wowhead">${iconSvg('flame', { size: 16 })}</span>
                <div>
                  <h3>Wowhead News</h3>
                  <p class="section-sub">WoW Forever &amp; Classic prioritized &middot; synced ${escapeHtml(syncLabel)}</p>
                </div>
              </div>
              <a class="btn btn-subtle btn-sm" href="https://www.wowhead.com/news" target="_blank" rel="noopener noreferrer">Wowhead ${iconSvg('external', { size: 13 })}</a>
            </div>
            ${buildNewsColumnBody(filteredWowhead, buildWowheadItemHtml, 'wowhead', Boolean(expanded.wowhead), 'Wowhead headlines')}
          </article>

          <article class="home-news-card">
            <div class="home-section-head">
              <div class="home-head-with-icon">
                <span class="home-head-icon home-source-blue">${iconSvg('shield', { size: 16 })}</span>
                <div>
                  <h3>Blizzard Blue Posts</h3>
                  <p class="section-sub">Updated hourly via $0 GitHub Actions &middot; Official Blue Tracker</p>
                </div>
              </div>
              <div class="home-social-links">
                <a class="btn btn-subtle btn-sm" href="https://x.com/Warcraft" target="_blank" rel="noopener noreferrer">@Warcraft ${iconSvg('external', { size: 13 })}</a>
                <a class="btn btn-subtle btn-sm" href="https://x.com/WarcraftDevs" target="_blank" rel="noopener noreferrer">@WarcraftDevs ${iconSvg('external', { size: 13 })}</a>
              </div>
            </div>
            ${buildNewsColumnBody(filteredBlue, buildBluePostHtml, 'blue', Boolean(expanded.blue), 'Blizzard Blue Posts')}
          </article>
        </div>
      </section>
    </div>
  `;
}

export function wireHomeEvents(state) {
  const panel = document.getElementById('panel-home');
  if (!panel) return;
  panel.addEventListener('click', (e) => {
    const filterBtn = e.target.closest('.home-filter-pill[data-news-filter]');
    if (filterBtn) {
      state.homeNewsFilter = filterBtn.dataset.newsFilter || 'ALL';
      renderHomeView(state);
      return;
    }
    const toggleBtn = e.target.closest('.home-news-toggle[data-news-col]');
    if (toggleBtn) {
      const col = toggleBtn.dataset.newsCol;
      if (!state.homeNewsExpanded) state.homeNewsExpanded = { wowhead: false, blue: false };
      state.homeNewsExpanded[col] = !state.homeNewsExpanded[col];
      renderHomeView(state);
    }
  });
}
