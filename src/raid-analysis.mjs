const ROLE_ORDER = { DPS: 0, Tank: 1, Healer: 2 };
const MIRROR_PAIRS = [
  { leader: 'Tatertot Surprise', trailer: 'Mana Check' },
  { leader: 'Lodie Thunderbeard', trailer: 'Jug Oathbrew' },
  { leader: 'Mekree Theking', trailer: 'Möjo Sodope' },
];

function num(value) {
  return Number.isFinite(value) ? value : 0;
}

function avgOf(sum, count) {
  return count > 0 ? sum / count : null;
}

export function roleRank(role) {
  return ROLE_ORDER[role] ?? 3;
}

function fightsOf(analysis) {
  return Array.isArray(analysis?.fights) ? analysis.fights : [];
}

function rotationsOf(analysis) {
  return Array.isArray(analysis?.rotations) ? analysis.rotations : [];
}

function rotationMap(analysis) {
  const map = new Map();
  for (const rot of rotationsOf(analysis)) {
    if (rot?.name) map.set(rot.name, rot);
  }
  return map;
}

export function compareByRoleThenDps(a, b) {
  const byRole = roleRank(a.role) - roleRank(b.role);
  if (byRole !== 0) return byRole;
  if (num(b.dps) !== num(a.dps)) return num(b.dps) - num(a.dps);
  return String(a.name || '').localeCompare(String(b.name || ''));
}

function blankAgg(player) {
  return {
    name: player.name,
    className: player.className || '',
    spec: player.spec || '',
    roles: {},
    totalDmg: 0,
    totalSec: 0,
    activeSum: 0,
    activeCount: 0,
    parseSum: 0,
    parseCount: 0,
    cpmSum: 0,
    cpmCount: 0,
    fightsCount: 0,
    kathrisDps: null,
    bandalarDps: null,
    bestFight: null,
    worstFight: null,
  };
}

function fightRef(fight, dps) {
  return { key: fight.key || '', bossId: fight.bossId || '', bossName: fight.bossName || fight.shortName || '', shortName: fight.shortName || '', dps };
}

function noteFightStats(agg, fight, player) {
  const dps = num(player.dps);
  if (!agg.bestFight || dps > agg.bestFight.dps) agg.bestFight = fightRef(fight, dps);
  if (!agg.worstFight || dps < agg.worstFight.dps) agg.worstFight = fightRef(fight, dps);
  if (fight.key === 'kathris-w6') agg.kathrisDps = dps;
  if (fight.key === 'bandalar') agg.bandalarDps = dps;
}

function addPlayerToAgg(agg, fight, player) {
  agg.totalDmg += num(player.totalDmg);
  agg.totalSec += num(fight.durationSec);
  agg.fightsCount += 1;
  if (player.role) agg.roles[player.role] = (agg.roles[player.role] || 0) + 1;
  if (Number.isFinite(player.activePct)) { agg.activeSum += player.activePct; agg.activeCount += 1; }
  if (Number.isFinite(player.parsePct)) { agg.parseSum += player.parsePct; agg.parseCount += 1; }
  if (Number.isFinite(player.cpm)) { agg.cpmSum += player.cpm; agg.cpmCount += 1; }
  noteFightStats(agg, fight, player);
}

function dominantRole(roles) {
  let best = '';
  let bestCount = -1;
  for (const [role, count] of Object.entries(roles)) {
    if (count > bestCount || (count === bestCount && roleRank(role) < roleRank(best))) { best = role; bestCount = count; }
  }
  return best || 'DPS';
}

function finalizeAgg(agg, rotations) {
  const parsePct = avgOf(agg.parseSum, agg.parseCount);
  const roundedParsePct = parsePct === null ? null : Math.round(parsePct);
  return {
    name: agg.name,
    className: agg.className,
    spec: agg.spec,
    role: dominantRole(agg.roles),
    dps: agg.totalSec > 0 ? agg.totalDmg / agg.totalSec : 0,
    totalDmg: agg.totalDmg,
    totalSec: agg.totalSec,
    activePct: avgOf(agg.activeSum, agg.activeCount),
    avgActivePct: avgOf(agg.activeSum, agg.activeCount),
    parsePct: roundedParsePct,
    avgParsePct: roundedParsePct,
    cpm: avgOf(agg.cpmSum, agg.cpmCount),
    avgCpm: avgOf(agg.cpmSum, agg.cpmCount),
    fightsCount: agg.fightsCount,
    kathrisDps: agg.kathrisDps,
    bandalarDps: agg.bandalarDps,
    bestFight: agg.bestFight,
    worstFight: agg.worstFight,
    rotation: rotations.get(agg.name) || null,
  };
}

export function computeOverallPlayerStats(analysis) {
  const rotations = rotationMap(analysis);
  const byName = new Map();
  for (const fight of fightsOf(analysis)) {
    for (const player of Array.isArray(fight?.players) ? fight.players : []) {
      if (!player?.name) continue;
      if (!byName.has(player.name)) byName.set(player.name, blankAgg(player));
      addPlayerToAgg(byName.get(player.name), fight, player);
    }
  }
  const rows = [...byName.values()].map((agg) => finalizeAgg(agg, rotations));
  return rows.sort(compareByRoleThenDps);
}

