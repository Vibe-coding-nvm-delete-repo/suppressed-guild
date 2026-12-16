import { playerSlug } from '/src/scoring.mjs';
import { escapeHtml, getPlayerSlug } from './dom-helpers.js';

export const TAB_ROUTES = {
  '/': 'home',
  '/home': 'home',
  '/roster': 'roster',
  '/impact': 'impact',
  '/dps-hps': 'impact',
  '/loot': 'loot',
  '/matrix': 'matrix',
  '/enchants': 'catalog',
  '/catalog': 'catalog',
  '/raids': 'raids',
  '/raids/analysis': 'raids',
  '/analysis': 'raids',
  '/comp': 'comp',
  '/changelog': 'changelog',
};

export const TAB_CANONICAL_PATH = {
  home: '/',
  roster: '/roster',
  impact: '/impact',
  loot: '/loot',
  matrix: '/matrix',
  catalog: '/enchants',
  raids: '/raids',
  comp: '/comp',
  changelog: '/changelog',
};

export const TAB_TITLES = {
  home: 'Suppressed Guild — WoW Forever Guild Hub',
  roster: 'Raid Roster — Suppressed Guild',
  impact: 'DPS / HPS & Gold Cost — Suppressed Guild',
  loot: 'Loot Council — Suppressed Guild',
  matrix: 'Raid Enchant Matrix — Suppressed Guild',
  catalog: 'All Enchants Catalog — Suppressed Guild',
  raids: 'Raids — Suppressed Guild',
  comp: 'Comp & Guild — Suppressed Guild',
  changelog: 'Changelog — Suppressed Guild',
};

const TAB_BREADCRUMB_LABELS = {
  home: 'Home',
  roster: 'Roster',
  impact: 'DPS & Cost',
  loot: 'Loot Council',
  matrix: 'Enchant Matrix',
  catalog: 'Enchants Catalog',
  raids: 'Raids',
  comp: 'Comp & Guild',
  changelog: 'Changelog',
};

export const LOOT_VIEWS = ['council', 'guild-drops', 'by-boss'];
export const LOOT_RAID_FILTERS = ['all', 'hyjal-summit', 'barrow-deeps'];
export const DEFAULT_LOOT_VIEW = 'council';
export const DEFAULT_LOOT_RAID = 'all';

export function parseLootQuery(search = '') {
  const raw = typeof search === 'string' ? search : '';
  const qIdx = raw.indexOf('?');
  const params = new URLSearchParams(qIdx === -1 ? raw : raw.slice(qIdx + 1));
  const viewParam = params.get('view');
  const raidParam = params.get('raid');
  const lootView = LOOT_VIEWS.includes(viewParam) ? viewParam : DEFAULT_LOOT_VIEW;
  const lootRaid = LOOT_RAID_FILTERS.includes(raidParam) ? raidParam : DEFAULT_LOOT_RAID;
  const parsed = { lootView, lootRaid };
  Object.defineProperties(parsed, {
    view: { value: lootView, enumerable: false },
    raid: { value: lootRaid, enumerable: false },
  });
  return parsed;
}

export function lootPathFor(lootView, lootRaid) {
  const { lootView: v, lootRaid: r } = parseLootQuery(`?view=${lootView || ''}&raid=${lootRaid || ''}`);
  return `/loot?view=${v}&raid=${r}`;
}

function splitPathAndSearch(pathname, search) {
  const rawSearch = typeof search === 'string' ? search : '';
  const rawPath = typeof pathname === 'string' && pathname ? pathname : '/';
  const qIdx = rawPath.indexOf('?');
  if (qIdx === -1) return { path: rawPath, search: rawSearch };
  return { path: rawPath.slice(0, qIdx) || '/', search: rawSearch || rawPath.slice(qIdx) };
}

function normalizeResolveArgs(playersOrPath, pathnameOrSearch, maybeSearch) {
  if (typeof playersOrPath === 'string') {
    return { players: [], ...splitPathAndSearch(playersOrPath, pathnameOrSearch) };
  }
  return { players: playersOrPath || [], ...splitPathAndSearch(pathnameOrSearch, maybeSearch) };
}

export function findPlayerByRouteSegment(players, segment) {
  let decoded = segment;
  try {
    decoded = decodeURIComponent(segment);
  } catch {
    return null;
  }
  const normalizedSlug = playerSlug(decoded);
  const lowerDecoded = decoded.toLowerCase();
  return (
    (players || []).find(
      (p) => getPlayerSlug(p) === normalizedSlug || p.name.toLowerCase() === lowerDecoded
    ) || null
  );
}

function raidsSubTabForPath(lower) {
  if (lower === '/raids/analysis' || lower === '/analysis') return 'analysis';
  if (lower === '/raids') return 'overview';
  return null;
}

function lootRouteFields(tab, search) {
  if (tab !== 'loot') return {};
  const { lootView, lootRaid } = parseLootQuery(search);
  return { lootView, lootRaid };
}

