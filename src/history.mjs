import { playerSlug } from './scoring-rules.mjs';
const HOUR_MS = 3600e3;
const EPOCH_ISO = '1970-01-01T00:00:00.000Z';
const SIGNATURE_FIELDS = ['totalPlayers', 'verifiedCount', 'coveredSlots', 'totalSlots', 'coveragePct', 'missingEnchants', 'upgradeableEnchants', 'avgMissingScore', 'cheapDpsLost', 'cheapHpsLost', 'cheapGoldMid', 'bisDpsLost', 'bisHpsLost', 'bisGoldMid', 'hyjalKills', 'barrowKills'];
const COVERAGE_MILESTONES = [50, 60, 70, 80, 90, 100];
const CATEGORY_ORDER = { boss: 0, milestone: 1, roster: 2, enchant: 3, talent: 4, gear: 5 };
const SEVERITY_ORDER = { major: 0, minor: 1 };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MAX_CHANGELOG_EVENTS = 250;
export const MAX_MAJOR_EVENTS = 80;
function isObj(v) { return typeof v === 'object' && v !== null && !Array.isArray(v); }
function numOrNull(v) { return typeof v === 'number' && Number.isFinite(v) ? v : null; }
function strOrNull(v) { return typeof v === 'string' && v !== '' ? v : null; }
function strOr(v, fallback) { const s = strOrNull(v); return s === null ? fallback : s; }
function round1(v) { return Math.round(v * 10) / 10; }
function round2(v) { return Math.round(v * 100) / 100; }
function firstNum(values) {
  for (const v of values) { const n = numOrNull(v); if (n !== null) return n; } return null;
}
function sumField(list, field) {
  let total = null;
  for (const item of list) { const n = numOrNull(item?.[field]); if (n === null) continue; total = total === null ? n : total + n; } return total;
}
function meanField(list, field) {
  let total = 0; let count = 0;
  for (const item of list) { const n = numOrNull(item?.[field]); if (n === null) continue; total += n; count += 1; } return count === 0 ? null : round1(total / count);
}
function anyNull(vals) { return vals.includes(null); }
function parseTs(v) { if (typeof v !== 'string') return null; const ms = Date.parse(v); return Number.isFinite(ms) ? ms : null; }
function isoOf(ms) { return new Date(ms).toISOString(); }
function resolveTimestamp(audit, options) {
  for (const c of [audit.generatedAt, audit.fetchedAt, options?.timestamp]) { const ms = parseTs(c); if (ms !== null) return isoOf(ms); } return null;
}
function tierValue(impact, tier, key) {
  if (!isObj(impact) || !isObj(impact[tier])) return null;
  return numOrNull(impact[tier][key]);
}
function countApplicable(slots) {
  if (!Array.isArray(slots)) return 0;
  let count = 0;
  for (const s of slots) { if (isObj(s) && s.applicable === true) count += 1; }
  return count;
}
function extractEnchants(slots) {
  const out = {};
  if (!Array.isArray(slots)) return out;
  for (const s of slots) {
    if (!isObj(s) || s.applicable !== true) continue;
    const slot = strOrNull(s.slot);
    if (slot === null) continue;
    out[slot] = { status: strOrNull(s.verdict), enchant: strOrNull(s.currentEnchant) };
  }
  return out;
}
function extractPlayer(p) {
  const slug = strOrNull(p.slug); const talent = isObj(p.talentAudit) ? p.talentAudit : null;
  return {
    name: p.name, slug: slug === null ? playerSlug(p.name) : slug,
    className: strOr(p.className, 'Unknown'), role: strOr(p.role, 'UNKNOWN'),
    missingQty: numOrNull(p.missingQty), upgradeQty: numOrNull(p.upgradeQty),
    equippedValidQty: numOrNull(p.equippedValidQty), missingScore: numOrNull(p.missingScore),
    gearscore: numOrNull(p.gearscore), talentStatus: strOrNull(talent?.status),
    enchants: extractEnchants(p.slots),
  };
}
function buildPlayerMap(rawPlayers) {
  const players = {}; let applicableTotal = 0; let verified = 0;
  for (const p of rawPlayers) {
    if (!isObj(p) || strOrNull(p.name) === null) continue;
    const sp = extractPlayer(p);
    players[sp.slug] = sp; applicableTotal += countApplicable(p.slots);
    if (p.status === 'OK') verified += 1;
  }
  return { players, applicableTotal, verified };
}
function coverageOf(covered, total) {
  if (anyNull([covered, total])) return null;
  return total > 0 ? round1((covered / total) * 100) : null;
}
export function extractAuditSnapshot(audit, options = {}) {
  if (!isObj(audit)) return null;
  if (!Array.isArray(audit.players)) return null;
  const timestamp = resolveTimestamp(audit, isObj(options) ? options : {});
  if (timestamp === null) return null;
  const summary = isObj(audit.summary) ? audit.summary : {};
  const impact = isObj(summary.impact) ? summary.impact : null;
  const progression = isObj(audit.progression) ? audit.progression : null;
  const built = buildPlayerMap(audit.players);
  const list = Object.values(built.players);
  const covered = firstNum([summary.totalEquippedValid, sumField(list, 'equippedValidQty')]);
  const totalSlots = firstNum([summary.totalApplicableSlots, built.applicableTotal]);
  const hyjal = isObj(progression?.hyjal) ? progression.hyjal : null;
  const barrow = isObj(progression?.barrowDeeps) ? progression.barrowDeeps : null;
  return {
    timestamp, totalPlayers: firstNum([summary.totalPlayers, list.length]),
    verifiedCount: firstNum([summary.verifiedCount, built.verified]), coveredSlots: covered, totalSlots,
    coveragePct: firstNum([summary.coveragePct, coverageOf(covered, totalSlots)]),
    missingEnchants: firstNum([summary.totalMissingEnchants, sumField(list, 'missingQty')]),
    upgradeableEnchants: firstNum([summary.totalUpgradeableEnchants, sumField(list, 'upgradeQty')]),
    avgMissingScore: firstNum([summary.avgMissingScore, meanField(list, 'missingScore')]),
    cheapDpsLost: tierValue(impact, 'cheap', 'dpsMid'), cheapHpsLost: tierValue(impact, 'cheap', 'hpsMid'), cheapGoldMid: tierValue(impact, 'cheap', 'goldMid'),
    bisDpsLost: tierValue(impact, 'bis', 'dpsMid'), bisHpsLost: tierValue(impact, 'bis', 'hpsMid'), bisGoldMid: tierValue(impact, 'bis', 'goldMid'),
    hyjalKills: numOrNull(hyjal?.clearedCount), barrowKills: numOrNull(barrow?.clearedCount), players: built.players,
  };
}
function enchantsSignature(enchants) {
  return Object.keys(enchants).sort().map((slot) => { const e = isObj(enchants[slot]) ? enchants[slot] : {}; return `${slot}=${String(e.status)}:${String(e.enchant)}`; }).join(';');
}
function playerSignature(p) {
  const enchants = isObj(p?.enchants) ? p.enchants : {};
  return `${String(p?.missingQty)}/${String(p?.upgradeQty)}:${enchantsSignature(enchants)}`;
}
function playersSignature(players) {
  return Object.keys(players).sort().map((slug) => `${slug}:${playerSignature(players[slug])}`).join(';');
}
function snapshotSignature(s) {
  const head = SIGNATURE_FIELDS.map((f) => `${f}=${String(s[f])}`).join(',');
  return `${head}|${playersSignature(isObj(s.players) ? s.players : {})}`;
}
function validSnapshots(list) { return Array.isArray(list) ? list.filter((s) => isObj(s) && parseTs(s.timestamp) !== null) : []; }
function compareSnapshots(a, b) {
  const diff = parseTs(a.timestamp) - parseTs(b.timestamp);
  return diff !== 0 ? diff : snapshotSignature(a).localeCompare(snapshotSignature(b));
}
function sortSnapshots(list) { return [...list].sort(compareSnapshots); }
function capSnapshots(sorted, maxSnapshots) { return maxSnapshots === 0 ? [] : sorted.slice(-maxSnapshots); }
function predecessorIndex(sorted, tsMs) {
  let idx = -1;
  for (let i = 0; i < sorted.length; i += 1) { if (parseTs(sorted[i].timestamp) <= tsMs) idx = i; } return idx;
}
export function appendSnapshot(history, snapshot, options = {}) {
  const opts = isObj(options) ? options : {};
  const minH = numOrNull(opts.minIntervalHours); const minMs = (minH === null ? 6 : minH) * HOUR_MS;
  const maxRaw = numOrNull(opts.maxSnapshots); const maxSnapshots = maxRaw === null ? 180 : Math.max(0, Math.floor(maxRaw));
  const sorted = sortSnapshots(validSnapshots(history));
  if (!isObj(snapshot)) return capSnapshots(sorted, maxSnapshots);
  const snapMs = parseTs(snapshot.timestamp);
  if (snapMs === null) return capSnapshots(sorted, maxSnapshots);
  const predIdx = predecessorIndex(sorted, snapMs);
  if (predIdx >= 0 && parseTs(sorted[predIdx].timestamp) === snapMs) { const r = [...sorted]; r[predIdx] = snapshot; return capSnapshots(sortSnapshots(r), maxSnapshots); }
  if (predIdx >= 0) {
    const pred = sorted[predIdx];
    if (snapMs - parseTs(pred.timestamp) < minMs && snapshotSignature(pred) === snapshotSignature(snapshot)) return capSnapshots(sorted, maxSnapshots);
  }
  return capSnapshots(sortSnapshots([...sorted, snapshot]), maxSnapshots);
}
function windowBandHours(windowHours) {
  if (windowHours === 24) return [12, 48]; if (windowHours === 168) return [120, 240];
  return [windowHours * 0.5, windowHours * 2];
}
function shortUtcDate(ms) {
  const d = new Date(ms);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}
