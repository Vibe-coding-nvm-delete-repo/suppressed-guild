import { applyRoute, wireRoutingEvents } from '/js/router.js';
import { initShellClock } from '/js/shell-clock.js';
import { renderHomeView, wireHomeEvents } from '/js/home-view.js';
import { renderKpis, renderRosterInfographics, renderRosterImprovements, renderRosterTable, wireRosterEvents } from '/js/roster-view.js';
import { renderImpactSummary, renderImpactInfographics, renderImpactTable, wireImpactEvents } from '/js/impact-view.js';
import { renderLootView, wireLootEvents } from '/js/loot-view.js';
import { renderProfilePage, wireProfileEvents } from '/js/profile-view.js';
import { renderMatrix, renderCatalog, wireMatrixCatalogEvents } from '/js/matrix-catalog-view.js';
import { renderRaidsView, wireRaidsEvents } from '/js/raids-view.js';
import { renderCompView, wireCompEvents } from '/js/comp-view.js';
import { renderChangelogView, wireChangelogEvents } from '/js/changelog-view.js';
import { initNotifications } from '/js/notifications.js';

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
  lootView: 'council',
  lootRaid: 'all',
  lootFiltersOpen: false,
  lootFilters: {
    search: '',
    bosses: new Set(),
    slots: new Set(),
    types: new Set(),
    player: 'ALL',
    bisOnly: false,
    upgradesOnly: false,
    hideOwned: false,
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
  changelog: null,
  changelogFilters: { search: '', category: 'ALL', majorOnly: false },
  compBuffFilter: 'ALL',
  raidAnalysis: null,
  raidsSubTab: 'overview',
  analysisWipeBoss: 'kathris',
  analysisFight: 'overall',
  analysisRole: 'ALL',
  analysisSearch: '',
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
  const [audit, loot, news, hyjalStats, raidAnalysis, changelog] = await Promise.all([
    loadJson('/data/audit.json', 'audit-data-inline'),
    loadJson('/data/loot.json', 'loot-data-inline').catch(() => null),
    loadJson('/data/news.json', 'news-data-inline').catch(() => null),
    loadJson('/data/hyjal-stats.json', 'hyjal-stats-inline').catch(() => null),
    loadJson('/data/raid-analysis.json', 'raid-analysis-inline').catch(() => null),
    loadJson('/data/changelog.json', 'changelog-data-inline').catch(() => null),
  ]);
  state.audit = audit;
  state.loot = loot;
  state.news = news;
  state.hyjalStats = hyjalStats;
  state.raidAnalysis = raidAnalysis;
  state.changelog = changelog;

  initShellClock(state.news);
  renderHomeView(state);
  renderKpis(state.audit);
  renderRosterInfographics(state.audit);
  renderRosterImprovements(state.changelog);
  renderRosterTable(state);
  renderImpactSummary(state.audit);
  renderImpactInfographics(state.audit);
  renderImpactTable(state);
  renderLootView(state);
  renderMatrix(state.audit);
  renderCatalog(state);
  renderRaidsView(state);
  renderCompView(state);
  renderChangelogView(state);

  const navigateTo = (pathname, opts) =>
    applyRoute(state, (player) => renderProfilePage(state, player), pathname, { ...opts, onRenderRaids: () => renderRaidsView(state), onRenderLoot: () => renderLootView(state) });

  wireRoutingEvents(navigateTo);
  wireChangelogEvents(state);
  initNotifications(state.changelog, navigateTo);
  wireHomeEvents(state);
  wireProfileEvents(state);
  wireRosterEvents(state);
  wireImpactEvents(state);
  wireLootEvents(state);
  wireMatrixCatalogEvents(state);
  wireCompEvents(state);
  wireRaidsEvents(state);
  navigateTo(`${window.location.pathname}${window.location.search || ''}`);
}

init().catch((err) => {
  console.error(err);
  document.getElementById('snapshotMeta').textContent = `Error loading audit data: ${err.message}`;
});
