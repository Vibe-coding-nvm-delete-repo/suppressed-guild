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
  '/comp': 'comp',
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
};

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

export function resolveRoute(players, pathname) {
  let clean = pathname || '/';
  if (clean.length > 1 && clean.endsWith('/')) clean = clean.slice(0, -1);
  const lower = clean.toLowerCase();

  if (TAB_ROUTES[lower]) {
    return { view: 'tab', tab: TAB_ROUTES[lower], fallbackNotice: null };
  }
  if (/^\/[^/]+$/.test(clean)) {
    const player = findPlayerByRouteSegment(players, clean.slice(1));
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
  if (window.location.pathname === targetUrl) return;
  if (shouldPush) window.history.pushState({ route: targetUrl }, '', targetUrl);
  else if (shouldReplace) window.history.replaceState({ route: targetUrl }, '', targetUrl);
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
  const label = TAB_BREADCRUMB_LABELS[resolved.tab] || 'Home';
  el.innerHTML = `${rootLink}${sep}<span>${escapeHtml(label)}</span>`;
}

export function applyRoute(state, onRenderProfile, pathname, { push = false, replace = false } = {}) {
  const resolved = resolveRoute(state.audit?.players, pathname);
  updateFallbackBanner(resolved.fallbackNotice);
  renderBreadcrumb(resolved);

  const raidKpiGrid = document.getElementById('raidKpiGrid');
  const profilePanel = document.getElementById('panel-profile');

  if (resolved.view === 'profile') {
    const slug = getPlayerSlug(resolved.player);
    state.activeTab = 'profile';
    state.activePlayerSlug = slug;
    if (raidKpiGrid) raidKpiGrid.hidden = true;
    activateProfilePanels();
    onRenderProfile(resolved.player);
    document.title = `${resolved.player.name} — Suppressed Guild Raid Audit`;
    syncHistoryUrl(`/${slug}`, push, replace);
    return;
  }

  state.activePlayerSlug = null;
  if (raidKpiGrid) {
    raidKpiGrid.hidden = resolved.tab === 'home' || resolved.tab === 'loot' || resolved.tab === 'raids';
  }
  if (profilePanel) profilePanel.hidden = true;
  switchTab(state, resolved.tab);
  document.title = TAB_TITLES[resolved.tab] || TAB_TITLES.home;
  syncHistoryUrl(TAB_CANONICAL_PATH[resolved.tab] || '/', push, replace || Boolean(resolved.fallbackNotice));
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
    navigateTo(window.location.pathname);
  });
}
