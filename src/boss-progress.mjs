export const HYJAL_CRITERIA_MAP = {
  230812: 'bandalar', 230813: 'ancient-of-decay', 230814: 'time-lost-battalion', 230815: 'sylvestris',
  230816: 'old-gloomlurker', 230817: 'gharalis', 230818: 'kathris', 230819: 'anara',
  230820: 'elder-minderel', 230821: 'tracker-stillwind', 230822: 'council-of-thorns', 230823: 'nythus', 230824: 'the-wild-king',
};
export const HYJAL_WINGS = ['Gatekeeper', 'North: Undergrove', 'East: Labyrinth', 'South: Peaks', 'Finale'];
export const HYJAL_BOSS_META = [
  { id: 'bandalar', order: 1, name: 'Bandalar, Summit Guardian', shortName: 'Bandalar', wing: 'Gatekeeper', criteriaId: 230812 },
  { id: 'old-gloomlurker', order: 2, name: 'Old Gloomlurker', shortName: 'Gloomlurker', wing: 'North: Undergrove', criteriaId: 230816 },
  { id: 'gharalis', order: 3, name: 'Gharalis the Abyssal', shortName: 'Gharalis', wing: 'North: Undergrove', criteriaId: 230817 },
  { id: 'kathris', order: 4, name: 'Kathris the Haunted', shortName: 'Kathris', wing: 'North: Undergrove', criteriaId: 230818 },
  { id: 'ancient-of-decay', order: 5, name: 'Ancient of Decay', shortName: 'Ancient of Decay', wing: 'East: Labyrinth', criteriaId: 230813 },
  { id: 'time-lost-battalion', order: 6, name: 'Time-Lost Battalion', shortName: 'Time-Lost', wing: 'East: Labyrinth', criteriaId: 230814 },
  { id: 'sylvestris', order: 7, name: 'Sylvestris Dusksong', shortName: 'Sylvestris', wing: 'East: Labyrinth', criteriaId: 230815 },
  { id: 'anara', order: 8, name: 'Anara Chillwind', shortName: 'Anara', wing: 'South: Peaks', criteriaId: 230819 },
  { id: 'elder-minderel', order: 9, name: 'Elder Minderel', shortName: 'Minderel', wing: 'South: Peaks', criteriaId: 230820 },
  { id: 'tracker-stillwind', order: 10, name: 'Tracker Stillwind', shortName: 'Stillwind', wing: 'South: Peaks', criteriaId: 230821 },
  { id: 'council-of-thorns', order: 11, name: 'Council of Thorns', shortName: 'Council', wing: 'Finale', criteriaId: 230822 },
  { id: 'nythus', order: 12, name: 'Nythus the Dreambound', shortName: 'Nythus', wing: 'Finale', criteriaId: 230823 },
  { id: 'the-wild-king', order: 13, name: 'The Wild King (Valdrus Blackthorne)', shortName: 'Wild King', wing: 'Finale', criteriaId: 230824 },
];
const HYJAL_ACHIEVEMENT_ID = 62034, BARROW_ACHIEVEMENT_ID = 62035, BARROW_TOTAL = 8;
const DEFAULT_KILL_TIMES = { bandalar: '3:56', 'old-gloomlurker': '6:52' };
const PROGRESS_KEYS = ['quantity', 'value', 'kills', 'count', 'max_quantity', 'maxQuantity', 'max', 'required_quantity', 'is_completed', 'completed', 'isCompleted', 'completed_timestamp'];
const WING_LABELS = { Gatekeeper: 'Gatekeeper', 'North: Undergrove': 'Undergrove', 'East: Labyrinth': 'Labyrinth', 'South: Peaks': 'Peaks', Finale: 'Finale' };
const WING_WINDOWS = { Gatekeeper: 'Cleared (Wk 1)', 'North: Undergrove': 'Next Reset (Wk 1-2)', 'East: Labyrinth': 'Projected Wk 2-3', 'South: Peaks': 'Projected Wk 3-4', Finale: 'Projected Wk 4-5' };
function isObj(value) { return value !== null && typeof value === 'object'; }
function finiteNum(value) {
  if (value === null || value === undefined || typeof value === 'boolean' || typeof value === 'object') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}
