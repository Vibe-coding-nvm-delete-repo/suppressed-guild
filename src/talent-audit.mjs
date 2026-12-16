/** Talent extraction and meta-build audit: parses Blizzard-style specialization payloads into detailed spec groups, resolves canonical meta spec keys, and compares a player's active talents against a meta build by normalized name. */
const KNOWN_CLASSES = new Set(['warrior', 'paladin', 'hunter', 'rogue', 'priest', 'shaman', 'mage', 'warlock', 'druid']);
const TREE_KEY_ALIASES = new Map([['shadow magic', 'shadow'], ['elemental combat', 'elemental']]);
const DEFAULT_TREES = {
  druid: ['Balance', 'Feral Combat', 'Restoration'], hunter: ['Beast Mastery', 'Marksmanship', 'Survival'], mage: ['Arcane', 'Fire', 'Frost'],
  paladin: ['Holy', 'Protection', 'Retribution'], priest: ['Discipline', 'Holy', 'Shadow Magic'], rogue: ['Assassination', 'Combat', 'Subtlety'], shaman: ['Elemental Combat', 'Enhancement', 'Restoration'], warlock: ['Affliction', 'Demonology', 'Destruction'], warrior: ['Arms', 'Fury', 'Protection'] };
export function normalizeTalentName(name) {
  if (typeof name !== 'string') return '';
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}
function asName(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed || null;
}
function pickField(obj, keys) {
  if (!obj || typeof obj !== 'object') return undefined;
  for (const key of keys) {
    if (obj[key] !== undefined) return obj[key];
  }
  return undefined;
}
function toRank(value) {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
}
function talentIdOf(talent) {
  const nestedId = pickField(pickField(talent, ['talent']), ['id']);
  if (nestedId !== undefined) return nestedId;
  const direct = pickField(talent, ['id', 'talent_id', 'talentId']);
  return direct === undefined ? null : direct;
}
function talentNameOf(talent) {
  const nested = asName(pickField(pickField(talent, ['talent']), ['name']));
  return nested || asName(pickField(talent, ['name', 'talent_name', 'talentName']));
}
function rankOf(talent) {
  return toRank(pickField(talent, ['talent_rank', 'rank', 'points_spent', 'points']));
}
function parseTalent(talent) {
  if (!talent || typeof talent !== 'object') return null;
  const name = talentNameOf(talent);
  if (!name) return null;
  const directDesc = pickField(talent, ['description']);
  const nestedDesc = asName(pickField(pickField(talent, ['talent']), ['description']));
  const description = typeof directDesc === 'string' ? directDesc : (asName(pickField(directDesc, ['display_string'])) || nestedDesc);
  return { id: talentIdOf(talent), name, rank: rankOf(talent), description };
}
function parseRawTree(rawSpec) {
  const nestedName = asName(pickField(pickField(rawSpec, ['specialization']), ['name']));
  const name = nestedName || asName(pickField(rawSpec, ['name', 'tree', 'tree_name']));
  if (!name) return null;
  const rawTalents = pickField(rawSpec, ['talents']);
  const talents = (Array.isArray(rawTalents) ? rawTalents : []).map(parseTalent).filter(Boolean);
  const spent = pickField(rawSpec, ['spent_points', 'points_spent', 'points']);
  const points = spent !== undefined ? toRank(spent) : talents.reduce((sum, t) => sum + t.rank, 0);
  return { name, points, talents };
}
function pointsOf(tree) {
  const spent = pickField(tree, ['points', 'spent_points', 'points_spent']);
  if (spent !== undefined) return toRank(spent);
  const talents = pickField(tree, ['talents']);
  return Array.isArray(talents) ? talents.reduce((sum, t) => sum + rankOf(t), 0) : 0;
}
function primaryTreeOf(trees) {
  let best = null;
  let bestPoints = 0;
  for (const tree of trees) {
    const points = pointsOf(tree);
    if (points > bestPoints) {
      best = tree;
      bestPoints = points;
    }
  }
  return best ? asName(pickField(best, ['name', 'tree'])) : null;
}
function orderTrees(parsedTrees, canonicalTrees) {
  const canonical = (Array.isArray(canonicalTrees) ? canonicalTrees : []).filter((n) => typeof n === 'string' && n.trim());
  const byKey = new Map(parsedTrees.map((tree) => [normalizeTalentName(tree.name), tree]));
  const ordered = [];
  for (const name of canonical) {
    const key = normalizeTalentName(name);
    ordered.push(byKey.get(key) || { name: name.trim(), points: 0, talents: [] });
    byKey.delete(key);
  }
  for (const tree of byKey.values()) ordered.push(tree);
  return ordered;
}
function groupsOf(payload) {
  const candidates = [pickField(payload, ['data']), pickField(payload, ['specializations']), payload];
  for (const candidate of candidates) {
    const groups = pickField(candidate, ['specialization_groups']);
    if (Array.isArray(groups)) return groups;
  }
  return null;
}
function parseGroup(rawGroup, canonicalTrees) {
  const rawSpecs = pickField(rawGroup, ['specializations']);
  const parsed = (Array.isArray(rawSpecs) ? rawSpecs : []).map(parseRawTree).filter(Boolean);
  const trees = orderTrees(parsed, canonicalTrees);
  const totalPoints = trees.reduce((sum, tree) => sum + tree.points, 0);
  return { active: Boolean(pickField(rawGroup, ['is_active', 'active'])), trees, primaryTree: primaryTreeOf(trees), split: trees.map((tree) => tree.points).join('/'), totalPoints };
}
export function extractDetailedSpecializations(specPayload, className, canonicalTrees) {
  const rawGroups = groupsOf(specPayload);
  if (!rawGroups || rawGroups.length === 0) return null;
  const fallback = DEFAULT_TREES[normalizeTalentName(className)] || [];
  const canonical = Array.isArray(canonicalTrees) && canonicalTrees.length > 0 ? canonicalTrees : fallback;
  const valid = rawGroups.filter((group) => group && typeof group === 'object');
  if (valid.length === 0) return null;
  return valid.map((group) => parseGroup(group, canonical));
}
function groupTrees(group) {
  if (Array.isArray(group)) return group;
  const trees = pickField(group, ['trees', 'specializations']);
  return Array.isArray(trees) ? trees : [];
}
function groupPrimaryTree(group) {
  if (!group || typeof group !== 'object') return null;
  const declared = asName(pickField(group, ['primaryTree', 'primary_tree']));
  if (declared) return declared;
  const trees = groupTrees(group);
  return trees.length > 0 ? primaryTreeOf(trees) : null;
}
export function resolveMetaSpecKey(className, activeSpecGroup, roleHint) {
  const classNorm = normalizeTalentName(className);
  const classSlug = classNorm ? classNorm.replace(/ /g, '-') : null;
  if (!classSlug || !KNOWN_CLASSES.has(classSlug)) return null;
  const treeName = groupPrimaryTree(activeSpecGroup);
  if (!treeName) return null;
  const treeKey = normalizeTalentName(treeName);
  if (classSlug === 'druid' && treeKey === 'feral combat') {
    return normalizeTalentName(roleHint).includes('tank') ? 'druid:feral-tank' : 'druid:feral-dps';
  }
  return `${classSlug}:${TREE_KEY_ALIASES.get(treeKey) || treeKey.replace(/ /g, '-')}`;
}
function normalizePlayerGroups(player) {
  const raw = pickField(player, ['talents']) || pickField(pickField(player, ['armory']), ['talents']);
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const first = raw[0];
  const firstIsTree = Boolean(first && typeof first === 'object' && !Array.isArray(first.trees) && first.name);
  return firstIsTree ? [{ active: true, trees: raw }] : raw.filter((g) => g && typeof g === 'object');
}
function activeGroupOf(groups) {
  for (const group of groups) {
    if (Boolean(pickField(group, ['active', 'is_active']))) return group;
  }
  return groups.length > 0 ? groups[0] : null;
}
function classNameOf(player) {
  const direct = asName(pickField(player, ['className', 'class_name', 'characterClass', 'class']));
  if (direct && normalizeTalentName(direct) !== 'unknown') return direct;
  return asName(pickField(pickField(player, ['armory']), ['className', 'class_name', 'characterClass', 'class']));
}
function roleHintOf(player) {
  const direct = asName(pickField(player, ['roleHint', 'role_hint', 'role']));
  if (direct) return direct;
  const logRoles = pickField(player, ['logRoles', 'log_roles']);
  if (!Array.isArray(logRoles)) return null;
  for (const role of logRoles) {
    if (normalizeTalentName(role) === 'tank') return 'tank';
  }
  return null;
}
function resolveSpecKeyFor(player, className, activeGroup, roleHint) {
  const hinted = asName(pickField(player, ['specKey', 'spec_key', 'metaSpecKey']));
  if (hinted) return hinted;
  if (activeGroup) return resolveMetaSpecKey(className, activeGroup, roleHint);
  const hintTree = asName(pickField(player, ['primaryTree', 'primary_tree']));
  return hintTree ? resolveMetaSpecKey(className, { primaryTree: hintTree }, roleHint) : null;
}
function collectTreeTalents(tree, entries) {
  const talents = pickField(tree, ['talents']);
  if (!Array.isArray(talents)) return;
  const treeName = asName(pickField(tree, ['name', 'tree', 'tree_name']));
  for (const talent of talents) {
    const name = talentNameOf(talent);
    if (name) entries.push({ name, rank: rankOf(talent), tree: treeName });
  }
}
function metaTalentEntries(meta) {
  const entries = [];
  if (Array.isArray(meta)) {
    for (const talent of meta) collectTreeTalents({ name: null, talents: [talent] }, entries);
    return entries;
  }
  const trees = pickField(meta, ['trees', 'specializations']);
  if (Array.isArray(trees)) {
    for (const tree of trees) collectTreeTalents(tree, entries);
  }
  const flat = pickField(meta, ['talents', 'talentList', 'build']);
  if (Array.isArray(flat)) collectTreeTalents({ name: null, talents: flat }, entries);
  return entries;
}
function dedupeMetaEntries(entries) {
  const byKey = new Map();
  for (const entry of entries) {
    const key = normalizeTalentName(entry.name);
    if (!key) continue;
    const existing = byKey.get(key);
    if (!existing || entry.rank > existing.rank || (entry.rank === existing.rank && !existing.tree && entry.tree)) {
      byKey.set(key, entry);
    }
  }
  return [...byKey.values()];
}
function metaTreePoints(metaTree, entries) {
  if (!metaTree || typeof metaTree !== 'object') return 0;
  const treeName = asName(metaTree.name);
  const inTree = entries.reduce((sum, entry) => sum + (entry.tree === treeName ? entry.rank : 0), 0);
  if (inTree > 0) return inTree;
  const spent = pickField(metaTree, ['points', 'spent_points', 'points_spent']);
  return spent !== undefined ? toRank(spent) : 0;
}
function summarizeMeta(meta, entries) {
  const declaredSplit = asName(pickField(meta, ['split']));
  const rawTrees = Array.isArray(meta) ? [] : pickField(meta, ['trees', 'specializations']);
  const trees = Array.isArray(rawTrees) ? rawTrees : [];
  const treePoints = trees.map((tree) => metaTreePoints(tree, entries));
  const entryTotal = entries.reduce((sum, entry) => sum + entry.rank, 0);
  let primaryTree = null;
  let bestPoints = 0;
  trees.forEach((tree, index) => {
    if (treePoints[index] > bestPoints) {
      bestPoints = treePoints[index];
      primaryTree = asName(pickField(tree, ['name', 'tree']));
    }
  });
  const treeTotal = treePoints.reduce((sum, points) => sum + points, 0);
  return { totalPoints: entries.length > 0 ? entryTotal : treeTotal, split: declaredSplit || treePoints.join('/'), primaryTree };
}
function buildPlayerTalentMap(activeGroup) {
  const map = new Map();
  for (const tree of groupTrees(activeGroup)) {
    const talents = pickField(tree, ['talents']);
    if (!Array.isArray(talents)) continue;
    const treeName = asName(pickField(tree, ['name']));
    for (const talent of talents) {
      const name = talentNameOf(talent);
      if (name) map.set(normalizeTalentName(name), { name, rank: rankOf(talent), tree: treeName });
    }
  }
  return map;
}
function isCriticalMissing(playerRank, metaEntry, metaPrimaryTree) {
  if (playerRank !== 0) return false;
  if (metaEntry.rank >= 3) return true;
  if (metaEntry.rank !== 1 || !metaPrimaryTree) return false;
  return normalizeTalentName(metaEntry.tree) === normalizeTalentName(metaPrimaryTree);
}
function compareByName(a, b) {
  const keyA = normalizeTalentName(a.name);
  const keyB = normalizeTalentName(b.name);
  if (keyA < keyB) return -1;
  return keyA > keyB ? 1 : 0;
}
function compareMissing(a, b) {
  const criticalDiff = (b.critical ? 1 : 0) - (a.critical ? 1 : 0);
  if (criticalDiff !== 0) return criticalDiff;
  if (b.gap !== a.gap) return b.gap - a.gap;
  return compareByName(a, b);
}
function compareTalents(playerMap, metaEntries, metaPrimaryTree) {
  let matchedPoints = 0;
  const missingTalents = [];
  const metaKeys = new Set();
  for (const entry of metaEntries) {
    metaKeys.add(normalizeTalentName(entry.name));
    const playerRank = playerMap.get(normalizeTalentName(entry.name))?.rank ?? 0;
    matchedPoints += Math.min(playerRank, entry.rank);
    if (playerRank < entry.rank) {
      missingTalents.push({ name: entry.name, playerRank, metaRank: entry.rank, gap: entry.rank - playerRank, tree: entry.tree, critical: isCriticalMissing(playerRank, entry, metaPrimaryTree) });
    }
  }
  const extraTalents = [];
  for (const [key, playerTalent] of playerMap) {
    if (!metaKeys.has(key) && playerTalent.rank > 0) {
      extraTalents.push({ name: playerTalent.name, playerRank: playerTalent.rank, metaRank: 0, tree: playerTalent.tree });
    }
  }
  missingTalents.sort(compareMissing);
  extraTalents.sort(compareByName);
  return { matchedPoints, missingTalents, extraTalents };
}
function statusOf(hasMeta, hasActiveGroup, playerTotalPoints, matchPct) {
  if (!hasMeta || !hasActiveGroup || playerTotalPoints === 0) return 'UNVERIFIED';
  if (matchPct >= 90) return 'OPTIMAL';
  if (matchPct >= 75) return 'MINOR_DIFF';
  return 'RESPEC_RECOMMENDED';
}
function groupStats(group) {
  const trees = groupTrees(group);
  const declaredTotal = pickField(group, ['totalPoints', 'total_points']);
  return {
    split: asName(pickField(group, ['split'])) || trees.map((tree) => pointsOf(tree)).join('/'),
    totalPoints: declaredTotal !== undefined ? toRank(declaredTotal) : trees.reduce((sum, t) => sum + pointsOf(t), 0),
  };
}
function offSpecOf(groups, activeGroup) {
  for (const group of groups) {
    if (group !== activeGroup && !Boolean(pickField(group, ['active', 'is_active']))) {
      return { primaryTree: groupPrimaryTree(group), split: groupStats(group).split };
    }
  }
  return null;
}
function metaForKey(metaBuildsMap, specKey) {
  return metaBuildsMap instanceof Map ? metaBuildsMap.get(specKey) : pickField(metaBuildsMap, [specKey]);
}
const NO_GROUP = { active: false, trees: [] };
function metaEntriesAndSummary(meta) {
  if (!meta) return { entries: [], summary: { totalPoints: 0, split: '', primaryTree: null }, rotation: null };
  const entries = dedupeMetaEntries(metaTalentEntries(meta));
  const rotation = pickField(meta, ['rotation']);
  return { entries, summary: summarizeMeta(meta, entries), rotation: rotation === undefined ? null : rotation };
}
function specLabelOf(primaryTree, playerSplit) {
  if (!primaryTree) return 'Unknown';
  return playerSplit ? `${primaryTree} (${playerSplit})` : primaryTree;
}
function metaTextOf(meta, keys) {
  return meta ? asName(pickField(meta, keys)) : null;
}
function buildAuditContext(player, metaBuildsMap) {
  const safePlayer = player && typeof player === 'object' ? player : {};
  const groups = normalizePlayerGroups(safePlayer);
  const activeGroup = activeGroupOf(groups);
  const group = activeGroup || NO_GROUP;
  const specKey = resolveSpecKeyFor(safePlayer, classNameOf(safePlayer), activeGroup, roleHintOf(safePlayer));
  const meta = specKey ? metaForKey(metaBuildsMap, specKey) : undefined;
  const { entries, summary, rotation } = metaEntriesAndSummary(meta);
  const playerMap = buildPlayerTalentMap(group);
  const hasMeta = Boolean(meta) && summary.totalPoints > 0;
  const compared = hasMeta ? compareTalents(playerMap, entries, summary.primaryTree) : { matchedPoints: 0, missingTalents: [], extraTalents: [] };
  const stats = groupStats(group);
  return {
    specKey, summary, playerMap, hasMeta, hasActiveGroup: Boolean(activeGroup), compared, rotation,
    specLabel: specLabelOf(groupPrimaryTree(group), stats.split),
    playerSplit: stats.split, playerTotalPoints: stats.totalPoints,
    metaSplit: meta ? summary.split : '',
    metaLabel: metaTextOf(meta, ['label', 'name', 'title']), metaUrl: metaTextOf(meta, ['url', 'link', 'href']),
    offSpec: offSpecOf(groups, group),
  };
}
export function auditPlayerTalents(player, metaBuildsMap) {
  const ctx = buildAuditContext(player, metaBuildsMap);
  const matchPct = ctx.summary.totalPoints > 0 ? Math.round((ctx.compared.matchedPoints / ctx.summary.totalPoints) * 1000) / 10 : 0;
  return {
    specKey: ctx.specKey, specLabel: ctx.specLabel, playerSplit: ctx.playerSplit, playerTotalPoints: ctx.playerTotalPoints,
    metaSplit: ctx.metaSplit, metaLabel: ctx.metaLabel, metaUrl: ctx.metaUrl,
    matchPct, matchedPoints: ctx.compared.matchedPoints, metaTotalPoints: ctx.summary.totalPoints,
    missingTalents: ctx.compared.missingTalents, extraTalents: ctx.compared.extraTalents,
    status: statusOf(ctx.hasMeta, ctx.hasActiveGroup, ctx.playerTotalPoints, matchPct),
    rotation: ctx.rotation, offSpec: ctx.offSpec,
  };
}
