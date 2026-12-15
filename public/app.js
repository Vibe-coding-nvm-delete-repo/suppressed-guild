import { applyRoute, wireRoutingEvents } from '/js/router.js';
import { renderKpis, renderRosterInfographics, renderRosterTable, wireRosterEvents } from '/js/roster-view.js';
import { renderImpactSummary, renderImpactInfographics, renderImpactTable, wireImpactEvents } from '/js/impact-view.js';
import { renderProfilePage, wireProfileEvents } from '/js/profile-view.js';
import { renderMatrix, renderCatalog, wireMatrixCatalogEvents } from '/js/matrix-catalog-view.js';

const state = {
  audit: null,
  activeTab: 'roster',
  activePlayerSlug: null,
  sortKey: 'missingScore',
  sortDir: 'desc',
  expandedPlayers: new Set(),
  impactSortKey: 'bisImpact',
  impactSortDir: 'desc',
  expandedImpactPlayers: new Set(),
  impactFilters: {
    search: '',
    role: 'ALL',
  },
  filters: {
    search: '',
    role: 'ALL',
    status: 'ALL',
    showUnverified: true,
    showSpecMismatch: true,
  },
  catalogFilters: {
    search: '',
    slot: 'ALL',
    tier: 'ALL',
  },
};

async function loadData() {
  const inlineEl = document.getElementById('audit-data-inline');
  if (inlineEl && inlineEl.textContent.trim()) {
    return JSON.parse(inlineEl.textContent);
  }
  const res = await fetch('/data/audit.json');
  if (!res.ok) throw new Error(`Failed to load audit.json: HTTP ${res.status}`);
  return res.json();
}

async function init() {
  state.audit = await loadData();
  renderKpis(state.audit);
  renderRosterInfographics(state.audit);
  renderRosterTable(state);
  renderImpactSummary(state.audit);
  renderImpactInfographics(state.audit);
  renderImpactTable(state);
  renderMatrix(state.audit);
  renderCatalog(state);

  const navigateTo = (pathname, opts) =>
    applyRoute(state, (player) => renderProfilePage(state, player), pathname, opts);

  wireRoutingEvents(navigateTo);
  wireProfileEvents(state);
  wireRosterEvents(state);
  wireImpactEvents(state);
  wireMatrixCatalogEvents(state);
  navigateTo(window.location.pathname);
}

init().catch((err) => {
  console.error(err);
  document.getElementById('snapshotMeta').textContent = `Error loading audit data: ${err.message}`;
});
