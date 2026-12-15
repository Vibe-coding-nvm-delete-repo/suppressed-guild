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
import {
  CLASS_COLORS,
  playerSlug,
  normalizeArmoryUrl,
  toIsoOrNull,
  getActiveTalentInfo,
  detectPlayerRole,
  detectWeaponGroup,
  getSlotWeight,
  compareAuditedPlayers,
  buildEmptyPlayerBase,
  buildGroupedShoppingList,
  buildPlayerBadges,
} from './scoring-rules.mjs';
import { computePlayerImpact, computeRaidImpact } from './impact.mjs';

export {
  playerSlug,
  normalizeArmoryUrl,
  getActiveTalentInfo,
  detectPlayerRole,
  detectWeaponGroup,
  compareAuditedPlayers,
};

function buildNonApplicableSlot(slot, item) {
  return {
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
  };
}

function evaluateApplicableSlot(slot, item, weight, roleInfo, offHandType) {
  const rawEnchant = item.enchant;
  const currentEnchant = typeof rawEnchant === 'string' && rawEnchant.trim() ? rawEnchant.trim() : null;
  const cls = classifyEnchant(currentEnchant, {
    slot,
    role: roleInfo.role,
    isEnhancementShaman: roleInfo.isEnhancementShaman,
  });
  const penaltyPoints = Math.round(weight * cls.penaltyRate * 100) / 100;
  const recommendedEnchant =
    cls.verdict === 'OK' ? null : getRecommendedEnchant(slot, roleInfo.role, { offHandType });

  return {
    slot,
    slotLabel: SLOT_LABELS[slot] || slot,
    applicable: true,
    weight,
    verdict: cls.verdict,
    penaltyRate: cls.penaltyRate,
    penaltyPoints,
    itemName: item.name || 'Equipped Item',
    itemIlvl: item.ilvl ?? null,
    itemQuality: item.quality || null,
    currentEnchant,
    currentEnchantId: item.enchantId ?? null,
    socketBonus: item.socketBonus || null,
    recommendedEnchant,
    reason: cls.reason,
  };
}

function summarizeAuditedSlots(slots) {
  let totalApplicableWeight = 0;
  let weightedMissingPoints = 0;
  let missingQty = 0;
  let upgradeQty = 0;
  let equippedValidQty = 0;

  for (const s of slots) {
    if (!s.applicable) continue;
    totalApplicableWeight += s.weight;
    weightedMissingPoints += s.penaltyPoints;
    if (s.verdict === 'OK') equippedValidQty += 1;
    else if (s.verdict === 'UPGRADEABLE') upgradeQty += 1;
    else missingQty += 1;
  }

  const roundedMissingPts = Math.round(weightedMissingPoints * 100) / 100;
  const missingScore =
    totalApplicableWeight > 0 ? Math.round((roundedMissingPts / totalApplicableWeight) * 1000) / 10 : 0;

  return {
    totalApplicableWeight,
    weightedMissingPoints: roundedMissingPts,
    missingScore,
    missingQty,
    upgradeQty,
    equippedValidQty,
  };
}

const firstDefined = (...vals) => vals.find((v) => v !== undefined && v !== null);

function extractPlayerMeta(player) {
  const region = player.region || player.armory?.region || 'us';
  const server = player.server || player.armory?.server || 'pvp';
  const className = player.armory?.className || player.className || 'Unknown';
  const logRoles = Array.isArray(player.logRoles) ? player.logRoles : [];
  return {
    region,
    server,
    className,
    classColor: CLASS_COLORS[className] || '#cbd5e1',
    guild: firstDefined(player.armory?.guild, player.guild, null),
    level: firstDefined(player.armory?.level, player.level, 60),
    logRoles,
    armoryUrl: normalizeArmoryUrl(player.armoryUrl, { region, server, name: player.name }),
    lastLogin: toIsoOrNull(firstDefined(player.lastLogin, player.armory?.lastLogin)),
    armoryFetchedAt: toIsoOrNull(firstDefined(player.armoryFetchedAt, player.armory?.fetchedAt)),
  };
}

