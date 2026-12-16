import { BOSSES, BOSS_BY_ID, PRIMARY_BOSS } from './data/index.js';
import { buildBossPanel, renderBossNav } from './renderer.js';
import { createAnnotatedShotFrame } from './annotate-svg.js';

const rootEl = document.getElementById('infographic-root');
const bossNavEl = document.getElementById('boss-nav-root');
const btnPrint = document.getElementById('btn-print');
const lightboxEl = document.getElementById('screenshot-lightbox');
const lightboxStageEl = document.getElementById('lightbox-stage');
const lightboxTitleEl = document.getElementById('lightbox-title');
const btnCloseLightbox = document.getElementById('btn-close-lightbox');

let lastTriggerEl = null;
let activeBossId = null;

const panelCache = new Map();
const lightboxFrameCache = new Map();
const warmedImages = new Set();

function warmImageUrl(url) {
  if (!url || warmedImages.has(url)) return;
  warmedImages.add(url);
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  if (typeof img.decode === 'function') {
    img.decode().catch(() => {});
  }
}

function warmBossImages(boss) {
  if (!boss) return;
  if (boss.showcase?.image) warmImageUrl(boss.showcase.image);
  if (boss.heroMap?.image) warmImageUrl(boss.heroMap.image);
  for (const ab of boss.abilities || []) {
    if (ab?.icon) warmImageUrl(ab.icon);
    if (ab?.screenshot?.image) warmImageUrl(ab.screenshot.image);
  }
  for (const role of boss.roles || []) {
    if (role?.icon) warmImageUrl(role.icon);
  }
}

function getOrBuildBossPanel(targetBoss) {
  const cached = panelCache.get(targetBoss.id);
  if (cached) return cached;
  const built = buildBossPanel(targetBoss, { onOpenLightbox: openLightbox });
  if (built.valid && built.boss) {
    panelCache.set(targetBoss.id, built);
  }
  return built;
}

function warmBossPanelOnly(bossId) {
  const target = BOSS_BY_ID[bossId];
  if (!target) return;
  getOrBuildBossPanel(target);
}

function warmBossById(bossId) {
  const target = BOSS_BY_ID[bossId];
  if (!target) return;
  getOrBuildBossPanel(target);
  setTimeout(() => warmBossImages(target), 20);
}

function openLightbox({ shot, shotId, title, triggerEl }) {
  if (!lightboxEl || !lightboxStageEl) return;
  lastTriggerEl = triggerEl || document.activeElement;
  if (lightboxTitleEl) {
    lightboxTitleEl.textContent = title || 'Annotated Gameplay Screenshot';
  }
  const cacheKey = `${shotId}-lightbox`;
  let frame = lightboxFrameCache.get(cacheKey);
  if (!frame) {
    frame = createAnnotatedShotFrame(shot, cacheKey, { interactive: false, priority: true });
    lightboxFrameCache.set(cacheKey, frame);
  }
  lightboxStageEl.replaceChildren(frame);

  lightboxEl.hidden = false;
  if (btnCloseLightbox) {
    btnCloseLightbox.focus({ preventScroll: true });
  }
}

function closeLightbox() {
  if (!lightboxEl || lightboxEl.hidden) return;
  lightboxEl.hidden = true;
  if (lightboxStageEl) {
    lightboxStageEl.textContent = '';
  }
  if (lastTriggerEl && lastTriggerEl.isConnected && typeof lastTriggerEl.focus === 'function') {
    lastTriggerEl.focus({ preventScroll: true });
  }
  lastTriggerEl = null;
}

if (btnPrint) {
  btnPrint.addEventListener('click', () => window.print());
}

if (btnCloseLightbox) {
  btnCloseLightbox.addEventListener('pointerdown', (e) => {
    if (e.isPrimary === false) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    closeLightbox();
  });
  btnCloseLightbox.addEventListener('click', closeLightbox);
}

if (lightboxEl) {
  lightboxEl.addEventListener('pointerdown', (e) => {
    if (e.target === lightboxEl) {
      if (e.isPrimary === false) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      closeLightbox();
    }
  });
  lightboxEl.addEventListener('click', (e) => {
    if (e.target === lightboxEl) {
      closeLightbox();
    }
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && lightboxEl && !lightboxEl.hidden) {
    closeLightbox();
  }
});

