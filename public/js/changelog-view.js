import { escapeHtml, formatDate, formatShortDate } from './dom-helpers.js';
import { renderImprovementsMonitor } from './improvements-view.js';
import { formatRelativeTime } from './notifications.js';

const CATEGORIES = ['ALL', 'enchant', 'milestone', 'boss', 'gear', 'roster', 'talent'];

const CATEGORY_LABELS = { ALL: 'All', enchant: 'Enchants', milestone: 'Milestones', boss: 'Bosses', gear: 'Gear', roster: 'Roster', talent: 'Talents' };

const LABEL_TO_CATEGORY = { all: 'ALL', enchants: 'enchant', milestones: 'milestone', bosses: 'boss', gear: 'gear', roster: 'roster', talents: 'talent' };

function categoryLabel(cat) {
  const label = CATEGORY_LABELS[cat];
  return label === undefined ? cat : label;
}

function normalizeCategoryValue(raw) {
  const mapped = LABEL_TO_CATEGORY[raw.trim().toLowerCase()];
  return mapped === undefined ? raw : mapped;
}

function withArrow(text) {
  return text.replaceAll('->', '\u2192');
}

function getDefaultDoc() {
  return typeof document !== 'undefined' ? document : null;
}

function resolveDoc(state) {
  if (state?.doc) return state.doc;
  return getDefaultDoc();
}

function textVal(v) {
  if (typeof v === 'string') return v;
  return v === null || v === undefined ? '' : String(v);
}

function textOr(v, fallback) {
  return typeof v === 'string' && v !== '' ? v : fallback;
}