function buildVerifyPlayer(player, meta, roleInfo, badges) {
  badges.unshift({
    code: 'VERIFY',
    label: 'VERIFY',
    detail: player.verifyReason || 'Armory blocked by HTTP 403 anti-bot gate; Guild API verified metadata only',
  });
  return buildEmptyPlayerBase({
    ...meta,
    name: player.name,
    slug: playerSlug(player.name),
    role: roleInfo.role,
    roleLabel: roleInfo.roleLabel,
    specLabel: player.specOverride || roleInfo.specLabel,
    logAvg: player.logAvg ?? null,
    bandalar: player.bandalar ?? null,
    oldGloor: player.oldGloor ?? null,
    tankAvg: player.tankAvg ?? null,
    badges,
  });
}

function evaluateFoundPlayer(player, meta, roleInfo, badges) {
  const averageIlvl = player.armory.averageIlvl ?? null;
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
  const slots = CORE_AUDIT_SLOTS.map((slot) => {
    const item = itemBySlot.get(slot) || null;
    const weight = getSlotWeight(slot, roleInfo.role, weaponGroupInfo);
    if (!item || weight <= 0) return buildNonApplicableSlot(slot, item);
    return evaluateApplicableSlot(slot, item, weight, roleInfo, weaponGroupInfo.offHandType);
  });

  const totals = summarizeAuditedSlots(slots);
  return {
    ...meta,
    name: player.name,
    slug: playerSlug(player.name),
    status: 'OK',
    role: roleInfo.role,
    roleLabel: roleInfo.roleLabel,
    specLabel: roleInfo.specLabel,
    isEnhancementShaman: roleInfo.isEnhancementShaman,
    logAvg: player.logAvg ?? null,
    bandalar: player.bandalar ?? null,
    oldGloor: player.oldGloor ?? null,
    tankAvg: player.tankAvg ?? null,
    averageIlvl,
    gearscore: player.armory.gearscore ?? null,
    badges,
    ...totals,
    weaponGroup: weaponGroupInfo.group,
    slots,
    missingImpactful: slots.filter((s) => s.applicable && s.verdict !== 'OK' && s.verdict !== 'UPGRADEABLE'),
    upgradeableSlots: slots.filter((s) => s.applicable && s.verdict === 'UPGRADEABLE'),
    shoppingList: buildGroupedShoppingList(slots),
  };
}

/**
 * Audits and scores a single player record from roster-raw.json.
 */
export function scorePlayer(player) {
  if (!player || typeof player !== 'object') {
    return buildEmptyPlayerBase({
      badges: [{ code: 'VERIFY', label: 'VERIFY', detail: 'Invalid or missing player record' }],
    });
  }

  const meta = extractPlayerMeta(player);
  const roleInfo = detectPlayerRole(player);
  const badges = buildPlayerBadges(roleInfo, meta.logRoles);
  const isFound = player.status === 'FOUND' && Array.isArray(player.armory?.items);
  if (!isFound) return buildVerifyPlayer(player, meta, roleInfo, badges);
  return evaluateFoundPlayer(player, meta, roleInfo, badges);
}

function recordSeenEnchant(seenMap, playerName, s) {
  if (!s.currentEnchant) return;
  if (!seenMap.has(s.currentEnchant)) {
    seenMap.set(s.currentEnchant, {
      name: s.currentEnchant,
      count: 0,
      players: [],
      slots: new Set(),
      verdicts: new Set(),
    });
  }
  const prev = seenMap.get(s.currentEnchant);
  prev.count += 1;
  prev.players.push(playerName);
  prev.slots.add(s.slot);
  prev.verdicts.add(s.verdict);
}

function collectCatalogStats(verifiedPlayers) {
  const equippedById = new Map();
  const neededById = new Map();
  const seenMap = new Map();

  for (const p of verifiedPlayers) {
    for (const s of p.slots) {
      recordSeenEnchant(seenMap, p.name, s);
      if (!s.applicable) continue;
      if (s.verdict === 'OK') {
        const cls = classifyEnchant(s.currentEnchant, {
          slot: s.slot,
          role: p.role,
          isEnhancementShaman: p.isEnhancementShaman,
        });
        const catId = cls.matchedCatalogEntry?.id;
        if (catId) equippedById.set(catId, (equippedById.get(catId) || 0) + 1);
      } else if (s.recommendedEnchant) {
        const recId = s.recommendedEnchant.id;
        neededById.set(recId, (neededById.get(recId) || 0) + 1);
      }
    }
  }
  return { equippedById, neededById, seenMap };
}