function normalizeRoleFilter(roleFilter) {
  const raw = typeof roleFilter === 'string' ? roleFilter.trim().toUpperCase() : 'ALL';
  if (raw === '' || raw === 'ALL') return 'ALL';
  if (raw === 'TANK') return 'Tank';
  if (raw === 'HEALER') return 'Healer';
  if (raw === 'DPS') return 'DPS';
  return raw.charAt(0) + raw.slice(1).toLowerCase();
}

function matchesSearch(row, needle) {
  if (!needle) return true;
  const hay = `${row.name || ''} ${row.className || ''} ${row.spec || ''} ${row.role || ''}`.toLowerCase();
  return hay.includes(needle);
}

function applyFilters(rows, roleFilter, search) {
  const role = normalizeRoleFilter(roleFilter);
  const needle = typeof search === 'string' ? search.trim().toLowerCase() : '';
  return rows.filter((row) => (role === 'ALL' || row.role === role) && matchesSearch(row, needle));
}

function fightPlayerRow(player, rotation) {
  return {
    name: player.name,
    className: player.className || '',
    spec: player.spec || '',
    role: player.role || '',
    dps: num(player.dps),
    totalDmg: num(player.totalDmg),
    activePct: Number.isFinite(player.activePct) ? player.activePct : null,
    parsePct: Number.isFinite(player.parsePct) ? player.parsePct : null,
    casts: Number.isFinite(player.casts) ? player.casts : null,
    cpm: Number.isFinite(player.cpm) ? player.cpm : null,
    rotation: rotation || null,
  };
}

export function filterFightPlayers(analysis, fightKey = 'overall', roleFilter = 'ALL', search = '') {
  const key = typeof fightKey === 'string' && fightKey.trim() ? fightKey.trim() : 'overall';
  if (key === 'overall') return applyFilters(computeOverallPlayerStats(analysis), roleFilter, search);
  const fight = fightsOf(analysis).find((f) => f?.key === key);
  if (!fight) return [];
  const rotations = rotationMap(analysis);
  const rows = (Array.isArray(fight.players) ? fight.players : [])
    .filter((p) => p?.name)
    .map((p) => fightPlayerRow(p, rotations.get(p.name)));
  return applyFilters(rows.sort(compareByRoleThenDps), roleFilter, search);
}

function sumRotationGain(analysis) {
  return rotationsOf(analysis).reduce((sum, rot) => sum + num(rot?.estGainDps), 0);
}

function kathrisRaidDps(analysis) {
  const fight = fightsOf(analysis).find((f) => f?.key === 'kathris-w6');
  if (!fight || !Array.isArray(fight.players)) return 0;
  return fight.players.reduce((sum, p) => sum + num(p?.dps), 0);
}

function neededDps(analysis) {
  const wall = analysis?.report?.bestWall;
  if (Number.isFinite(wall?.estNeededRaidDps)) return wall.estNeededRaidDps;
  if (Number.isFinite(wall?.estRemainingDmg) && Number.isFinite(wall?.durationSec) && wall.durationSec > 0) {
    return wall.estRemainingDmg / wall.durationSec;
  }
  return 0;
}

export function computeRaidDpsOpportunity(analysis) {
  const totalEstGainDps = sumRotationGain(analysis);
  const neededRaidDps = neededDps(analysis);
  const wall = analysis?.report?.bestWall;
  return {
    totalEstGainDps,
    highPriorityCount: rotationsOf(analysis).filter((r) => r?.priority === 'HIGH').length,
    neededRaidDps,
    estRemainingDmg: num(wall?.estRemainingDmg),
    kathrisRaidDps: kathrisRaidDps(analysis),
    headroomMultiple: neededRaidDps > 0 ? totalEstGainDps / neededRaidDps : null,
  };
}

function pickText(a, b) {
  return a || b || '';
}

function pickDps(a, b) {
  return Number.isFinite(a) ? a : (b ?? null);
}

function mirrorSide(name, rotations, overallByName) {
  const rot = rotations.get(name) || null;
  const overall = overallByName.get(name) || null;
  return {
    name,
    className: pickText(rot?.className, overall?.className),
    spec: pickText(rot?.spec, overall?.spec),
    kathrisDps: pickDps(rot?.kathrisDps, overall?.kathrisDps),
    bandalarDps: pickDps(rot?.bandalarDps, overall?.bandalarDps),
    overallDps: overall ? overall.dps : null,
    estGainDps: num(rot?.estGainDps),
    priority: rot?.priority || null,
    rotation: rot,
  };
}

export function getMirrorComparisons(analysis) {
  if (!analysis || typeof analysis !== 'object') return [];
  const rotations = rotationMap(analysis);
  const overallByName = new Map(computeOverallPlayerStats(analysis).map((r) => [r.name, r]));
  return MIRROR_PAIRS.map((pair) => {
    const leader = mirrorSide(pair.leader, rotations, overallByName);
    const trailer = mirrorSide(pair.trailer, rotations, overallByName);
    const gap = Number.isFinite(leader.kathrisDps) && Number.isFinite(trailer.kathrisDps) ? leader.kathrisDps - trailer.kathrisDps : null;
    return {
      label: `${leader.spec || trailer.spec} ${leader.className || trailer.className}`.trim(),
      spec: leader.spec || trailer.spec,
      className: leader.className || trailer.className,
      leader,
      trailer,
      leaderName: pair.leader,
      trailerName: pair.trailer,
      leaderDps: leader.kathrisDps,
      trailerDps: trailer.kathrisDps,
      gapDps: gap,
    };
  });
}