function clampInt(value, min, max) {
  const num = finiteNum(value); if (num === null) return min;
  return Math.min(max, Math.max(min, Math.floor(num)));
}
function firstFinite(obj, keys) {
  for (const key of keys) {
    const num = finiteNum(obj[key]); if (num !== null) return num;
  }
  return null;
}
function hasAnyField(obj, keys) { return keys.some((key) => key in obj); }
function explicitDone(entry) {
  if (!isObj(entry)) return false;
  if (entry.is_completed === true || entry.completed === true || entry.isCompleted === true) return true;
  const ts = finiteNum(entry.completed_timestamp);
  return ts !== null && ts > 0;
}
function criterionId(entry) {
  let raw = entry.id; if (isObj(raw)) raw = raw.id;
  const num = finiteNum(raw);
  if (num !== null) return num;
  return firstFinite(entry, ['criteria_id', 'criterion_id']);
}
function parseCriterion(entry) {
  if (!isObj(entry)) return null;
  const critId = criterionId(entry); if (critId === null) return null;
  const raw = firstFinite(entry, ['quantity', 'kills', 'count', 'value']);
  const max = firstFinite(entry, ['max_quantity', 'maxQuantity', 'max', 'required_quantity']);
  let kills = raw === null ? 0 : Math.max(0, Math.floor(raw)); let killed = explicitDone(entry);
  const threshold = max === null ? 1 : max;
  if (raw !== null) killed = killed || kills >= threshold;
  else if (killed) kills = 1;
  if (!hasAnyField(entry, PROGRESS_KEYS)) { killed = true; kills = 1; }
  return { critId, kills, killed };
}
function childListFromCriteria(crit) {
  if (Array.isArray(crit)) return crit;
  if (!isObj(crit)) return [];
  const lists = [crit.child_criteria, crit.childCriteria, crit.criteria];
  for (const list of lists) if (Array.isArray(list)) return list;
  return [];
}
function childList(ach) {
  if (!isObj(ach)) return [];
  const fromCrit = childListFromCriteria(ach.criteria); if (fromCrit.length > 0) return fromCrit;
  const lists = [ach.child_criteria, ach.childCriteria];
  for (const list of lists) if (Array.isArray(list)) return list;
  return fromCrit;
}
function achievementList(payload) {
  const unwrapped = payload?.data?.achievements || payload?.achievements || (Array.isArray(payload) ? payload : []);
  if (Array.isArray(unwrapped)) return unwrapped;
  if (isObj(unwrapped)) return Object.values(unwrapped);
  if (isObj(payload) && ('id' in payload || 'achievement_id' in payload || 'achievementId' in payload)) return [payload];
  return [];
}
function achievementId(ach) {
  if (!isObj(ach)) return null;
  let raw = ach.id; if (isObj(raw)) raw = raw.id;
  const num = finiteNum(raw);
  if (num !== null) return num;
  return firstFinite(ach, ['achievement_id', 'achievementId']);
}
function findAchievement(list, id) {
  for (const ach of list) if (achievementId(ach) === id) return ach;
  return null;
}
function achievementDone(ach) {
  if (!isObj(ach)) return false;
  return explicitDone(ach) || (isObj(ach.criteria) && explicitDone(ach.criteria)); }