function formatSpan(hours) {
  if (hours < 1) return `${Math.round(hours * 60)}m span`;
  return hours < 48 ? `${Math.round(hours)}h span` : `${Math.round(hours / 24)}d span`;
}
function baselineLabelOf(baselineMs, spanHours, isExact) {
  const span = formatSpan(spanHours);
  const date = shortUtcDate(baselineMs);
  return isExact ? `${span} · vs ${date}` : `Since first sync (${span} · ${date})`;
}
function emptyDelta(windowHours, label) {
  return {
    windowHours, baselineAt: null, latestAt: null, isExactWindow: false, baselineLabel: label, actualSpanHours: null,
    baselineCoveragePct: null, latestCoveragePct: null, baselineMissing: null, latestMissing: null,
    baselineAvgScore: null, latestAvgScore: null, baselineDpsLost: null, latestDpsLost: null,
    baselineHpsLost: null, latestHpsLost: null, baselineGoldMid: null, latestGoldMid: null,
    coveragePctDelta: null, missingEnchantsDelta: null, upgradeableDelta: null, avgMissingScoreDelta: null,
    dpsRecovered: null, hpsRecovered: null, goldSaved: null, hyjalKillsDelta: null, barrowKillsDelta: null, topImprovers: [], regressions: [],
  };
}
function deltaBetween(latest, baseline, key) {
  const l = numOrNull(latest[key]); const b = numOrNull(baseline[key]);
  return anyNull([l, b]) ? null : round1(l - b);
}
function recoveredValue(baselineVal, latestVal) {
  const b = numOrNull(baselineVal); const l = numOrNull(latestVal);
  return anyNull([b, l]) ? null : round2(b - l);
}
function playerQty(p) {
  const m = numOrNull(p?.missingQty); const u = numOrNull(p?.upgradeQty);
  return anyNull([m, u]) ? null : m + u;
}
function scoreDrop(bP, lP) {
  const b = numOrNull(bP.missingScore); const l = numOrNull(lP.missingScore);
  return anyNull([b, l]) ? 0 : round1(b - l);
}
function sharedPlayerRows(baseline, latest) {
  const bPlayers = isObj(baseline.players) ? baseline.players : {};
  const lPlayers = isObj(latest.players) ? latest.players : {};
  const rows = [];
  for (const slug of Object.keys(lPlayers).sort()) {
    const b = bPlayers[slug]; const l = lPlayers[slug];
    if (!isObj(b) || !isObj(l)) continue;
    rows.push({ slug, name: strOr(l.name, slug), baseline: b, latest: l });
  }
  return rows;
}
function improverEntry(row) {
  const bq = playerQty(row.baseline); const lq = playerQty(row.latest);
  if (anyNull([bq, lq])) return null;
  const fixed = bq - lq; const drop = scoreDrop(row.baseline, row.latest);
  return fixed <= 0 && drop <= 0 ? null : { slug: row.slug, name: row.name, enchantsFixed: fixed, missingScoreDrop: drop };
}
function compareImprovers(a, b) {
  if (b.enchantsFixed !== a.enchantsFixed) return b.enchantsFixed - a.enchantsFixed;
  return b.missingScoreDrop !== a.missingScoreDrop ? b.missingScoreDrop - a.missingScoreDrop : a.name.localeCompare(b.name);
}
function topImproversOf(rows) { return rows.map(improverEntry).filter((e) => e !== null).sort(compareImprovers).slice(0, 5); }
function regressionEntry(row) {
  const b = numOrNull(row.baseline.missingQty); const l = numOrNull(row.latest.missingQty);
  if (anyNull([b, l])) return null;
  const increase = l - b;
  return increase > 0 ? { slug: row.slug, name: row.name, missingEnchantsIncrease: increase } : null;
}
function compareRegressions(a, b) {
  return b.missingEnchantsIncrease !== a.missingEnchantsIncrease ? b.missingEnchantsIncrease - a.missingEnchantsIncrease : a.name.localeCompare(b.name);
}
function regressionsOf(rows) { return rows.map(regressionEntry).filter((e) => e !== null).sort(compareRegressions); }
function pickBaseline(sorted, windowHours) {
  const latest = sorted[sorted.length - 1]; const latestMs = parseTs(latest.timestamp);
  const band = windowBandHours(windowHours);
  const loMs = latestMs - band[1] * HOUR_MS; const hiMs = latestMs - band[0] * HOUR_MS;
  const targetMs = latestMs - windowHours * HOUR_MS;
  let best = null; let bestDist = null; let earliest = null;
  for (const s of sorted) {
    const ts = parseTs(s.timestamp);
    if (ts >= latestMs) continue;
    if (earliest === null) earliest = s;
    if (ts < loMs) continue;
    if (ts > hiMs) continue;
    const dist = Math.abs(ts - targetMs);
    if (best === null || dist < bestDist) { best = s; bestDist = dist; }
  }
  if (best !== null) return { latest, baseline: best, isExact: true };
  return { latest, baseline: earliest === null ? latest : earliest, isExact: false };
}
export function computeWindowDelta(snapshots, windowHours, nowIso) {
  const wRaw = numOrNull(windowHours);
  const w = wRaw === null ? 24 : wRaw;
  const sorted = sortSnapshots(validSnapshots(snapshots));
  if (sorted.length === 0) return emptyDelta(w, 'No history yet');
  if (sorted.length === 1) { const d = emptyDelta(w, 'First sync only'); d.latestAt = sorted[0].timestamp; return d; }
  const pick = pickBaseline(sorted, w);
  const rows = sharedPlayerRows(pick.baseline, pick.latest);
  const elapsed = parseTs(pick.latest.timestamp) - parseTs(pick.baseline.timestamp);
  const actualSpanHours = round1(elapsed / HOUR_MS);
  const label = baselineLabelOf(parseTs(pick.baseline.timestamp), actualSpanHours, pick.isExact);
  return {
    windowHours: w, baselineAt: pick.baseline.timestamp, latestAt: pick.latest.timestamp, isExactWindow: pick.isExact, baselineLabel: label, actualSpanHours,
    baselineCoveragePct: numOrNull(pick.baseline.coveragePct), latestCoveragePct: numOrNull(pick.latest.coveragePct),
    baselineMissing: numOrNull(pick.baseline.missingEnchants), latestMissing: numOrNull(pick.latest.missingEnchants),
    baselineAvgScore: numOrNull(pick.baseline.avgMissingScore), latestAvgScore: numOrNull(pick.latest.avgMissingScore),
    baselineDpsLost: numOrNull(pick.baseline.cheapDpsLost), latestDpsLost: numOrNull(pick.latest.cheapDpsLost),
    baselineHpsLost: numOrNull(pick.baseline.cheapHpsLost), latestHpsLost: numOrNull(pick.latest.cheapHpsLost),
    baselineGoldMid: numOrNull(pick.baseline.cheapGoldMid), latestGoldMid: numOrNull(pick.latest.cheapGoldMid),
    coveragePctDelta: deltaBetween(pick.latest, pick.baseline, 'coveragePct'),
    missingEnchantsDelta: deltaBetween(pick.latest, pick.baseline, 'missingEnchants'),
    upgradeableDelta: deltaBetween(pick.latest, pick.baseline, 'upgradeableEnchants'),
    avgMissingScoreDelta: deltaBetween(pick.latest, pick.baseline, 'avgMissingScore'),
    dpsRecovered: recoveredValue(pick.baseline.cheapDpsLost, pick.latest.cheapDpsLost),
    hpsRecovered: recoveredValue(pick.baseline.cheapHpsLost, pick.latest.cheapHpsLost),
    goldSaved: recoveredValue(pick.baseline.cheapGoldMid, pick.latest.cheapGoldMid),
    hyjalKillsDelta: deltaBetween(pick.latest, pick.baseline, 'hyjalKills'), barrowKillsDelta: deltaBetween(pick.latest, pick.baseline, 'barrowKills'),
    topImprovers: topImproversOf(rows), regressions: regressionsOf(rows),
  };
}
function deltaPair(baselineVal, latestVal) {
  const b = numOrNull(baselineVal); const l = numOrNull(latestVal);
  return anyNull([b, l]) ? null : l - b;
}
function makeEvent(next, severity, category, title, detail, player, delta) {
  const slug = player === null ? null : strOrNull(player.slug);
  const name = player === null ? null : strOr(player.name, slug === null ? '' : slug);
  return {
    id: [next.timestamp, severity, category, slug === null ? 'raid' : slug, title].join('|'),
    timestamp: next.timestamp, severity, category, title, detail,
    playerName: name, playerSlug: slug, route: slug === null ? '/changelog' : `/${slug}`, delta: numOrNull(delta),
  };
}
function bossEvents(prev, next, events) {
  const raids = [{ key: 'hyjalKills', label: 'Hyjal' }, { key: 'barrowKills', label: 'Barrow Deeps' }];
  for (const raid of raids) {
    const d = deltaPair(prev[raid.key], next[raid.key]);
    if (d === null || d <= 0) continue;
    events.push(makeEvent(next, 'major', 'boss', `${raid.label} boss cleared (+${d})`, `Guild ${raid.label} clears ${prev[raid.key]} -> ${next[raid.key]}`, null, d));
  }
}
function crossedMilestone(b, l, m) { return b < m && m <= l; }
function coverageMilestoneEvents(prev, next, events) {
  const b = numOrNull(prev.coveragePct); const l = numOrNull(next.coveragePct);
  if (anyNull([b, l])) return;
  for (const m of COVERAGE_MILESTONES) { if (!crossedMilestone(b, l, m)) continue; events.push(makeEvent(next, 'major', 'milestone', `Raid coverage reached ${m}%`, `Coverage ${b}% -> ${l}%`, null, l - b)); }
}
function raidEnchantsFixed(prev, next) {
  const vals = [prev.missingEnchants, prev.upgradeableEnchants, next.missingEnchants, next.upgradeableEnchants].map(numOrNull);
  return anyNull(vals) ? null : vals[0] + vals[1] - vals[2] - vals[3];
}
function milestoneEvents(prev, next, events) {
  coverageMilestoneEvents(prev, next, events);
  const covDelta = deltaPair(prev.coveragePct, next.coveragePct);
  if (covDelta !== null && covDelta >= 3) events.push(makeEvent(next, 'major', 'milestone', `Raid coverage jumped +${round1(covDelta)}%`, `Coverage ${prev.coveragePct}% -> ${next.coveragePct}%`, null, round1(covDelta)));
  const fixed = raidEnchantsFixed(prev, next);
  if (fixed !== null && fixed >= 5) events.push(makeEvent(next, 'major', 'milestone', `Raid fixed ${fixed} enchants in one sync`, 'Raid-wide enchant fixes in one sync', null, fixed));
}
function playersOf(s) { return isObj(s.players) ? s.players : {}; }
function rosterEvents(prev, next, events) {
  const prevPlayers = playersOf(prev); const nextPlayers = playersOf(next);
  for (const slug of Object.keys(prevPlayers).sort()) {
    if (nextPlayers[slug] !== undefined) continue;
    const p = prevPlayers[slug];
    if (!isObj(p)) continue;
    events.push(makeEvent(next, 'major', 'roster', `${strOr(p.name, slug)} left the roster`, 'Player left the roster', p, null));
  }
  for (const slug of Object.keys(nextPlayers).sort()) {
    if (prevPlayers[slug] !== undefined) continue;
    const p = nextPlayers[slug];
    if (!isObj(p)) continue;
    events.push(makeEvent(next, 'major', 'roster', `${strOr(p.name, slug)} joined the roster`, 'Player joined the roster', p, null));
  }
}
function slotChangeKind(prevE, nextE) {
  if (prevE.status === nextE.status && prevE.enchant === nextE.enchant) return null;
  if (nextE.status === 'OK' && prevE.status === 'UPGRADEABLE') return 'upgraded';
  if (nextE.status === 'OK') return 'fixed';
  if (prevE.status === 'OK') return 'removed';
  return 'upgraded';
}
function slotTitle(name, slot, kind) {
  return kind === 'fixed' ? `${name} ${slot} enchanted` : (kind === 'removed' ? `${name} ${slot} enchant removed` : `${name} ${slot} enchant upgraded`);
}
function slotDetail(slot, prevE, nextE, kind) {
  if (kind === 'fixed') return `${slot}: ${strOr(nextE.enchant, 'enchant equipped')}`;
  return kind === 'removed' ? `${slot}: ${strOr(prevE.enchant, 'enchant')} removed` : `${slot}: ${strOr(prevE.enchant, 'previous enchant')} -> ${strOr(nextE.enchant, 'new enchant')}`;
}
function slotEventFor(prevP, nextP, slot, next) {
  const prevE = isObj(prevP.enchants?.[slot]) ? prevP.enchants[slot] : {}; const nextE = isObj(nextP.enchants?.[slot]) ? nextP.enchants[slot] : {};
  const kind = slotChangeKind(prevE, nextE);
  if (kind === null) return null;
  const name = strOr(nextP.name, strOr(nextP.slug, 'Player'));
  return makeEvent(next, 'minor', 'enchant', slotTitle(name, slot, kind), slotDetail(slot, prevE, nextE, kind), nextP, null);
}
function slotEvents(prevP, nextP, next, events) {
  const prevEnchants = isObj(prevP.enchants) ? prevP.enchants : {};
  const nextEnchants = isObj(nextP.enchants) ? nextP.enchants : {};
  const slots = [...new Set([...Object.keys(prevEnchants), ...Object.keys(nextEnchants)])].sort();
  for (const slot of slots) { const ev = slotEventFor(prevP, nextP, slot, next); if (ev !== null) events.push(ev); }
}
function playerFixed(prevP, nextP) {
  const pq = playerQty(prevP); const nq = playerQty(nextP);
  return anyNull([pq, nq]) ? null : pq - nq;
}
function reachedFull(prevP, nextP) {
  const pq = playerQty(prevP);
  return playerQty(nextP) === 0 && pq !== null && pq > 0;
}
function gearEvent(prevP, nextP, next, events, name) {
  const d = deltaPair(prevP.gearscore, nextP.gearscore);
  if (d === null) return;
  if (d >= 20) { events.push(makeEvent(next, 'major', 'gear', `${name} gearscore +${d}`, `Gearscore ${prevP.gearscore} -> ${nextP.gearscore}`, nextP, d)); return; }
  if (d >= 5) events.push(makeEvent(next, 'minor', 'gear', `${name} gearscore +${d}`, `Gearscore ${prevP.gearscore} -> ${nextP.gearscore}`, nextP, d));
}
function perPlayerEvents(prevP, nextP, next, events) {
  const name = strOr(nextP.name, strOr(nextP.slug, 'Player')); const fixed = playerFixed(prevP, nextP);
  const full = reachedFull(prevP, nextP);
  if (full) events.push(makeEvent(next, 'major', 'milestone', `${name} is now 100% enchanted`, 'All applicable slots enchanted', nextP, fixed));
  if (fixed !== null && fixed >= 2) events.push(makeEvent(next, 'major', 'enchant', `${name} fixed ${fixed} enchants`, 'Enchants fixed in one sync', nextP, fixed));
  const suppressSlots = full || (fixed !== null && fixed >= 2);
  if (!suppressSlots) slotEvents(prevP, nextP, next, events);
  if (nextP.talentStatus === 'OPTIMAL' && prevP.talentStatus !== 'OPTIMAL') events.push(makeEvent(next, 'major', 'talent', `${name} talents are now OPTIMAL`, 'Talent audit upgraded to OPTIMAL', nextP, null));
  gearEvent(prevP, nextP, next, events, name);
}
function sharedPlayerEvents(prev, next, events) {
  const prevPlayers = playersOf(prev); const nextPlayers = playersOf(next);
  for (const slug of Object.keys(nextPlayers).sort()) {
    const prevP = prevPlayers[slug]; const nextP = nextPlayers[slug];
    if (!isObj(prevP) || !isObj(nextP)) continue;
    perPlayerEvents(prevP, nextP, next, events);
  }
}
function compareEvents(a, b) {
  const sa = SEVERITY_ORDER[a.severity]; const sb = SEVERITY_ORDER[b.severity]; const ca = CATEGORY_ORDER[a.category]; const cb = CATEGORY_ORDER[b.category];
  if (sa !== sb) return sa - sb;
  if (ca !== cb) return ca - cb;
  const bySlug = String(a.playerSlug || '').localeCompare(String(b.playerSlug || ''));
  if (bySlug !== 0) return bySlug;
  return a.title.localeCompare(b.title);
}
function compareEventsNewest(a, b) {
  const diff = parseTs(b.timestamp) - parseTs(a.timestamp);
  return diff !== 0 ? diff : compareEvents(a, b);
}
export function diffSnapshots(prev, next) {
  if (!isObj(prev) || !isObj(next)) return [];
  if (parseTs(prev.timestamp) === null) return [];
  if (parseTs(next.timestamp) === null) return [];
  const events = [];
  bossEvents(prev, next, events); milestoneEvents(prev, next, events);
  rosterEvents(prev, next, events); sharedPlayerEvents(prev, next, events);
  events.sort(compareEvents); return events;
}
function firstTimestamp(sorted) { return sorted.length === 0 ? null : sorted[0].timestamp; }
function lastTimestamp(sorted) { return sorted.length === 0 ? null : sorted[sorted.length - 1].timestamp; }
function resolveCap(value, fallback) {
  const n = numOrNull(value);
  return n === null ? fallback : Math.max(0, Math.floor(n));
}
function payloadOptions(nowIso, options) {
  if (isObj(nowIso) && !isObj(options)) return { nowIso: null, maxEvents: resolveCap(nowIso.maxEvents, MAX_CHANGELOG_EVENTS), maxMajorEvents: resolveCap(nowIso.maxMajorEvents, MAX_MAJOR_EVENTS) };
  const opts = isObj(options) ? options : {};
  return { nowIso, maxEvents: resolveCap(opts.maxEvents, MAX_CHANGELOG_EVENTS), maxMajorEvents: resolveCap(opts.maxMajorEvents, MAX_MAJOR_EVENTS) };
}
export function buildChangelogPayload(snapshots, nowIso, options) {
  const opts = payloadOptions(nowIso, options);
  const sorted = sortSnapshots(validSnapshots(snapshots)); const events = [];
  for (let i = 1; i < sorted.length; i += 1) events.push(...diffSnapshots(sorted[i - 1], sorted[i]));
  events.sort(compareEventsNewest); const latestAt = lastTimestamp(sorted); const genMs = parseTs(opts.nowIso);
  const generatedAt = genMs !== null ? isoOf(genMs) : (latestAt === null ? EPOCH_ISO : latestAt);
  const majorEvents = events.filter((e) => e.severity === 'major');
  return {
    generatedAt, snapshotCount: sorted.length, earliestAt: firstTimestamp(sorted), latestAt,
    dayOverDay: computeWindowDelta(sorted, 24, generatedAt), weekOverWeek: computeWindowDelta(sorted, 168, generatedAt),
    totalEventCount: events.length, totalMajorCount: majorEvents.length,
    majorEvents: majorEvents.slice(0, opts.maxMajorEvents), events: events.slice(0, opts.maxEvents),
  };
}