function isObj(v) {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function changelogOf(state) {
  const c = state?.changelog ?? state?.changelogData ?? null;
  return isObj(c) ? c : null;
}

function rawFilters(state) {
  if (!isObj(state)) return {};
  return state.changelogFilters || state.changelogFilter || state.filters?.changelog || {};
}

function ensureFilters(state) {
  if (!isObj(state)) return {};
  if (isObj(state.changelogFilters)) return state.changelogFilters;
  if (isObj(state.changelogFilter)) return state.changelogFilter;
  const f = rawFilters(state);
  state.changelogFilters = f;
  return f;
}

function searchText(filters) {
  return textVal(filters.search ?? filters.q ?? filters.query ?? '');
}

function categoryOf(filters) {
  const raw = textVal(filters.category ?? filters.cat ?? 'ALL').trim();
  return raw === '' ? 'ALL' : raw.toUpperCase();
}

function majorOnlyOf(filters) {
  const v = filters.majorOnly ?? filters.major ?? false;
  return v === true || v === 'true';
}

function sourceEvents(changelog) {
  if (Array.isArray(changelog?.events)) return changelog.events;
  if (Array.isArray(changelog?.majorEvents)) return changelog.majorEvents;
  return [];
}

function matchesSearch(e, q) {
  if (q === '') return true;
  const hay = [e?.title, e?.detail, e?.playerName, e?.playerSlug, e?.category].map(textVal).join(' ').toLowerCase();
  return hay.includes(q);
}

function matchesCategory(e, catUpper) {
  if (catUpper === 'ALL') return true;
  return textVal(e?.category).toLowerCase() === catUpper.toLowerCase();
}

function eventMatches(e, ctx) {
  if (!matchesCategory(e, ctx.category)) return false;
  if (ctx.majorOnly && e?.severity !== 'major') return false;
  return matchesSearch(e, ctx.search);
}

function filteredEvents(state) {
  const filters = rawFilters(state);
  const ctx = { search: searchText(filters).trim().toLowerCase(), category: categoryOf(filters), majorOnly: majorOnlyOf(filters) };
  return sourceEvents(changelogOf(state)).filter((e) => eventMatches(e, ctx));
}

function parseMs(v) {
  if (typeof v !== 'string') return null;
  const ms = Date.parse(v);
  return Number.isFinite(ms) ? ms : null;
}

function dayKey(ts) {
  const ms = parseMs(ts);
  if (ms === null) return 'Unknown date';
  const d = new Date(ms);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function dayLabel(ts) {
  const ms = parseMs(ts);
  if (ms === null) return 'Unknown date';
  return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function groupEvents(events) {
  const groups = [];
  for (const e of events) {
    const key = dayKey(e?.timestamp);
    const existing = groups.find((g) => g.key === key);
    if (existing) existing.items.push(e);
    else groups.push({ key, label: dayLabel(e?.timestamp), items: [e] });
  }
  return groups;
}

function routeOf(e) {
  if (typeof e?.route === 'string' && e.route.startsWith('/')) return e.route;
  if (typeof e?.playerSlug === 'string' && e.playerSlug !== '') return `/${e.playerSlug}`;
  return null;
}

function playerChipHtml(e) {
  const slug = textOr(e?.playerSlug, '');
  if (slug === '') return '';
  const name = textOr(e?.playerName, slug);
  return `<a class="cl-player-chip" href="/${encodeURIComponent(slug)}" data-route="/${escapeHtml(slug)}">${escapeHtml(name)}</a>`;
}

function titleHtml(e) {
  const title = escapeHtml(textOr(e?.title, 'Guild update'));
  const route = routeOf(e);
  if (route === null) return title;
  return `<a href="${escapeHtml(route)}" data-route="${escapeHtml(route)}">${title}</a>`;
}

function timeHtml(e) {
  const ts = textOr(e?.timestamp, '');
  const relative = escapeHtml(formatRelativeTime(ts));
  const shortDate = escapeHtml(formatShortDate(ts) || dayLabel(ts));
  return `<time class="cl-time" datetime="${escapeHtml(ts)}" title="${escapeHtml(formatDate(ts))}">${relative}<br>${shortDate}</time>`;
}

function itemHtml(e) {
  const sev = e?.severity === 'major' ? '<span class="cl-sev-pill">Major</span>' : '';
  const detail = withArrow(textOr(e?.detail, ''));
  const detailHtml = detail === '' ? '' : `<p class="cl-item-detail">${escapeHtml(detail)}</p>`;
  return `<article class="cl-item"><div class="cl-item-main"><h4 class="cl-item-title">${titleHtml(e)}</h4>${detailHtml}<div class="cl-item-meta"><span class="cl-cat-badge">${escapeHtml(textOr(e?.category, 'update'))}</span>${sev}${playerChipHtml(e)}</div></div>${timeHtml(e)}</article>`;
}

function timelineHtml(events) {
  if (events.length === 0) return '<div class="cl-empty">No changes match your filters.</div>';
  return groupEvents(events).map((g) => `<div class="cl-day-group"><h3 class="cl-day-label">${escapeHtml(g.label)}</h3><div class="cl-timeline">${g.items.map(itemHtml).join('')}</div></div>`).join('');
}

function pillHtml(cat, activeCat) {
  const isActive = cat.toUpperCase() === activeCat;
  const cls = isActive ? 'cl-cat-pill active' : 'cl-cat-pill';
  return `<button type="button" class="${cls}" data-category="${escapeHtml(cat)}" data-cat="${escapeHtml(cat)}" aria-pressed="${isActive}">${escapeHtml(categoryLabel(cat))}</button>`;
}

function controlsHtml(filters) {
  const activeCat = categoryOf(filters);
  const pills = CATEGORIES.map((c) => pillHtml(c, activeCat)).join('');
  const checked = majorOnlyOf(filters) ? ' checked' : '';
  return `<div class="cl-controls"><div class="search-group"><input id="clSearch" type="search" value="${escapeHtml(searchText(filters))}" placeholder="Search changes, players, enchants..." aria-label="Search changelog"></div><div class="cl-cat-pills" role="group" aria-label="Filter by category">${pills}</div><label class="toggle-chip cl-major-toggle"><input id="clMajorOnly" type="checkbox"${checked}> Major only</label></div>`;
}

function headerHtml(changelog, events) {
  const parts = [];
  const generated = formatDate(changelog?.generatedAt);
  if (changelog?.generatedAt) parts.push(`Updated ${generated}`);
  parts.push(`${events.length} changes`);
  const majorCount = events.filter((e) => e?.severity === 'major').length;
  parts.push(`${majorCount} major`);
  return `<div class="cl-header"><h2 class="cl-title">Guild Changelog</h2><p class="cl-sub">${escapeHtml(parts.join(' · '))}</p></div>`;
}

export function renderChangelogView(state) {
  const changelog = changelogOf(state);
  const events = sourceEvents(changelog);
  const html = `${headerHtml(changelog, events)}${renderImprovementsMonitor(changelog, { showChangelogLink: false })}${controlsHtml(rawFilters(state))}<div id="clTimeline">${timelineHtml(filteredEvents(state))}</div>`;
  const panel = resolveDoc(state)?.getElementById?.('panel-changelog');
  if (panel) {
    try { panel.innerHTML = html; } catch { /* ignore frozen mock panels */ }
  }
  return html;
}

function refreshTimeline(state) {
  const el = resolveDoc(state)?.getElementById?.('clTimeline');
  if (!el) return false;
  try { el.innerHTML = timelineHtml(filteredEvents(state)); } catch { return false; }
  return true;
}

function attrVal(el, name) {
  try {
    const v = el?.getAttribute?.(name);
    return typeof v === 'string' && v !== '' ? v : null;
  } catch {
    return null;
  }
}

function pillCategory(pill) {
  const d = pill?.dataset?.category ?? pill?.dataset?.cat;
  if (typeof d === 'string' && d !== '') return normalizeCategoryValue(d);
  const a = attrVal(pill, 'data-category') ?? attrVal(pill, 'data-cat');
  if (a !== null) return normalizeCategoryValue(a);
  return normalizeCategoryValue(textVal(pill?.textContent).trim());
}

function syncPills(state) {
  const pills = resolveDoc(state)?.querySelectorAll?.('.cl-cat-pill');
  if (!pills || typeof pills.forEach !== 'function') return;
  const activeCat = categoryOf(rawFilters(state));
  pills.forEach((pill) => {
    const isActive = pillCategory(pill).toUpperCase() === activeCat;
    try { pill.classList?.toggle?.('active', isActive); } catch { /* ignore */ }
    try { pill.setAttribute?.('aria-pressed', String(isActive)); } catch { /* ignore */ }
  });
}

function bindSearch(state, doc) {
  const el = doc?.getElementById?.('clSearch');
  if (!el || typeof el.addEventListener !== 'function') return;
  el.addEventListener('input', (ev) => {
    ensureFilters(state).search = textVal(ev?.target?.value);
    refreshTimeline(state);
  });
}

function bindMajor(state, doc) {
  const el = doc?.getElementById?.('clMajorOnly');
  if (!el || typeof el.addEventListener !== 'function') return;
  const handler = (ev) => {
    ensureFilters(state).majorOnly = ev?.target?.checked === true;
    refreshTimeline(state);
  };
  el.addEventListener('change', handler);
  el.addEventListener('input', handler);
}

function bindPills(state, doc) {
  const pills = doc?.querySelectorAll?.('.cl-cat-pill');
  if (!pills || typeof pills.forEach !== 'function') return;
  pills.forEach((pill) => {
    if (!pill || typeof pill.addEventListener !== 'function') return;
    pill.addEventListener('click', () => {
      ensureFilters(state).category = pillCategory(pill);
      syncPills(state);
      refreshTimeline(state);
    });
  });
}

export function wireChangelogEvents(state) {
  const doc = resolveDoc(state);
  bindSearch(state, doc);
  bindMajor(state, doc);
  bindPills(state, doc);
}