function applyLightTheme() {
  if (!document.documentElement.getAttribute('data-theme')) {
    document.documentElement.setAttribute('data-theme', 'light');
  }
  return document.documentElement.getAttribute('data-theme') || 'light';
}

applyLightTheme();

function resolveRequestedBoss() {
  const params = new URLSearchParams(window.location.search);
  let slug = (params.get('boss') || '').toLowerCase().trim();
  if (!slug && window.location.hash) {
    const hashMatch = window.location.hash.match(/(?:^#|&)boss=([^&]+)/i);
    if (hashMatch && hashMatch[1]) {
      try {
        slug = decodeURIComponent(hashMatch[1]).toLowerCase().trim();
      } catch {
        slug = hashMatch[1].toLowerCase().trim();
      }
    }
  }
  return (slug && BOSS_BY_ID[slug]) || PRIMARY_BOSS;
}

function updateBossQueryParam(bossId, { replace = false } = {}) {
  if (window.location.protocol === 'file:') {
    window.location.hash = `boss=${bossId}`;
    return;
  }
  try {
    if (window.history) {
      const url = new URL(window.location.href);
      url.searchParams.set('boss', bossId);
      if (/^#?boss=/.test(url.hash)) url.hash = '';
      const fn = replace ? window.history.replaceState : window.history.pushState;
      if (typeof fn === 'function') {
        fn.call(window.history, { bossId }, '', url.toString());
        return;
      }
    }
  } catch {
    // Fallback to hash on file:// or sandboxed origins where history state throws
  }
  window.location.hash = `boss=${bossId}`;
}

function activateBoss(bossId, { pushHistory = true, replaceHistory = false } = {}) {
  const targetBoss = BOSS_BY_ID[bossId] || PRIMARY_BOSS;
  if (targetBoss.id === activeBossId && rootEl?.dataset?.rendered === 'true') {
    return;
  }
  const start = performance.now();
  activeBossId = targetBoss.id;
  window.__INFOGRAPHIC_RENDER_COUNT__ = (window.__INFOGRAPHIC_RENDER_COUNT__ || 0) + 1;
  closeLightbox();

  const built = getOrBuildBossPanel(targetBoss);
  if (!built.valid || !built.boss) {
    rootEl.replaceChildren(built.panel);
    rootEl.setAttribute('data-rendered', 'false');
    window.__INFOGRAPHIC_RENDER_MS__ = performance.now() - start;
    return;
  }

  rootEl.replaceChildren(built.panel);
  rootEl.setAttribute('data-boss-id', built.boss.id);
  rootEl.setAttribute('data-rendered', 'true');
  window.__INFOGRAPHIC_RENDER_MS__ = performance.now() - start;

  if (bossNavEl) {
    renderBossNav(
      bossNavEl,
      BOSSES,
      built.boss.id,
      (nextId) => activateBoss(nextId, { pushHistory: true }),
      warmBossById
    );
  }

  const nextTitle = `${built.boss.name} - Hyjal Summit 20-Man Guide`;
  const nextBossId = built.boss.id;
  queueMicrotask(() => {
    document.title = nextTitle;
    if (pushHistory) {
      updateBossQueryParam(nextBossId, { replace: false });
    } else if (replaceHistory) {
      updateBossQueryParam(nextBossId, { replace: true });
    }
  });
}

window.addEventListener('popstate', () => {
  const requested = resolveRequestedBoss();
  activateBoss(requested.id, { pushHistory: false });
});

window.addEventListener('hashchange', () => {
  activateBoss(resolveRequestedBoss().id, { pushHistory: false });
});

function scheduleIdlePrewarm() {
  const queue = BOSSES.filter((b) => !panelCache.has(b.id));
  let idx = 0;
  const step = () => {
    const end = Math.min(idx + 3, queue.length);
    for (; idx < end; idx++) {
      warmBossPanelOnly(queue[idx].id);
    }
    if (idx < queue.length) {
      setTimeout(step, 8);
    } else {
      window.__PREWARM_DONE__ = true;
    }
  };
  if (queue.length > 0) {
    setTimeout(step, 0);
  } else {
    window.__PREWARM_DONE__ = true;
  }
}

activateBoss(resolveRequestedBoss().id, { pushHistory: false });

if (document.readyState === 'complete') {
  setTimeout(scheduleIdlePrewarm, 80);
} else {
  window.addEventListener('load', () => setTimeout(scheduleIdlePrewarm, 80), { once: true });
}
