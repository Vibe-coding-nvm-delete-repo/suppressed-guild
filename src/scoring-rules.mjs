import { ROLES, ROLE_LABELS, classifyEnchant } from './catalog.mjs';

export { classifyEnchant };

export const BASE_SLOT_WEIGHTS = {
  CHEST: 7,
  LEGS: 7,
  HANDS: 6,
  FEET: 6,
  WRIST: 5,
  NECK: 5,
};

export const SPEC_MISMATCH_HINTS = {
  'Fällën Lëäf': 'Balance in raid log, logged out Feral 9/33/9 (no Balance dual-spec active)',
};

export const CLASS_COLORS = {
  Warrior: '#7C2D12',
  Paladin: '#BE185D',
  Hunter: '#15803D',
  Rogue: '#A16207',
  Priest: '#334155',
  Shaman: '#1D4ED8',
  Mage: '#0369A1',
  Warlock: '#6D28D9',
  Druid: '#C2410C',
};

/**
 * Deterministic URL-safe slug for a player name (NFD accent-folding + lowercase + hyphenation).
 */
export function playerSlug(name) {
  if (typeof name !== 'string') return '';
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function normalizeArmoryUrl(url, { region = 'us', name = '', slug = '' } = {}) {
  if (typeof url === 'string' && url.trim()) {
    const trimmed = url.trim();
    if (trimmed.startsWith('https://foreverarmoury.com/')) return trimmed;
    return trimmed.replace('/character/forever/', '/c/forever/');
  }
  const resolvedSlug = slug || (name ? name.trim().toLowerCase().replace(/\s+/g, '-') : '');
  if (!resolvedSlug) return null;
  const safeRegion = encodeURIComponent(region || 'us');
  return `https://foreverarmoury.com/armoury?q=${encodeURIComponent(resolvedSlug)}&region=${safeRegion}`;
}

export function toIsoOrNull(val) {
  if (val === null || val === undefined || val === '') return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function pickPrimaryTree(trees) {
  const pointsStr = trees.map((t) => t?.points ?? 0).join('/');
  const primary = [...trees].sort((a, b) => (b?.points ?? 0) - (a?.points ?? 0))[0];
  if (!primary || !primary.points) return { primaryTree: null, pointsStr, label: `Unspent (${pointsStr})` };
  return { primaryTree: primary.name, pointsStr, label: `${primary.name} (${pointsStr})` };
}

export function getActiveTalentInfo(talents) {
  if (!Array.isArray(talents) || talents.length === 0) {
    return { primaryTree: null, pointsStr: null, label: 'Unknown' };
  }
  const active = talents.find((t) => t && t.active) || talents[0];
  const trees = active?.trees;
  if (!Array.isArray(trees) || trees.length === 0) {
    return { primaryTree: null, pointsStr: null, label: 'Unknown' };
  }
  return pickPrimaryTree(trees);
}

function resolvePriestRole(tree, logRoles) {
  const dpsOnly = !tree && logRoles.includes('DPS') && !logRoles.includes('Healer');
  return { role: tree.includes('shadow') || dpsOnly ? ROLES.CASTER : ROLES.HEALER, isEnhancementShaman: false };
}

function resolveShamanRole(tree) {
  if (tree.includes('restoration')) return { role: ROLES.HEALER, isEnhancementShaman: false };
  if (tree.includes('elemental')) return { role: ROLES.CASTER, isEnhancementShaman: false };
  return { role: ROLES.MELEE, isEnhancementShaman: true };
}

function resolveDruidRole(tree, logRoles) {
  if (tree.includes('restoration')) return { role: ROLES.HEALER, isEnhancementShaman: false };
  if (tree.includes('balance')) return { role: ROLES.CASTER, isEnhancementShaman: false };
  if (tree.includes('feral')) return { role: logRoles.includes('Tank') ? ROLES.TANK : ROLES.MELEE, isEnhancementShaman: false };
  if (logRoles.includes('Healer')) return { role: ROLES.HEALER, isEnhancementShaman: false };
  if (logRoles.includes('Tank')) return { role: ROLES.TANK, isEnhancementShaman: false };
  return { role: ROLES.MELEE, isEnhancementShaman: false };
}

const CLASS_ROLE_RESOLVERS = {
  Hunter: () => ({ role: ROLES.HUNTER, isEnhancementShaman: false }),
  Mage: () => ({ role: ROLES.CASTER, isEnhancementShaman: false }),
  Warlock: () => ({ role: ROLES.CASTER, isEnhancementShaman: false }),
  Rogue: () => ({ role: ROLES.MELEE, isEnhancementShaman: false }),
  Priest: resolvePriestRole,
  Warrior: (tree, logRoles) => ({
    role: tree.includes('protection') || logRoles.includes('Tank') ? ROLES.TANK : ROLES.MELEE,
    isEnhancementShaman: false,
  }),
  Paladin: (tree) => {
    if (tree.includes('holy')) return { role: ROLES.HEALER, isEnhancementShaman: false };
    if (tree.includes('protection')) return { role: ROLES.TANK, isEnhancementShaman: false };
    return { role: ROLES.MELEE, isEnhancementShaman: false };
  },
  Shaman: resolveShamanRole,
  Druid: resolveDruidRole,
};

function detectSpecMismatch(name, role, logRoles, talentLabel) {
  if (SPEC_MISMATCH_HINTS[name]) {
    return { specMismatch: true, specMismatchReason: SPEC_MISMATCH_HINTS[name] };
  }
  if (logRoles.includes('Healer') && role !== ROLES.HEALER) {
    return { specMismatch: true, specMismatchReason: `Logged as Healer in raid, active armory spec is ${talentLabel}` };
  }
  if (logRoles.includes('Tank') && !logRoles.includes('DPS') && role !== ROLES.TANK) {
    return { specMismatch: true, specMismatchReason: `Logged as Tank in raid, active armory spec is ${talentLabel}` };
  }
  return { specMismatch: false, specMismatchReason: null };
}

/**
 * Detects player role from class, active spec, and raid log role.
 */
export function detectPlayerRole(player) {
  const name = player?.name || 'Unknown';
  const className = player?.armory?.className || player?.className || 'Unknown';
  const logRoles = Array.isArray(player?.logRoles) ? player.logRoles : [];
  const talents = player?.talents ?? player?.armory?.talents ?? null;
  const talentInfo = getActiveTalentInfo(talents);
  const tree = (talentInfo.primaryTree || '').toLowerCase();

  const resolver = CLASS_ROLE_RESOLVERS[className];
  const { role, isEnhancementShaman } = resolver ? resolver(tree, logRoles) : { role: ROLES.MELEE, isEnhancementShaman: false };
  const { specMismatch, specMismatchReason } = detectSpecMismatch(name, role, logRoles, talentInfo.label);

  return {
    role,
    roleLabel: ROLE_LABELS[role] || role,
    specLabel: talentInfo.label,
    isEnhancementShaman,
    specMismatch,
    specMismatchReason,
  };
}

const OFFHAND_GROUPS = {
  SHIELD: { group: 'MH_SHIELD', weights: { MAIN_HAND: 6, OFF_HAND: 4 }, offHandType: 'SHIELD' },
  HOLDABLE: { group: 'MH_CASTER_OH', weights: { MAIN_HAND: 7, OFF_HAND: 3 }, offHandType: 'HOLDABLE' },
  WEAPONOFFHAND: { group: 'DW', weights: { MAIN_HAND: 5, OFF_HAND: 5 }, offHandType: 'WEAPONOFFHAND' },
  WEAPON: { group: 'DW', weights: { MAIN_HAND: 5, OFF_HAND: 5 }, offHandType: 'WEAPONOFFHAND' },
};

function resolveHunterGroup(mh, oh, ohType) {
  if (oh && (ohType === 'WEAPONOFFHAND' || ohType === 'WEAPON')) {
    return { group: 'HUNTER_DW', weights: { RANGED: 8, MAIN_HAND: 1, OFF_HAND: 1 }, offHandType: ohType };
  }
  if (mh) return { group: 'HUNTER_RANGED', weights: { RANGED: 8, MAIN_HAND: 2 }, offHandType: null };
  return { group: 'HUNTER_RANGED_ONLY', weights: { RANGED: 10 }, offHandType: null };
}

const upperType = (item) => String(item?.inventoryType || '').toUpperCase();

/**
 * Normalizes weapon slots into a 10-pt weapon group depending on equipped weapons and role.
 */
export function detectWeaponGroup(items, role) {
  const safeItems = Array.isArray(items) ? items.filter(Boolean) : [];
  const bySlot = new Map(safeItems.map((it) => [it.slot, it]));
  const mh = bySlot.get('MAIN_HAND');
  const oh = bySlot.get('OFF_HAND');
  const ranged = bySlot.get('RANGED');

  const ohType = upperType(oh);
  const rangedType = upperType(ranged);
  if (role === ROLES.HUNTER && ranged && (rangedType === 'RANGED' || rangedType === 'RANGEDRIGHT')) {
    return resolveHunterGroup(mh, oh, ohType);
  }
  if (oh && OFFHAND_GROUPS[ohType]) return OFFHAND_GROUPS[ohType];
  if (mh) return { group: upperType(mh) === 'TWOHWEAPON' ? '2H' : '1H_ONLY', weights: { MAIN_HAND: 10 }, offHandType: null };
  return { group: 'NONE', weights: {}, offHandType: null };
}

export function getSlotWeight(slot, role, weaponGroup) {
  if (slot === 'MAIN_HAND' || slot === 'OFF_HAND' || slot === 'RANGED') {
    return weaponGroup.weights[slot] ?? 0;
  }
  if (slot === 'BACK') {
    return role === ROLES.CASTER || role === ROLES.HEALER ? 3 : 4;
  }
  return BASE_SLOT_WEIGHTS[slot] ?? 0;
}

function numCompare(va, vb, dir) {
  const aNull = va === null || va === undefined;
  const bNull = vb === null || vb === undefined;
  if (aNull && bNull) return 0;
  if (aNull) return 1;
  if (bNull) return -1;
  return (va - vb) * dir;
}

function strCompare(a, b, dir) {
  return String(a || '').localeCompare(String(b || '')) * dir;
}

const AUDITED_SORT_HANDLERS = {
  name: (a, b, dir) => strCompare(a?.name, b?.name, dir),
  role: (a, b, dir) => strCompare(a?.roleLabel, b?.roleLabel, dir),
  missingScore: (a, b, dir) => numCompare(a?.missingScore, b?.missingScore, dir),
  missingQty: (a, b, dir) => numCompare(a?.missingQty, b?.missingQty, dir),
  upgradeQty: (a, b, dir) => numCompare(a?.upgradeQty, b?.upgradeQty, dir),
  equippedValidQty: (a, b, dir) => numCompare(a?.equippedValidQty, b?.equippedValidQty, dir),
  gearscore: (a, b, dir) => numCompare(a?.gearscore, b?.gearscore, dir),
  logAvg: (a, b, dir) => numCompare(a?.logAvg, b?.logAvg, dir),
};

function compareDefaultAudited(a, b, bothOk) {
  if (bothOk) {
    if (b.missingScore !== a.missingScore) return b.missingScore - a.missingScore;
    if (b.missingQty !== a.missingQty) return b.missingQty - a.missingQty;
    if (b.weightedMissingPoints !== a.weightedMissingPoints) return b.weightedMissingPoints - a.weightedMissingPoints;
  }
  return strCompare(a?.name, b?.name, 1);
}

/**
 * Deterministic comparator for audited players.
 */
export function compareAuditedPlayers(a, b, sortKey = 'default', sortDir = 'desc') {
  const aOk = a?.status === 'OK';
  const bOk = b?.status === 'OK';
  if (aOk !== bOk) return aOk ? -1 : 1;
  if (sortKey === 'default') return compareDefaultAudited(a, b, aOk && bOk);

  const dir = sortDir === 'asc' ? 1 : -1;
  const handler = AUDITED_SORT_HANDLERS[sortKey];
  const cmp = handler ? handler(a, b, dir) : 0;
  return cmp !== 0 ? cmp : strCompare(a?.name, b?.name, 1);
}

export function buildEmptyPlayerBase(overrides) {
  return {
    name: 'Unknown', slug: 'unknown', className: 'Unknown', classColor: '#9ca3af',
    level: 60, guild: null, region: 'us', server: 'pvp', armoryUrl: null,
    lastLogin: null, armoryFetchedAt: null, status: 'VERIFY', role: ROLES.MELEE,
    roleLabel: 'Unknown', specLabel: 'Unknown', logRoles: [], logAvg: null,
    bandalar: null, oldGloor: null, tankAvg: null, averageIlvl: null, gearscore: null,
    badges: [], missingScore: null, missingQty: null, upgradeQty: null,
    equippedValidQty: null, weightedMissingPoints: null, totalApplicableWeight: null,
    weaponGroup: 'NONE', slots: [], missingImpactful: [], upgradeableSlots: [], shoppingList: [],
    ...overrides,
  };
}

export function buildGroupedShoppingList(auditedSlots) {
  const map = new Map();
  for (const s of auditedSlots) {
    if (!s.applicable || s.verdict === 'OK' || !s.recommendedEnchant) continue;
    const rec = s.recommendedEnchant;
    if (!map.has(rec.id)) {
      map.set(rec.id, {
        id: rec.id, enchantName: rec.name, tier: rec.tier,
        source: rec.source, effect: rec.effect, count: 0, slots: [],
      });
    }
    const entry = map.get(rec.id);
    entry.count += 1;
    entry.slots.push(s.slot);
  }
  return [...map.values()].map((entry) => ({
    ...entry,
    label: entry.count > 1 ? `${entry.count}x ${entry.enchantName}` : entry.enchantName,
  }));
}

export function buildPlayerBadges(roleInfo, logRoles) {
  const badges = [];
  if (logRoles.length > 1) {
    badges.push({
      code: 'DUAL_ROLE', label: 'DUAL ROLE',
      detail: `Log roles: ${logRoles.join(' / ')} (audited as ${roleInfo.roleLabel})`,
    });
  }
  if (roleInfo.specMismatch) {
    badges.push({
      code: 'SPEC_MISMATCH', label: 'SPEC MISMATCH',
      detail: roleInfo.specMismatchReason || 'Active armory spec differs from raid log role',
    });
  }
  return badges;
}