function profileSegmentFor(clean) {
  const playerMatch = clean.match(/^\/player\/([^/]+)$/);
  if (playerMatch) return playerMatch[1];
  return /^\/[^/]+$/.test(clean) ? clean.slice(1) : null;
}

export function resolveRoute(playersOrPath, pathnameOrSearch, maybeSearch) {
  const { players, path, search } = normalizeResolveArgs(playersOrPath, pathnameOrSearch, maybeSearch);
  let clean = path || '/';
  if (clean.length > 1 && clean.endsWith('/')) clean = clean.slice(0, -1);
  const lower = clean.toLowerCase();

  if (TAB_ROUTES[lower]) {
    const tab = TAB_ROUTES[lower];
    return { view: 'tab', tab, raidsSubTab: raidsSubTabForPath(lower), fallbackNotice: null, ...lootRouteFields(tab, search) };
  }
  const segment = profileSegmentFor(clean);
  if (segment) {
    const player = findPlayerByRouteSegment(players, segment);
    if (player) return { view: 'profile', player, fallbackNotice: null };
  }
  return {
    view: 'tab',
    tab: 'home',
    fallbackNotice: `Route "${clean}" was not found. Showing Guild Home.`,
  };
}

export function switchTab(state, tabName) {
  state.activeTab = tabName;
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle('active', active);
    if (btn.getAttribute('role') === 'tab') {
      btn.setAttribute('aria-selected', String(active));
    }
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    const active = panel.id === `panel-${tabName}`;
    panel.classList.toggle('active', active);
    panel.hidden = !active;
  });
}

function updateFallbackBanner(notice) {
  const banner = document.getElementById('routeFallbackBanner');
  if (!banner) return;
  if (notice) {
    banner.innerHTML = `<span>${escapeHtml(notice)}</span><button type="button" class="btn btn-subtle btn-sm dismiss-banner-btn">Dismiss</button>`;
    banner.hidden = false;
  } else {
    banner.hidden = true;
    banner.innerHTML = '';
  }
}

function syncHistoryUrl(targetUrl, shouldPush, shouldReplace) {
  const currentUrl = `${window.location.pathname}${window.location.search || ''}`;
  if (currentUrl === targetUrl) return;
  if (shouldPush) window.history.pushState({ route: targetUrl }, '', targetUrl);
  else if (shouldReplace) window.history.replaceState({ route: targetUrl }, '', targetUrl);
}

export function syncLootHistoryUrl(lootView, lootRaid, shouldPush = true) {
  syncHistoryUrl(lootPathFor(lootView, lootRaid), shouldPush, !shouldPush);
}

function activateProfilePanels() {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.remove('active');
    if (btn.getAttribute('role') === 'tab') {
      btn.setAttribute('aria-selected', 'false');
    }
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    const isProfile = panel.id === 'panel-profile';
    panel.classList.toggle('active', isProfile);
    panel.hidden = !isProfile;
  });
}

function renderBreadcrumb(resolved) {
  const el = document.getElementById('sgBreadcrumb');
  if (!el) return;
  const sep = '<span class="sg-breadcrumb-sep" aria-hidden="true">/</span>';
  const rootLink = '<a href="/" data-route="/">Suppressed Guild</a>';
  if (resolved.view === 'profile') {
    el.innerHTML = `${rootLink}${sep}<a href="/roster" data-route="/roster">Roster</a>${sep}<span>${escapeHtml(
      resolved.player.name
    )}</span>`;
    return;
  }
  if (resolved.tab === 'raids' && resolved.raidsSubTab === 'analysis') {
    el.innerHTML = `${rootLink}${sep}<a href="/raids" data-route="/raids">Raids</a>${sep}<span>Raid Analysis</span>`;
    return;
  }
  if (resolved.tab === 'loot' && resolved.lootView && resolved.lootView !== 'council') {
    el.innerHTML = `${rootLink}${sep}<a href="/loot" data-route="/loot">Loot Council</a>${sep}<span>${escapeHtml(resolved.lootView)}</span>`;
    return;
  }
  const label = TAB_BREADCRUMB_LABELS[resolved.tab] || 'Home';
  el.innerHTML = `${rootLink}${sep}<span>${escapeHtml(label)}</span>`;
}

function isRaidAnalysisRoute(resolved) {
  return resolved.tab === 'raids' && resolved.raidsSubTab === 'analysis';
}

const SUBTAB_TITLES = {
  'guild-drops': 'Guild Drops — Who Got What — Suppressed Guild',
  'by-boss': 'Loot Council By Boss — Suppressed Guild',
};

function pageTitleFor(resolved) {
  if (isRaidAnalysisRoute(resolved)) return 'Raid Analysis — Suppressed Guild';
  if (resolved.tab === 'loot' && SUBTAB_TITLES[resolved.lootView]) return SUBTAB_TITLES[resolved.lootView];
  return TAB_TITLES[resolved.tab] || TAB_TITLES.home;
}