function emptyBosses() {
  const bosses = {}; for (const meta of HYJAL_BOSS_META) bosses[meta.id] = { killed: false, kills: 0 };
  return bosses;
}
function extractHyjal(ach) {
  const bosses = emptyBosses();
  if (!isObj(ach)) return { clearedCount: 0, total: 13, bosses };
  const children = childList(ach);
  for (const entry of children) {
    const parsed = parseCriterion(entry); if (parsed === null) continue;
    const bossId = HYJAL_CRITERIA_MAP[parsed.critId]; if (!bossId) continue;
    bosses[bossId].kills = Math.max(bosses[bossId].kills, parsed.kills);
    bosses[bossId].killed = bosses[bossId].killed || parsed.killed;
  }
  let clearedCount = Object.values(bosses).filter((b) => b.killed).length;
  if (children.length === 0 && achievementDone(ach)) {
    for (const meta of HYJAL_BOSS_META) bosses[meta.id] = { killed: true, kills: 1 };
    clearedCount = 13;
  }
  return { clearedCount, total: 13, bosses };
}
function parentQuantity(ach) {
  const fromCrit = isObj(ach.criteria) ? finiteNum(ach.criteria.quantity) : null;
  const raw = fromCrit === null ? finiteNum(ach.quantity) : fromCrit;
  return raw === null ? 0 : clampInt(raw, 0, BARROW_TOTAL);
}
function extractBarrow(ach) {
  if (!isObj(ach)) return { clearedCount: 0, total: BARROW_TOTAL };
  const children = childList(ach);
  if (children.length > 0) {
    const seen = new Set();
    let clearedCount = 0;
    for (const entry of children) {
      const parsed = parseCriterion(entry); if (parsed === null) continue;
      if (seen.has(parsed.critId)) continue; seen.add(parsed.critId);
      if (parsed.killed) clearedCount += 1;
    }
    return { clearedCount: Math.min(BARROW_TOTAL, clearedCount), total: BARROW_TOTAL };
  }
  if (achievementDone(ach)) return { clearedCount: BARROW_TOTAL, total: BARROW_TOTAL };
  return { clearedCount: parentQuantity(ach), total: BARROW_TOTAL };
}
export function extractPlayerBossKills(achievementsPayload) {
  const list = achievementList(achievementsPayload);
  return {
    hyjal: extractHyjal(findAchievement(list, HYJAL_ACHIEVEMENT_ID)),
    barrowDeeps: extractBarrow(findAchievement(list, BARROW_ACHIEVEMENT_ID)),
  };
}
function bossMapFor(player) {
  if (!isObj(player)) return null;
  if (isObj(player.hyjal)) return isObj(player.hyjal.bosses) ? player.hyjal.bosses : player.hyjal;
  if (isObj(player.bosses)) return player.bosses;
  if (isObj(player.bossKills)) return bossMapFor(player.bossKills);
  return null;
}
function hasAchPayload(player) {
  if (Array.isArray(player)) return true;
  if (!isObj(player)) return false;
  if ('achievements' in player || 'criteria' in player || 'child_criteria' in player) return true;
  return Boolean(player?.data?.achievements);
}
function barrowCountFor(player, extracted) {
  if (extracted !== null) return extracted.barrowDeeps.clearedCount;
  if (!isObj(player)) return 0;
  if (isObj(player.bossKills)) return barrowCountFor(player.bossKills, null);
  for (const key of ['barrowDeeps', 'barrow', 'barrow_deeps']) {
    if (isObj(player[key])) return clampInt(firstFinite(player[key], ['clearedCount', 'cleared', 'count']), 0, BARROW_TOTAL);
  }
  return 0;
}
function normalizePlayer(player) {
  let extracted = null; let bosses = bossMapFor(player);
  if (bosses === null && hasAchPayload(player)) {
    extracted = extractPlayerBossKills(player); bosses = extracted.hyjal.bosses;
  }
  if (bosses === null) bosses = {};
  return { bosses, barrowCleared: barrowCountFor(player, extracted) };
}
function killsOfEntry(raw) {
  if (raw === true) return 1;
  if (typeof raw === 'number') return clampInt(raw, 0, 1000000);
  if (!isObj(raw)) return 0;
  const num = firstFinite(raw, ['kills', 'quantity', 'count', 'value']);
  if (num !== null) return clampInt(num, 0, 1000000);
  if (raw.killed === true || raw.is_completed === true) return 1;
  return 0;
}
function killedOfEntry(raw, kills) {
  if (raw === true) return true;
  const obj = isObj(raw);
  if (obj && raw.killed === false) return false;
  if (obj && raw.is_completed === true) return true;
  return kills > 0;
}
function aggregateBoss(meta, normalized, threshold) {
  let raiderCount = 0;
  let maxKills = 0;
  for (const player of normalized) {
    const raw = player.bosses[meta.id]; const kills = killsOfEntry(raw);
    if (killedOfEntry(raw, kills)) raiderCount += 1;
    if (kills > maxKills) maxKills = kills;
  }
  return { ...meta, cleared: raiderCount > 0 && raiderCount >= threshold, raiderCount, maxKills };
}
function assignStatusList(bosses) {
  let unclearedIndex = 0;
  return bosses.map((boss) => {
    if (boss.cleared) return 'cleared';
    const index = unclearedIndex;
    unclearedIndex += 1;
    if (index === 0) return 'next';
    if (index <= 2) return 'projected';
    if (index <= 5) return 'soon';
    return 'upcoming';
  });
}
function pillFor(wingBosses, cleared) {
  if (wingBosses.length > 0 && cleared === wingBosses.length) return 'is-cleared';
  if (wingBosses.some((b) => b.status === 'next')) return 'is-next';
  if (wingBosses.some((b) => b.status === 'projected')) return 'is-projected';
  if (wingBosses.some((b) => b.status === 'soon')) return 'is-soon';
  return 'is-upcoming';
}
function windowFor(wing, wingBosses, cleared) {
  if (wingBosses.length > 0 && cleared === wingBosses.length) return wing === 'Gatekeeper' ? 'Cleared (Wk 1)' : 'Cleared';
  if (wingBosses.some((b) => b.status === 'next')) return wing === 'North: Undergrove' ? 'Next Reset (Wk 1-2)' : 'Next Reset';
  return WING_WINDOWS[wing] || 'Projected';
}
function buildWings(bosses) {
  return HYJAL_WINGS.map((wing) => {
    const wingBosses = bosses.filter((b) => b.wing === wing);
    const cleared = wingBosses.filter((b) => b.cleared).length;
    const projCount = wingBosses.filter((b) => b.status === 'next' || b.status === 'projected').length;
    return {
      key: wing, label: WING_LABELS[wing] || wing, cleared, total: wingBosses.length,
      ratio: `${cleared}/${wingBosses.length}`,
      clearedPct: wingBosses.length === 0 ? 0 : Math.round((cleared / wingBosses.length) * 100),
      projCount, pillClass: pillFor(wingBosses, cleared), window: windowFor(wing, wingBosses, cleared),
    };
  });
}
function buildLegend(bosses) {
  const defs = [['seg-cleared', 'Cleared'], ['seg-next', 'Next Target'], ['seg-projected', 'Next Reset Goal'], ['seg-soon', 'Projected Wk 2-3'], ['seg-upcoming', 'Remaining']];
  return defs.map(([cls, label]) => {
    const status = cls.slice(4);
    const count = bosses.filter((b) => b.status === status).length;
    return { cls, label: `${label} (${count})` };
  });
}
function guildBarrow(normalized, threshold) {
  const counts = normalized.map((p) => p.barrowCleared).sort((a, b) => b - a);
  const raiderCount = counts.filter((c) => c > 0).length;
  const effective = Math.max(1, threshold);
  if (counts.length < effective) return { clearedCount: 0, total: BARROW_TOTAL, raiderCount };
  return { clearedCount: clampInt(counts[effective - 1], 0, BARROW_TOTAL), total: BARROW_TOTAL, raiderCount };
}
function resolveKillTimes(opts) {
  if (opts.loggedKillTimes === undefined) return DEFAULT_KILL_TIMES;
  return isObj(opts.loggedKillTimes) ? opts.loggedKillTimes : {};
}
function playersList(players) {
  if (Array.isArray(players)) return players;
  if (isObj(players)) return [players];
  return [];
}
function resolveThresholds(opts) {
  const explicitMin = finiteNum(opts.minRaiders);
  const explicitBarrow = finiteNum(opts.barrowDeepsMinRaiders);
  const minRaiders = Math.floor(explicitMin === null ? 10 : explicitMin);
  let barrowDeepsMinRaiders = 5;
  if (explicitBarrow !== null) barrowDeepsMinRaiders = Math.floor(explicitBarrow);
  else if (explicitMin !== null) barrowDeepsMinRaiders = minRaiders;
  return { minRaiders, barrowDeepsMinRaiders };
}
export function computeGuildProgression(players, options = {}) {
  const opts = isObj(options) ? options : {};
  const { minRaiders, barrowDeepsMinRaiders } = resolveThresholds(opts);
  const killTimes = resolveKillTimes(opts);
  const normalized = playersList(players).map(normalizePlayer);
  const ordered = [...HYJAL_BOSS_META].sort((a, b) => a.order - b.order);
  const aggregated = ordered.map((meta) => aggregateBoss(meta, normalized, minRaiders));
  const statuses = assignStatusList(aggregated);
  const bosses = {};
  aggregated.forEach((boss, index) => {
    boss.status = statuses[index];
    const killTime = killTimes[boss.id];
    bosses[boss.id] = {
      id: boss.id, name: boss.name, shortName: boss.shortName, wing: boss.wing, order: boss.order,
      cleared: boss.cleared, raiderCount: boss.raiderCount, maxKills: boss.maxKills,
      killTime: typeof killTime === 'string' ? killTime : null, status: boss.status,
    };
  });
  const clearedBosses = aggregated.filter((b) => b.cleared);
  const nextBoss = aggregated.find((b) => b.status === 'next') || null;
  return {
    hyjal: {
      minRaiders,
      clearedCount: clearedBosses.length, total: 13,
      clearedPct: Math.round((clearedBosses.length / 13) * 100),
      clearedBossIds: clearedBosses.map((b) => b.id),
      nextBossId: nextBoss === null ? null : nextBoss.id,
      nextBossName: nextBoss === null ? null : nextBoss.name,
      bosses, wings: buildWings(aggregated), legend: buildLegend(aggregated),
    },
    barrowDeeps: { ...guildBarrow(normalized, barrowDeepsMinRaiders), barrowDeepsMinRaiders },
  };
}