function buildAuditCatalog(verifiedPlayers) {
  const { equippedById, neededById, seenMap } = collectCatalogStats(verifiedPlayers);
  const affordable = AFFORDABLE_ENCHANTS.map((e) => ({
    id: e.id,
    name: e.name,
    slot: Array.isArray(e.slots) ? e.slots.join(' / ') : e.slot,
    roles: e.roles.map((r) => ROLE_LABELS[r] || r),
    effect: e.effect,
    source: e.source,
    tier: e.tier,
    equippedCount: equippedById.get(e.id) || 0,
    neededCount: neededById.get(e.id) || 0,
  }));
  const excluded = EXCLUDED_ENCHANTS.map((e) => ({
    id: e.id,
    name: e.name,
    slot: Array.isArray(e.slots) ? e.slots.join(' / ') : e.slot,
    roles: e.roles.map((r) => ROLE_LABELS[r] || r),
    effect: e.effect,
    source: e.source,
    reason: e.reason,
    equippedCount: equippedById.get(e.id) || 0,
  }));
  const seenEnchants = [...seenMap.values()]
    .map((entry) => ({
      name: entry.name,
      count: entry.count,
      players: [...new Set(entry.players)],
      slots: [...entry.slots],
      verdicts: [...entry.verdicts],
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  return { affordable, excluded, seenEnchants };
}

function buildAuditSummary(audited, verifiedPlayers, unverifiedPlayers) {
  const count = verifiedPlayers.length;
  const avgMissingScore =
    count > 0 ? Math.round((verifiedPlayers.reduce((sum, p) => sum + p.missingScore, 0) / count) * 10) / 10 : 0;
  const totalMissingEnchants = verifiedPlayers.reduce((sum, p) => sum + p.missingQty, 0);
  const totalUpgradeableEnchants = verifiedPlayers.reduce((sum, p) => sum + p.upgradeQty, 0);
  const totalEquippedValid = verifiedPlayers.reduce((sum, p) => sum + p.equippedValidQty, 0);
  const totalApplicableSlots = verifiedPlayers.reduce((sum, p) => sum + p.slots.filter((s) => s.applicable).length, 0);
  const coveragePct = totalApplicableSlots > 0 ? Math.round((totalEquippedValid / totalApplicableSlots) * 1000) / 10 : 0;

  return {
    totalPlayers: audited.length,
    verifiedCount: count,
    unverifiedCount: unverifiedPlayers.length,
    avgMissingScore,
    totalMissingEnchants,
    totalUpgradeableEnchants,
    totalEquippedValid,
    totalApplicableSlots,
    coveragePct,
    playersAt100: verifiedPlayers.filter((p) => p.missingScore === 100).length,
    impact: computeRaidImpact(audited),
  };
}

/**
 * Full roster audit returning scored players, KPI summary, and per-enchant catalog adoption stats.
 */
export function auditRoster(rosterData) {
  const rawPlayers = Array.isArray(rosterData?.players) ? rosterData.players : [];
  const audited = rawPlayers
    .map((raw) => {
      const scored = scorePlayer(raw);
      return { ...scored, impact: computePlayerImpact(scored) };
    })
    .sort((a, b) => compareAuditedPlayers(a, b, 'default'));

  const verifiedPlayers = audited.filter((p) => p.status === 'OK');
  const unverifiedPlayers = audited.filter((p) => p.status !== 'OK');

  return {
    generatedAt: new Date().toISOString(),
    fetchedAt: rosterData?.fetchedAt || null,
    source: rosterData?.source || 'https://foreverarmoury.com',
    summary: buildAuditSummary(audited, verifiedPlayers, unverifiedPlayers),
    players: audited,
    catalog: buildAuditCatalog(verifiedPlayers),
  };
}
