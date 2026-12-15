import {
  ROLES,
  ROLE_LABELS,
  CORE_AUDIT_SLOTS,
  SLOT_LABELS,
  AFFORDABLE_ENCHANTS,
  EXCLUDED_ENCHANTS,
  classifyEnchant,
  getRecommendedEnchant,
} from './catalog.mjs';
import { computePlayerImpact, computeRaidImpact } from './impact.mjs';

const BASE_SLOT_WEIGHTS = {
  CHEST: 7,
  LEGS: 7,
  HANDS: 6,
  FEET: 6,
  WRIST: 5,
  NECK: 5,
};

const SPEC_MISMATCH_HINTS = {
  'Fällën Lëäf': 'Balance in raid log, logged out Feral 9/33/9 (no Balance dual-spec active)',
};

const CLASS_COLORS = {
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

export function normalizeArmoryUrl(url, { region = 'us', server = 'pvp', name = '', slug = '' } = {}) {
  if (typeof url === 'string' && url.trim()) {
    const trimmed = url.trim();
    if (trimmed.startsWith('https://foreverarmoury.com/')) {
      return trimmed;
    }
    return trimmed.replace('/character/forever/', '/c/forever/');
  }
  const resolvedSlug = slug || (name ? name.trim().toLowerCase().replace(/\s+/g, '-') : '');
  if (!resolvedSlug) return null;
  return `https://foreverarmoury.com/armoury?q=${encodeURIComponent(resolvedSlug)}&region=${encodeURIComponent(region || 'us')}`;
}

function toIsoOrNull(val) {
  if (val === null || val === undefined || val === '') return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function getActiveTalentInfo(talents) {
  if (!Array.isArray(talents) || talents.length === 0) {
    return { primaryTree: null, pointsStr: null, label: 'Unknown' };
  }
  const active = talents.find((t) => t && t.active) || talents[0];
  if (!active || !Array.isArray(active.trees) || active.trees.length === 0) {
    return { primaryTree: null, pointsStr: null, label: 'Unknown' };
  }
  const trees = active.trees;
  const pointsStr = trees.map((t) => t?.points ?? 0).join('/');
  const primary = [...trees].sort((a, b) => (b?.points ?? 0) - (a?.points ?? 0))[0];
  if (!primary || (primary.points ?? 0) === 0) {
    return { primaryTree: null, pointsStr, label: `Unspent (${pointsStr})` };
  }
  return {
    primaryTree: primary.name,
    pointsStr,
    label: `${primary.name} (${pointsStr})`,
  };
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

  let role = ROLES.MELEE;
  let isEnhancementShaman = false;

  if (className === 'Hunter') {
    role = ROLES.HUNTER;
  } else if (className === 'Mage' || className === 'Warlock') {
    role = ROLES.CASTER;
  } else if (className === 'Rogue') {
    role = ROLES.MELEE;
  } else if (className === 'Priest') {
    if (tree.includes('shadow') || (!tree && logRoles.includes('DPS') && !logRoles.includes('Healer'))) {
      role = ROLES.CASTER;
    } else {
      role = ROLES.HEALER;
    }
  } else if (className === 'Warrior') {
    if (tree.includes('protection') || logRoles.includes('Tank')) {
      role = ROLES.TANK;
    } else {
      role = ROLES.MELEE;
    }
  } else if (className === 'Paladin') {
    if (tree.includes('holy')) role = ROLES.HEALER;
    else if (tree.includes('protection')) role = ROLES.TANK;
    else role = ROLES.MELEE;
  } else if (className === 'Shaman') {
    if (tree.includes('restoration')) role = ROLES.HEALER;
    else if (tree.includes('elemental')) role = ROLES.CASTER;
    else {
      role = ROLES.MELEE;
      isEnhancementShaman = true;
    }
  } else if (className === 'Druid') {
    if (tree.includes('restoration')) {
      role = ROLES.HEALER;
    } else if (tree.includes('balance')) {
      role = ROLES.CASTER;
    } else if (tree.includes('feral')) {
      // Aoe Ceo tanks in logs (Tank on Old Gloomlurker)
      role = logRoles.includes('Tank') ? ROLES.TANK : ROLES.MELEE;
    } else if (logRoles.includes('Healer')) {
      role = ROLES.HEALER;
    } else if (logRoles.includes('Tank')) {
      role = ROLES.TANK;
    }
  }

  let specMismatch = Boolean(SPEC_MISMATCH_HINTS[name]);
  let specMismatchReason = SPEC_MISMATCH_HINTS[name] || null;

  if (!specMismatch && logRoles.includes('Healer') && role !== ROLES.HEALER) {
    specMismatch = true;
    specMismatchReason = `Logged as Healer in raid, active armory spec is ${talentInfo.label}`;
  } else if (!specMismatch && logRoles.includes('Tank') && !logRoles.includes('DPS') && role !== ROLES.TANK) {
    specMismatch = true;
    specMismatchReason = `Logged as Tank in raid, active armory spec is ${talentInfo.label}`;
  }

  return {
    role,
    roleLabel: ROLE_LABELS[role] || role,
    specLabel: talentInfo.label,
    isEnhancementShaman,
    specMismatch,
    specMismatchReason,
  };
}

/**
 * Normalizes weapon slots into a 10-pt weapon group depending on equipped weapons and role.
 */
export function detectWeaponGroup(items, role) {
  const safeItems = Array.isArray(items) ? items.filter(Boolean) : [];
  const bySlot = new Map(safeItems.map((it) => [it.slot, it]));
  const mh = bySlot.get('MAIN_HAND');
  const oh = bySlot.get('OFF_HAND');
  const ranged = bySlot.get('RANGED');

  const ohType = String(oh?.inventoryType || '').toUpperCase();
  const mhType = String(mh?.inventoryType || '').toUpperCase();
  const rangedType = String(ranged?.inventoryType || '').toUpperCase();

  if (role === ROLES.HUNTER && ranged && (rangedType === 'RANGED' || rangedType === 'RANGEDRIGHT')) {
    if (oh && (ohType === 'WEAPONOFFHAND' || ohType === 'WEAPON')) {
      return { group: 'HUNTER_DW', weights: { RANGED: 8, MAIN_HAND: 1, OFF_HAND: 1 }, offHandType: ohType };
    }
    if (mh) {
      return { group: 'HUNTER_RANGED', weights: { RANGED: 8, MAIN_HAND: 2 }, offHandType: null };
    }
    return { group: 'HUNTER_RANGED_ONLY', weights: { RANGED: 10 }, offHandType: null };
  }

  if (oh) {
    if (ohType === 'SHIELD') {
      return { group: 'MH_SHIELD', weights: { MAIN_HAND: 6, OFF_HAND: 4 }, offHandType: 'SHIELD' };
    }
    if (ohType === 'HOLDABLE') {
      return { group: 'MH_CASTER_OH', weights: { MAIN_HAND: 7, OFF_HAND: 3 }, offHandType: 'HOLDABLE' };
    }
    if (ohType === 'WEAPONOFFHAND' || ohType === 'WEAPON') {
      return { group: 'DW', weights: { MAIN_HAND: 5, OFF_HAND: 5 }, offHandType: 'WEAPONOFFHAND' };
    }
  }

  if (mh) {
    if (mhType === 'TWOHWEAPON') {
      return { group: '2H', weights: { MAIN_HAND: 10 }, offHandType: null };
    }
    return { group: '1H_ONLY', weights: { MAIN_HAND: 10 }, offHandType: null };
  }

  return { group: 'NONE', weights: {}, offHandType: null };
}

function getSlotWeight(slot, role, weaponGroup) {
  if (slot === 'MAIN_HAND' || slot === 'OFF_HAND' || slot === 'RANGED') {
    return weaponGroup.weights[slot] ?? 0;
  }
  if (slot === 'BACK') {
    return role === ROLES.CASTER || role === ROLES.HEALER ? 3 : 4;
  }
  return BASE_SLOT_WEIGHTS[slot] ?? 0;
}

function buildGroupedShoppingList(auditedSlots) {
  const map = new Map();
  for (const s of auditedSlots) {
    if (!s.applicable || s.verdict === 'OK' || !s.recommendedEnchant) continue;
    const rec = s.recommendedEnchant;
    const key = rec.id;
    if (!map.has(key)) {
      map.set(key, {
        id: rec.id,
        enchantName: rec.name,
        tier: rec.tier,
        source: rec.source,
        effect: rec.effect,
        count: 0,
        slots: [],
      });
    }
    const entry = map.get(key);
    entry.count += 1;
    entry.slots.push(s.slot);
  }

  return [...map.values()].map((entry) => ({
    ...entry,
    label: entry.count > 1 ? `${entry.count}x ${entry.enchantName}` : entry.enchantName,
  }));
}

/**
 * Audits and scores a single player record from roster-raw.json.
 */
export function scorePlayer(player) {
  if (!player || typeof player !== 'object') {
    return {
      name: 'Unknown',
      slug: 'unknown',
      className: 'Unknown',
      classColor: '#9ca3af',
      level: 60,
      guild: null,
      region: 'us',
      server: 'pvp',
      armoryUrl: null,
      lastLogin: null,
      armoryFetchedAt: null,
      status: 'VERIFY',
      role: ROLES.MELEE,
      roleLabel: 'Unknown',
      specLabel: 'Unknown',
      logRoles: [],
      logAvg: null,
      bandalar: null,
      oldGloor: null,
      tankAvg: null,
      averageIlvl: null,
      gearscore: null,
      badges: [{ code: 'VERIFY', label: 'VERIFY', detail: 'Invalid or missing player record' }],
      missingScore: null,
      missingQty: null,
      upgradeQty: null,
      equippedValidQty: null,
      weightedMissingPoints: null,
      totalApplicableWeight: null,
      weaponGroup: 'NONE',
      slots: [],
      missingImpactful: [],
      upgradeableSlots: [],
      shoppingList: [],
    };
  }

  const region = player.region || player.armory?.region || 'us';
  const server = player.server || player.armory?.server || 'pvp';
  const armoryUrl = normalizeArmoryUrl(player.armoryUrl, { region, server, name: player.name });
  const className = player.armory?.className || player.className || 'Unknown';
  const classColor = CLASS_COLORS[className] || '#cbd5e1';
  const guild = player.armory?.guild ?? player.guild ?? null;
  const level = player.armory?.level ?? player.level ?? 60;
  const logRoles = Array.isArray(player.logRoles) ? player.logRoles : [];

  const lastLogin = toIsoOrNull(player.lastLogin ?? player.armory?.lastLogin);
  const armoryFetchedAt = toIsoOrNull(player.armoryFetchedAt ?? player.armory?.fetchedAt);
  const roleInfo = detectPlayerRole(player);
  const badges = [];

  if (logRoles.length > 1) {
    badges.push({
      code: 'DUAL_ROLE',
      label: 'DUAL ROLE',
      detail: `Log roles: ${logRoles.join(' / ')} (audited as ${roleInfo.roleLabel})`,
    });
  }

  if (roleInfo.specMismatch) {
    badges.push({
      code: 'SPEC_MISMATCH',
      label: 'SPEC MISMATCH',
      detail: roleInfo.specMismatchReason || 'Active armory spec differs from raid log role',
    });
  }

  const isFound = player.status === 'FOUND' && player.armory && Array.isArray(player.armory.items);
  if (!isFound) {
    badges.unshift({
      code: 'VERIFY',
      label: 'VERIFY',
      detail: player.verifyReason || 'Armory blocked by HTTP 403 anti-bot gate; Guild API verified metadata only',
    });

    return {
      name: player.name,
      slug: playerSlug(player.name),
      className,
      classColor,
      level,
      guild,
      region,
      server,
      armoryUrl,
      lastLogin,
      armoryFetchedAt,
      status: 'VERIFY',
      role: roleInfo.role,
      roleLabel: roleInfo.roleLabel,
      specLabel: player.specOverride || roleInfo.specLabel,
      logRoles,
      logAvg: player.logAvg ?? null,
      bandalar: player.bandalar ?? null,
      oldGloor: player.oldGloor ?? null,
      tankAvg: player.tankAvg ?? null,
      averageIlvl: null,
      gearscore: null,
      badges,
      missingScore: null,
      missingQty: null,
      upgradeQty: null,
      equippedValidQty: null,
      weightedMissingPoints: null,
      totalApplicableWeight: null,
      weaponGroup: 'NONE',
      slots: [],
      missingImpactful: [],
      upgradeableSlots: [],
      shoppingList: [],
    };
  }

  const averageIlvl = player.armory.averageIlvl ?? null;
  const gearscore = player.armory.gearscore ?? null;
  if (typeof averageIlvl === 'number' && averageIlvl < 45) {
    badges.push({
      code: 'LOW_ILVL_GEAR',
      label: 'LOW ILVL',
      detail: `Avg iLvl ${averageIlvl} (< 45): may be wearing alt/leveling/farming gear`,
    });
  }

  const items = player.armory.items.filter(Boolean);
  const itemBySlot = new Map(items.map((it) => [it.slot, it]));
  const weaponGroupInfo = detectWeaponGroup(items, roleInfo.role);

  let totalApplicableWeight = 0;
  let weightedMissingPoints = 0;
  let missingQty = 0;
  let upgradeQty = 0;
  let equippedValidQty = 0;

  const slots = [];
  for (const slot of CORE_AUDIT_SLOTS) {
    const item = itemBySlot.get(slot) || null;
    const weight = getSlotWeight(slot, roleInfo.role, weaponGroupInfo);
    const applicable = Boolean(item) && weight > 0;

    if (!applicable) {
      slots.push({
        slot,
        slotLabel: SLOT_LABELS[slot] || slot,
        applicable: false,
        weight: 0,
        verdict: 'N/A',
        penaltyRate: 0,
        penaltyPoints: 0,
        itemName: item?.name || null,
        itemIlvl: item?.ilvl ?? null,
        itemQuality: item?.quality || null,
        currentEnchant: item?.enchant || null,
        currentEnchantId: item?.enchantId ?? null,
        socketBonus: item?.socketBonus || null,
        recommendedEnchant: null,
        reason: item ? 'Excluded from weapon group' : 'Slot empty',
      });
      continue;
    }

    const currentEnchant = typeof item.enchant === 'string' && item.enchant.trim() ? item.enchant.trim() : null;
    const classification = classifyEnchant(currentEnchant, {
      slot,
      role: roleInfo.role,
      isEnhancementShaman: roleInfo.isEnhancementShaman,
    });

    const penaltyPoints = Math.round(weight * classification.penaltyRate * 100) / 100;
    totalApplicableWeight += weight;
    weightedMissingPoints += penaltyPoints;

    if (classification.verdict === 'OK') {
      equippedValidQty += 1;
    } else if (classification.verdict === 'UPGRADEABLE') {
      upgradeQty += 1;
    } else {
      missingQty += 1;
    }

    const recommendedEnchant =
      classification.verdict === 'OK'
        ? null
        : getRecommendedEnchant(slot, roleInfo.role, { offHandType: weaponGroupInfo.offHandType });

    slots.push({
      slot,
      slotLabel: SLOT_LABELS[slot] || slot,
      applicable: true,
      weight,
      verdict: classification.verdict,
      penaltyRate: classification.penaltyRate,
      penaltyPoints,
      itemName: item.name || 'Equipped Item',
      itemIlvl: item.ilvl ?? null,
      itemQuality: item.quality || null,
      currentEnchant,
      currentEnchantId: item.enchantId ?? null,
      socketBonus: item.socketBonus || null,
      recommendedEnchant,
      reason: classification.reason,
    });
  }

  weightedMissingPoints = Math.round(weightedMissingPoints * 100) / 100;
  const missingScore =
    totalApplicableWeight > 0
      ? Math.round((weightedMissingPoints / totalApplicableWeight) * 1000) / 10
      : 0;

  const missingImpactful = slots.filter(
    (s) => s.applicable && (s.verdict === 'MISSING' || s.verdict === 'NON_COMBAT' || s.verdict === 'WRONG_ROLE')
  );
  const upgradeableSlots = slots.filter((s) => s.applicable && s.verdict === 'UPGRADEABLE');
  const shoppingList = buildGroupedShoppingList(slots);

  return {
    name: player.name,
    slug: playerSlug(player.name),
    className,
    classColor,
    level,
    guild,
    region,
    server,
    armoryUrl,
    lastLogin,
    armoryFetchedAt,
    status: 'OK',
    role: roleInfo.role,
    roleLabel: roleInfo.roleLabel,
    specLabel: roleInfo.specLabel,
    isEnhancementShaman: roleInfo.isEnhancementShaman,
    logRoles,
    logAvg: player.logAvg ?? null,
    bandalar: player.bandalar ?? null,
    oldGloor: player.oldGloor ?? null,
    tankAvg: player.tankAvg ?? null,
    averageIlvl,
    gearscore,
    badges,
    missingScore,
    missingQty,
    upgradeQty,
    equippedValidQty,
    weightedMissingPoints,
    totalApplicableWeight,
    weaponGroup: weaponGroupInfo.group,
    slots,
    missingImpactful,
    upgradeableSlots,
    shoppingList,
  };
}

/**
 * Deterministic comparator for audited players.
 */
export function compareAuditedPlayers(a, b, sortKey = 'default', sortDir = 'desc') {
  const aOk = a?.status === 'OK';
  const bOk = b?.status === 'OK';

  // Keep VERIFY / unverified rows cleanly at bottom across score/qty sorts
  if (aOk !== bOk) {
    return aOk ? -1 : 1;
  }

  if (sortKey === 'default') {
    if (aOk && bOk) {
      if (b.missingScore !== a.missingScore) return b.missingScore - a.missingScore;
      if (b.missingQty !== a.missingQty) return b.missingQty - a.missingQty;
      if (b.weightedMissingPoints !== a.weightedMissingPoints) {
        return b.weightedMissingPoints - a.weightedMissingPoints;
      }
    }
    return String(a?.name || '').localeCompare(String(b?.name || ''));
  }

  const dir = sortDir === 'asc' ? 1 : -1;
  const numCompare = (va, vb) => {
    const aNull = va === null || va === undefined;
    const bNull = vb === null || vb === undefined;
    if (aNull && bNull) return 0;
    if (aNull) return 1;
    if (bNull) return -1;
    return (va - vb) * dir;
  };

  let cmp = 0;
  switch (sortKey) {
    case 'name':
      cmp = String(a?.name || '').localeCompare(String(b?.name || '')) * dir;
      break;
    case 'role':
      cmp = String(a?.roleLabel || '').localeCompare(String(b?.roleLabel || '')) * dir;
      break;
    case 'missingScore':
      cmp = numCompare(a?.missingScore, b?.missingScore);
      break;
    case 'missingQty':
      cmp = numCompare(a?.missingQty, b?.missingQty);
      break;
    case 'upgradeQty':
      cmp = numCompare(a?.upgradeQty, b?.upgradeQty);
      break;
    case 'equippedValidQty':
      cmp = numCompare(a?.equippedValidQty, b?.equippedValidQty);
      break;
    case 'gearscore':
      cmp = numCompare(a?.gearscore, b?.gearscore);
      break;
    case 'logAvg':
      cmp = numCompare(a?.logAvg, b?.logAvg);
      break;
    default:
      cmp = 0;
  }

  if (cmp !== 0) return cmp;
  return String(a?.name || '').localeCompare(String(b?.name || ''));
}

/**
 * Full roster audit returning scored players, KPI summary, and per-enchant catalog adoption stats.
 */
export function auditRoster(rosterData) {
  const rawPlayers = Array.isArray(rosterData?.players) ? rosterData.players : [];
  const audited = rawPlayers
    .map((raw) => {
      const scored = scorePlayer(raw);
      return {
        ...scored,
        impact: computePlayerImpact(scored),
      };
    })
    .sort((a, b) => compareAuditedPlayers(a, b, 'default'));

  const verifiedPlayers = audited.filter((p) => p.status === 'OK');
  const unverifiedPlayers = audited.filter((p) => p.status !== 'OK');

  const avgMissingScore =
    verifiedPlayers.length > 0
      ? Math.round((verifiedPlayers.reduce((sum, p) => sum + p.missingScore, 0) / verifiedPlayers.length) * 10) / 10
      : 0;

  const totalMissingEnchants = verifiedPlayers.reduce((sum, p) => sum + p.missingQty, 0);
  const totalUpgradeableEnchants = verifiedPlayers.reduce((sum, p) => sum + p.upgradeQty, 0);
  const totalEquippedValid = verifiedPlayers.reduce((sum, p) => sum + p.equippedValidQty, 0);
  const totalApplicableSlots = verifiedPlayers.reduce(
    (sum, p) => sum + p.slots.filter((s) => s.applicable).length,
    0
  );
  const playersAt100 = verifiedPlayers.filter((p) => p.missingScore === 100).length;
  const coveragePct =
    totalApplicableSlots > 0 ? Math.round((totalEquippedValid / totalApplicableSlots) * 1000) / 10 : 0;

  // Per-enchant adoption & needed counts
  const equippedByCatalogId = new Map();
  const neededByCatalogId = new Map();
  const seenEnchantsMap = new Map();

  for (const p of verifiedPlayers) {
    for (const s of p.slots) {
      if (s.currentEnchant) {
        const prev = seenEnchantsMap.get(s.currentEnchant) || {
          name: s.currentEnchant,
          count: 0,
          players: [],
          slots: new Set(),
          verdicts: new Set(),
        };
        prev.count += 1;
        prev.players.push(p.name);
        prev.slots.add(s.slot);
        prev.verdicts.add(s.verdict);
        seenEnchantsMap.set(s.currentEnchant, prev);
      }

      if (!s.applicable) continue;
      if (s.verdict === 'OK') {
        const cls = classifyEnchant(s.currentEnchant, {
          slot: s.slot,
          role: p.role,
          isEnhancementShaman: p.isEnhancementShaman,
        });
        const catId = cls.matchedCatalogEntry?.id;
        if (catId) {
          equippedByCatalogId.set(catId, (equippedByCatalogId.get(catId) || 0) + 1);
        }
      } else if (s.recommendedEnchant) {
        const recId = s.recommendedEnchant.id;
        neededByCatalogId.set(recId, (neededByCatalogId.get(recId) || 0) + 1);
      }
    }
  }

  const catalogAffordable = AFFORDABLE_ENCHANTS.map((e) => ({
    id: e.id,
    name: e.name,
    slot: Array.isArray(e.slots) ? e.slots.join(' / ') : e.slot,
    roles: e.roles.map((r) => ROLE_LABELS[r] || r),
    effect: e.effect,
    source: e.source,
    tier: e.tier,
    equippedCount: equippedByCatalogId.get(e.id) || 0,
    neededCount: neededByCatalogId.get(e.id) || 0,
  }));

  const catalogExcluded = EXCLUDED_ENCHANTS.map((e) => ({
    id: e.id,
    name: e.name,
    slot: Array.isArray(e.slots) ? e.slots.join(' / ') : e.slot,
    roles: e.roles.map((r) => ROLE_LABELS[r] || r),
    effect: e.effect,
    source: e.source,
    reason: e.reason,
    equippedCount: equippedByCatalogId.get(e.id) || 0,
  }));

  const seenEnchants = [...seenEnchantsMap.values()]
    .map((entry) => ({
      name: entry.name,
      count: entry.count,
      players: [...new Set(entry.players)],
      slots: [...entry.slots],
      verdicts: [...entry.verdicts],
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const raidImpact = computeRaidImpact(audited);

  return {
    generatedAt: new Date().toISOString(),
    fetchedAt: rosterData?.fetchedAt || null,
    source: rosterData?.source || 'https://foreverarmoury.com',
    summary: {
      totalPlayers: audited.length,
      verifiedCount: verifiedPlayers.length,
      unverifiedCount: unverifiedPlayers.length,
      avgMissingScore,
      totalMissingEnchants,
      totalUpgradeableEnchants,
      totalEquippedValid,
      totalApplicableSlots,
      coveragePct,
      playersAt100,
      impact: raidImpact,
    },
    players: audited,
    catalog: {
      affordable: catalogAffordable,
      excluded: catalogExcluded,
      seenEnchants,
    },
  };
}