function canonicalPathFor(resolved) {
  if (isRaidAnalysisRoute(resolved)) return '/raids/analysis';
  if (resolved.tab === 'loot') return lootPathFor(resolved.lootView, resolved.lootRaid);
  return TAB_CANONICAL_PATH[resolved.tab] || '/';
}

function hideKpiGridFor(tab) {
  return tab === 'home' || tab === 'loot' || tab === 'raids' || tab === 'changelog';
}

function renderRaidsIfNeeded(resolved, onRenderRaids) {
  if (resolved.tab === 'raids' && typeof onRenderRaids === 'function') onRenderRaids();
}

function renderLootIfNeeded(resolved, onRenderLoot) {
  if (resolved.tab === 'loot' && typeof onRenderLoot === 'function') onRenderLoot();
}

function applyLootState(state, resolved) {
  if (resolved.tab !== 'loot') return;
  state.lootView = resolved.lootView || DEFAULT_LOOT_VIEW;
  state.lootRaid = resolved.lootRaid || DEFAULT_LOOT_RAID;
}

function applyProfileRoute(state, resolved, onRenderProfile, push, replace) {
  const slug = getPlayerSlug(resolved.player);
  state.activeTab = 'profile';
  state.activePlayerSlug = slug;
  const raidKpiGrid = document.getElementById('raidKpiGrid');
  if (raidKpiGrid) raidKpiGrid.hidden = true;
  activateProfilePanels();
  onRenderProfile(resolved.player);
  document.title = `${resolved.player.name} — Suppressed Guild Raid Audit`;
  syncHistoryUrl(`/player/${slug}`, push, replace);
}

function applyTabRoute(state, resolved, opts) {
  const raidKpiGrid = document.getElementById('raidKpiGrid');
  const profilePanel = document.getElementById('panel-profile');
  state.activePlayerSlug = null;
  if (raidKpiGrid) raidKpiGrid.hidden = hideKpiGridFor(resolved.tab);
  if (profilePanel) profilePanel.hidden = true;
  if (resolved.raidsSubTab) state.raidsSubTab = resolved.raidsSubTab;
  applyLootState(state, resolved);
  switchTab(state, resolved.tab);
  document.title = pageTitleFor(resolved);
  syncHistoryUrl(canonicalPathFor(resolved), opts.push, opts.replace || Boolean(resolved.fallbackNotice));
  renderRaidsIfNeeded(resolved, opts.onRenderRaids);
  renderLootIfNeeded(resolved, opts.onRenderLoot);
}

export function applyRoute(state, onRenderProfile, pathname, { push = false, replace = false, onRenderRaids = null, onRenderLoot = null, onRenderLootView = null } = {}) {
  const { path, search } = splitPathAndSearch(pathname, '');
  const resolved = resolveRoute(state.audit?.players, path, search);
  updateFallbackBanner(resolved.fallbackNotice);
  renderBreadcrumb(resolved);
  if (resolved.view === 'profile') {
    applyProfileRoute(state, resolved, onRenderProfile, push, replace);
    return;
  }
  applyTabRoute(state, resolved, { push, replace, onRenderRaids, onRenderLoot: onRenderLoot || onRenderLootView });
}

function isPlainLeftClick(e) {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

function triggerRouteLink(routeLink, navigateTo) {
  navigateTo(routeLink.getAttribute('data-route'), { push: true });
  window.scrollTo({ top: 0, behavior: 'auto' });
}

export function wireRoutingEvents(navigateTo) {
  let lastPointerRoute = null;
  let lastPointerAt = 0;

  document.addEventListener('pointerdown', (e) => {
    if (!isPlainLeftClick(e)) return;
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const routeLink = e.target.closest('a[data-route]');
    if (!routeLink) return;
    lastPointerRoute = routeLink.getAttribute('data-route');
    lastPointerAt = performance.now();
    triggerRouteLink(routeLink, navigateTo);
  });

  document.addEventListener('click', (e) => {
    if (e.target.closest('.dismiss-banner-btn')) {
      const banner = document.getElementById('routeFallbackBanner');
      if (banner) banner.hidden = true;
      return;
    }
    const routeLink = e.target.closest('a[data-route]');
    if (routeLink && isPlainLeftClick(e)) {
      e.preventDefault();
      e.stopPropagation();
      const route = routeLink.getAttribute('data-route');
      const recentlyHandled = lastPointerRoute === route && performance.now() - lastPointerAt < 650;
      lastPointerRoute = null;
      if (!recentlyHandled) triggerRouteLink(routeLink, navigateTo);
    }
  });

  window.addEventListener('popstate', () => {
    navigateTo(`${window.location.pathname}${window.location.search || ''}`);
  });
}
