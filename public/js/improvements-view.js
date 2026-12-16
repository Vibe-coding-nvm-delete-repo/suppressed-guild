import { escapeHtml } from './dom-helpers.js';

function num(v) {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function textOr(v, fallback) {
  return typeof v === 'string' && v !== '' ? v : fallback;
}

function fmt(v, kind) {
  if (v === null) return '—';
  if (kind === 'pct') return `${v.toFixed(1)}%`;
  if (kind === 'gold') return `${Math.round(v).toLocaleString('en-US')}g`;
  if (kind === 'score') return v.toFixed(1);
  return `${Math.round(v).toLocaleString('en-US')}`;
}

function signedFromRecovered(delta, key) {
  const r = num(delta?.[key]);
  return r === null ? null : -r;
}

function pairFor(delta, baseKey, latestKey, signedDelta) {
  let b = num(delta?.[baseKey]);
  let l = num(delta?.[latestKey]);
  const d = num(signedDelta);
  if (b === null && l !== null && d !== null) b = l - d;
  if (l === null && b !== null && d !== null) l = b + d;
  return [b, l];
}

function effectiveDelta(pair, explicit) {
  const e = num(explicit);
  if (e !== null) return e;
  if (pair[0] === null || pair[1] === null) return null;
  return pair[1] - pair[0];
}

function recoveredFromPair(pair, explicit) {
  const e = num(explicit);
  if (e !== null) return e;
  if (pair[0] === null || pair[1] === null) return null;
  return pair[0] - pair[1];
}

function deltaKind(value, invert) {
  if (value === null || value === 0) return 'is-flat';
  const good = invert ? value < 0 : value > 0;
  return good ? 'is-good' : 'is-bad';
}

function formatSigned(value, decimals, suffix) {
  if (value === null) return '—';
  if (value === 0) return `0${suffix}`;
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}${suffix}`;
}

function deltaPill(value, invert, decimals, suffix) {
  if (value === null) return '<span class="imp-delta is-flat">—</span>';
  const kind = deltaKind(value, invert);
  return `<span class="imp-delta ${kind}">${escapeHtml(formatSigned(value, decimals, suffix))}</span>`;
}

function formatGoldDelta(rounded) {
  if (rounded > 0) return `${rounded}g saved`;
  if (rounded < 0) return `+${Math.abs(rounded)}g`;
  return '0g';
}

function goldDeltaPill(value) {
  if (value === null) return '<span class="imp-delta is-flat">—</span>';
  const rounded = Math.round(value);
  const kind = deltaKind(rounded, false);
  return `<span class="imp-delta ${kind}">${escapeHtml(formatGoldDelta(rounded))}</span>`;
}

function formatDpsDelta(rounded) {
  if (rounded > 0) return `+${rounded} DPS`;
  if (rounded < 0) return `${rounded} DPS`;
  return '0 DPS';
}

function dpsDeltaPill(value) {
  if (value === null) return '<span class="imp-delta is-flat">—</span>';
  const rounded = Math.round(value);
  const kind = deltaKind(rounded, false);
  return `<span class="imp-delta ${kind}">${escapeHtml(formatDpsDelta(rounded))}</span>`;
}

function metricTile(label, pair, kind, pillValue, invert, decimals, suffix, pillFormatter) {
  const values = `${escapeHtml(fmt(pair[0], kind))} \u2192 ${escapeHtml(fmt(pair[1], kind))}`;
  const pill = typeof pillFormatter === 'function' ? pillFormatter(pillValue) : deltaPill(pillValue, invert, decimals, suffix);
  return `<div class="imp-metric"><span class="imp-metric-label">${escapeHtml(label)}</span><div class="imp-metric-values">${values}</div>${pill}</div>`;
}

function hasBaseline(delta) {
  if (!delta || typeof delta !== 'object') return false;
  if (typeof delta.baselineAt === 'string' && delta.baselineAt !== '') return true;
  return num(delta.baselineCoveragePct) !== null || num(delta.baselineDpsLost) !== null;
}

function improverChip(p) {
  const slug = textOr(p?.slug, '');
  if (slug === '') return '';
  const name = textOr(p?.name, slug);
  const fixed = num(p?.enchantsFixed);
  const count = fixed === null ? '' : `<span class="imp-chip-count">+${escapeHtml(String(fixed))}</span>`;
  return `<a class="imp-chip" href="/${encodeURIComponent(slug)}" data-route="/${escapeHtml(slug)}">${escapeHtml(name)} ${count}</a>`;
}

function improversHtml(delta) {
  const list = Array.isArray(delta?.topImprovers) ? delta.topImprovers : [];
  const chips = list.map(improverChip).join('');
  const inner = chips === '' ? '<span class="imp-none">No top improvers in this window yet</span>' : `<div class="imp-improvers-row">${chips}</div>`;
  return `<div class="imp-improvers"><span class="imp-improvers-label">Top improvers</span>${inner}</div>`;
}

function recoveredLine(delta, dpsPair, goldPair) {
  const parts = [];
  const dps = recoveredFromPair(dpsPair, delta?.dpsRecovered);
  const hps = num(delta?.hpsRecovered);
  const gold = recoveredFromPair(goldPair, delta?.goldSaved);
  if (dps !== null) parts.push(`${formatSigned(dps, 0, '')} DPS recovered`);
  if (hps !== null) parts.push(`${formatSigned(hps, 0, '')} eHPS recovered`);
  if (gold !== null) parts.push(`${formatSigned(gold, 0, 'g')} saved`);
  if (parts.length === 0) return '';
  return `<p class="imp-recovered">${escapeHtml(parts.join(' · '))}</p>`;
}

function avgScoreText(delta) {
  const pair = pairFor(delta, 'baselineAvgScore', 'latestAvgScore', delta?.avgMissingScoreDelta);
  if (pair[0] === null || pair[1] === null) return '';
  return `Avg score ${fmt(pair[0], 'score')} \u2192 ${fmt(pair[1], 'score')}`;
}

function metricsGridHtml(delta) {
  const covPair = pairFor(delta, 'baselineCoveragePct', 'latestCoveragePct', delta?.coveragePctDelta);
  const missPair = pairFor(delta, 'baselineMissing', 'latestMissing', delta?.missingEnchantsDelta);
  const dpsPair = pairFor(delta, 'baselineDpsLost', 'latestDpsLost', signedFromRecovered(delta, 'dpsRecovered'));
  const goldPair = pairFor(delta, 'baselineGoldMid', 'latestGoldMid', signedFromRecovered(delta, 'goldSaved'));
  const covTile = metricTile('Coverage', covPair, 'pct', effectiveDelta(covPair, delta?.coveragePctDelta), false, 1, ' pts');
  const missTile = metricTile('Missing enchants', missPair, 'int', effectiveDelta(missPair, delta?.missingEnchantsDelta), true, 0, '');
  const dpsTile = metricTile('DPS lost', dpsPair, 'int', recoveredFromPair(dpsPair, delta?.dpsRecovered), false, 0, ' DPS', dpsDeltaPill);
  const goldTile = metricTile('Gold to fix (mid)', goldPair, 'gold', recoveredFromPair(goldPair, delta?.goldSaved), false, 0, 'g', goldDeltaPill);
  const avg = avgScoreText(delta);
  const avgLine = avg === '' ? '' : `<p class="imp-recovered">${escapeHtml(avg)}</p>`;
  return `<div class="imp-metrics-grid">${covTile}${missTile}${dpsTile}${goldTile}</div>${recoveredLine(delta, dpsPair, goldPair)}${avgLine}`;
}

function coldCardBody() {
  const dash = metricTile('Coverage', [null, null], 'pct', null, false, 1, ' pts');
  return `<p class="imp-cold-note">Monitoring ready — no baseline yet. Improvements will appear here after the next sync.</p><div style="height:10px"></div><div class="imp-metrics-grid">${dash}</div>`;
}

function cardHtml(title, badgeText, delta) {
  const ready = hasBaseline(delta);
  const sub = ready ? textOr(delta?.baselineLabel, 'Baseline recorded') : 'Waiting for a baseline snapshot';
  const body = ready ? metricsGridHtml(delta) : coldCardBody();
  return `<article class="imp-card"><div class="imp-card-head"><div><h3 class="imp-card-title">${escapeHtml(title)}</h3><p class="imp-card-sub">${escapeHtml(sub)}</p></div><span class="imp-window-badge">${escapeHtml(badgeText)}</span></div>${body}${improversHtml(delta)}</article>`;
}

export function renderImprovementsMonitor(changelog, { showChangelogLink = true, compact = false } = {}) {
  const day = changelog?.dayOverDay;
  const week = changelog?.weekOverWeek;
  const dayCard = cardHtml('Last 24 Hours · Day over Day', '24h', day);
  const weekCard = cardHtml('Last 7 Days · Week over Week', '7d', week);
  const cls = compact ? 'imp-monitor is-compact' : 'imp-monitor';
  const link = showChangelogLink ? '<div class="imp-foot"><a class="imp-changelog-link" href="/changelog" data-route="/changelog">View full Changelog →</a></div>' : '';
  return `<section class="${cls}" aria-label="Guild improvements"><div class="imp-grid">${dayCard}${weekCard}</div>${link}</section>`;
}
