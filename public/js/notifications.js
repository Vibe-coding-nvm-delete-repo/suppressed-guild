function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export const NOTIF_STORAGE_KEY = 'sg-notif-last-seen';

function getDefaultStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function getDefaultDoc() {
  return typeof document !== 'undefined' ? document : null;
}

export function readLastSeen(storage = getDefaultStorage()) {
  if (!storage || typeof storage.getItem !== 'function') return null;
  try {
    const raw = storage.getItem(NOTIF_STORAGE_KEY);
    return raw === null || raw === '' ? null : String(raw);
  } catch {
    return null;
  }
}

export function writeLastSeen(val, storage = getDefaultStorage()) {
  if (!storage || typeof storage.setItem !== 'function') return false;
  try {
    storage.setItem(NOTIF_STORAGE_KEY, String(val ?? ''));
    return true;
  } catch {
    return false;
  }
}

function parseMs(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (v instanceof Date) return v.getTime();
  if (typeof v !== 'string') return null;
  const ms = Date.parse(v);
  return Number.isFinite(ms) ? ms : null;
}

export function formatRelativeTime(iso, nowMs) {
  const ts = parseMs(iso);
  if (ts === null) return '';
  const now = parseMs(nowMs);
  const diff = (now === null ? Date.now() : now) - ts;
  if (diff < 60000) return 'just now';
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function getUnreadEvents(majorEvents, lastSeen) {
  const list = Array.isArray(majorEvents) ? majorEvents : [];
  const lastMs = parseMs(lastSeen);
  if (lastMs !== null) {
    return list.filter((e) => {
      const ts = parseMs(e?.timestamp);
      return ts !== null && ts > lastMs;
    });
  }
  if (typeof lastSeen === 'string' && lastSeen !== '') {
    const idx = list.findIndex((e) => e?.id === lastSeen || e?.timestamp === lastSeen);
    return idx >= 0 ? list.slice(0, idx) : [...list];
  }
  return [...list];
}

function majorEventsOf(changelog) {
  if (Array.isArray(changelog?.majorEvents)) return changelog.majorEvents;
  if (!Array.isArray(changelog?.events)) return [];
  return changelog.events.filter((e) => e?.severity === 'major');
}

function textOr(v, fallback) {
  return typeof v === 'string' && v !== '' ? v : fallback;
}

function withArrow(text) {
  return text.replaceAll('->', '\u2192');
}

function routeOf(e) {
  if (typeof e?.route === 'string' && e.route.startsWith('/')) return e.route;
  if (typeof e?.playerSlug === 'string' && e.playerSlug !== '') return `/${e.playerSlug}`;
  return '/changelog';
}

function unreadKeys(events) {
  const set = new Set();
  for (const e of events) {
    if (typeof e?.id === 'string') set.add(e.id);
    if (typeof e?.timestamp === 'string') set.add(e.timestamp);
  }
  return set;
}

function hasKey(set, v) {
  return typeof v === 'string' && set.has(v);
}

function notifItemHtml(e, unreadSet, nowMs) {
  const route = routeOf(e);
  const unread = hasKey(unreadSet, e?.id) || hasKey(unreadSet, e?.timestamp);
  const cls = unread ? 'sg-notif-item is-unread' : 'sg-notif-item';
  const detail = withArrow(textOr(e?.detail, ''));
  const detailHtml = detail === '' ? '' : `<span class="sg-notif-item-detail">${escapeHtml(detail)}</span>`;
  const time = escapeHtml(formatRelativeTime(e?.timestamp, nowMs));
  return `<a class="${cls}" href="${escapeHtml(route)}" data-route="${escapeHtml(route)}"><span class="sg-notif-dot" aria-hidden="true"></span><span class="sg-notif-body"><span class="sg-notif-item-title">${escapeHtml(textOr(e?.title, 'Guild update'))}</span>${detailHtml}<span class="sg-notif-meta"><span class="sg-notif-cat">${escapeHtml(textOr(e?.category, 'update'))}</span><time class="sg-notif-time">${time}</time></span></span></a>`;
}

function popoverFootHtml(count) {
  const meta = count > 12 ? `<span class="sg-notif-foot-meta">Showing latest 12 of ${count} major updates</span>` : '';
  return `<div class="sg-notif-foot">${meta}<a class="sg-notif-foot-link" href="/changelog" data-route="/changelog">View full Changelog →</a></div>`;
}

function popoverHtml(events, unreadSet, nowMs) {
  const items = events.slice(0, 12).map((e) => notifItemHtml(e, unreadSet, nowMs)).join('');
  const listInner = items === '' ? '<div class="sg-notif-empty">No major updates yet</div>' : items;
  return `<div class="sg-notif-head"><span class="sg-notif-head-title">Major Guild Updates</span><button type="button" id="sgNotifMarkRead" class="sg-notif-mark-read" data-action="mark-read">Mark all read</button></div><div class="sg-notif-list">${listInner}</div>${popoverFootHtml(events.length)}`;
}

function setHidden(el, hidden) { if (!el) return; try { el.hidden = hidden; } catch { /* ignore */ } }
function setText(el, text) { if (!el) return; try { el.textContent = text; } catch { /* ignore */ } }
function setAriaExpanded(btn, expanded) { if (!btn) return; try { btn.setAttribute?.('aria-expanded', expanded ? 'true' : 'false'); } catch { /* ignore */ } }

function renderPopover(popover, events, lastSeen, nowMs) {
  if (!popover) return 0;
  const unread = getUnreadEvents(events, lastSeen);
  try { popover.innerHTML = popoverHtml(events, unreadKeys(unread), nowMs); } catch { /* ignore */ }
  return unread.length;
}

function updateBadge(badge, count) { if (!badge) return; setText(badge, String(count)); setHidden(badge, count === 0); }
function latestSeenValue(events) { const ts = textOr(events[0]?.timestamp, ''); return ts === '' ? new Date().toISOString() : ts; }

function tryMarkBound(el) {
  if (!el) return false;
  try {
    if (!el.dataset) return true;
    if (el.dataset.sgNotifBound === '1') return false;
    el.dataset.sgNotifBound = '1';
    return true;
  } catch {
    return true;
  }
}

function closestOf(target, selector) {
  try { return target?.closest?.(selector) ?? null; } catch { return null; }
}

function attrOf(el, name) {
  try {
    const v = el?.getAttribute?.(name);
    return typeof v === 'string' && v !== '' ? v : null;
  } catch {
    return null;
  }
}

function dataRouteOf(el) {
  const v = el?.dataset?.route;
  return typeof v === 'string' && v !== '' ? v : null;
}

function routeFromTarget(target) {
  const el = closestOf(target, '[data-route]');
  const route = attrOf(el, 'data-route') ?? dataRouteOf(el);
  if (route !== null) return route;
  return dataRouteOf(target);
}

function isMarkReadTarget(target) {
  return closestOf(target, '#sgNotifMarkRead') !== null || closestOf(target, '.sg-notif-mark-read') !== null;
}

function isInside(container, target) {
  if (!container || !target) return false;
  try {
    if (container === target) return true;
    return typeof container.contains === 'function' ? container.contains(target) : false;
  } catch {
    return false;
  }
}

function navigate(route, navigateTo) {
  if (typeof navigateTo !== 'function' || route === null || route === '') return;
  try { navigateTo(route); } catch { /* ignore navigation errors */ }
}

function resolveInitArgs(navigateTo, deps) {
  if (navigateTo && typeof navigateTo === 'object') {
    return { navigateTo: navigateTo.navigateTo ?? navigateTo.navigate ?? null, deps: navigateTo };
  }
  return { navigateTo: navigateTo ?? null, deps: deps ?? {} };
}

function closePopover(ctx) {
  setHidden(ctx.popover, true);
  setAriaExpanded(ctx.btn, false);
}

function openPopover(ctx) {
  const count = renderPopover(ctx.popover, ctx.events, readLastSeen(ctx.storage), Date.now());
  updateBadge(ctx.badge, count);
  setHidden(ctx.popover, false);
  setAriaExpanded(ctx.btn, true);
}

function markAllRead(ctx) {
  const value = latestSeenValue(ctx.events);
  writeLastSeen(value, ctx.storage);
  renderPopover(ctx.popover, ctx.events, value, Date.now());
  updateBadge(ctx.badge, 0);
}

function bindButton(ctx) {
  if (!ctx.btn || typeof ctx.btn.addEventListener !== 'function') return;
  if (!tryMarkBound(ctx.btn)) return;
  ctx.btn.addEventListener('click', () => {
    if (ctx.popover && ctx.popover.hidden) openPopover(ctx);
    else closePopover(ctx);
  });
}

function bindPopover(ctx) {
  if (!ctx.popover || typeof ctx.popover.addEventListener !== 'function') return;
  if (!tryMarkBound(ctx.popover)) return;
  ctx.popover.addEventListener('click', (ev) => {
    if (isMarkReadTarget(ev?.target)) { markAllRead(ctx); return; }
    const route = routeFromTarget(ev?.target);
    if (route === null) return;
    closePopover(ctx);
    navigate(route, ctx.navigateTo);
  });
}

function bindDocument(ctx) {
  if (!ctx.doc || typeof ctx.doc.addEventListener !== 'function') return;
  ctx.doc.addEventListener('click', (ev) => {
    if (!ctx.popover || ctx.popover.hidden) return;
    if (isInside(ctx.popover, ev?.target) || isInside(ctx.btn, ev?.target)) return;
    closePopover(ctx);
  });
  ctx.doc.addEventListener('keydown', (ev) => {
    if (ev?.key === 'Escape') closePopover(ctx);
  });
}

function ensureInitiallyHidden(popover) {
  if (popover && popover.hidden === undefined) setHidden(popover, true);
}

export function initNotifications(changelog, navigateTo, deps) {
  const args = resolveInitArgs(navigateTo, deps);
  const options = args.deps;
  const doc = options.doc !== undefined ? options.doc : getDefaultDoc();
  const storage = options.storage !== undefined ? options.storage : getDefaultStorage();
  const ctx = {
    btn: doc?.getElementById?.('sgNotifBtn') ?? null,
    badge: doc?.getElementById?.('sgNotifBadge') ?? null,
    popover: doc?.getElementById?.('sgNotifPopover') ?? null,
    doc, storage, navigateTo: args.navigateTo, events: majorEventsOf(changelog),
  };
  ensureInitiallyHidden(ctx.popover);
  const unreadCount = renderPopover(ctx.popover, ctx.events, readLastSeen(storage), Date.now());
  updateBadge(ctx.badge, unreadCount);
  bindButton(ctx);
  bindPopover(ctx);
  bindDocument(ctx);
  return unreadCount;
}
