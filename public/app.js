import { applyRoute, wireRoutingEvents } from '/js/router.js';
import { initShellClock } from '/js/shell-clock.js';
import { renderHomeView, wireHomeEvents } from '/js/home-view.js';
import { renderKpis, renderRosterInfographics, renderRosterTable, wireRosterEvents } from '/js/roster-view.js';
import { renderImpactSummary, renderImpactInfographics, renderImpactTable, wireImpactEvents } from '/js/impact-view.js';
import { renderLootView, wireLootEvents } from '/js/loot-view.js';
import { renderProfilePage, wireProfileEvents } from '/js/profile-view.js';
import { renderMatrix, renderCatalog, wireMatrixCatalogEvents } from '/js/matrix-catalog-view.js';
import { renderRaidsView } from '/js/raids-view.js';
import { renderCompView, wireCompEvents } from '/js/comp-view.js';

const state = {
  audit: null,
  loot: null,
  news: null,
  hyjalStats: null,
  activeTab: 'home',
  activePlayerSlug: null,
  homeNewsFilter: 'ALL',
  homeNewsExpanded: { wowhead: false, blue: false },
  sortKey: 'missingScore',
  sortDir: 'desc',
  expandedPlayers: new Set(),
  impactSortKey: 'bisImpact',
  impactSortDir: 'desc',
  expandedImpactPlayers: new Set(),
  impactFilters: { search: '', role: 'ALL' },
  lootFilters: {
    search: '',
    bosses: new Set(),
    slots: new Set(),
    types: new Set(),
    player: 'ALL',
    bisOnly: false,
    upgradesOnly: false,
  },
  showLootWeights: false,
  expandedLootDrops: new Set(),
  filters: {
    search: '',
    role: 'ALL',
    status: 'ALL',
    showUnverified: true,
    showSpecMismatch: true,
  },
  catalogFilters: { search: '', slot: 'ALL', tier: 'ALL' },
  compBuffFilter: 'ALL',
};

async function loadJson(url, fallbackElId = null) {
  if (fallbackElId) {
    const inlineEl = document.getElementById(fallbackElId);
    if (inlineEl && inlineEl.textContent.trim()) return JSON.parse(inlineEl.textContent);
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}: HTTP ${res.status}`);
  return res.json();
}

async function init() {
  const [audit, loot, news, hyjalStats] = await Promise.all([
    loadJson('/data/audit.json', 'audit-data-inline'),
    loadJson('/data/loot.json', 'loot-data-inline').catch(() => null),
    loadJson('/data/news.json', 'news-data-inline').catch(() => null),
    loadJson('/data/hyjal-stats.json', 'hyjal-stats-inline').catch(() => null),
  ]);
  state.audit = audit;
  state.loot = loot;
  state.news = news;
  state.hyjalStats = hyjalStats;

  initShellClock(state.news);
  renderHomeView(state);
  renderKpis(state.audit);
  renderRosterInfographics(state.audit);
  renderRosterTable(state);
  renderImpactSummary(state.audit);
  renderImpactInfographics(state.audit);
  renderImpactTable(state);
  renderLootView(state);
  renderMatrix(state.audit);
  renderCatalog(state);
  renderRaidsView(state);
  renderCompView(state);

  const navigateTo = (pathname, opts) =>
    applyRoute(state, (player) => renderProfilePage(state, player), pathname, opts);

  wireRoutingEvents(navigateTo);
  wireHomeEvents(state);
  wireProfileEvents(state);
  wireRosterEvents(state);
  wireImpactEvents(state);
  wireLootEvents(state);
  wireMatrixCatalogEvents(state);
  wireCompEvents(state);
  navigateTo(window.location.pathname);
}

init().catch((err) => {
  console.error(err);
  document.getElementById('snapshotMeta').textContent = `Error loading audit data: ${err.message}`;
});
