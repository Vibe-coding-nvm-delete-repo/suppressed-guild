import { ROLES, SLOT_LABELS } from './catalog.mjs';
import {
  COSMETIC_SLOTS,
  NON_COMBAT_BOOK_SUBCLASSES,
  CLASS_ARMOR_PROFICIENCY,
  CLASS_WEAPON_PROFICIENCY,
  RELIC_AND_OFFHAND_CLASSES,
  normalizeItemStats,
  scoreItemForRole,
} from './loot-weights.mjs';
import { buildBossPrepChecklist } from './loot-prep.mjs';

export { buildBossPrepChecklist };

const ARMOR_SUBCLASSES = new Set(['Cloth', 'Leather', 'Mail', 'Plate']);
const SHARED_ACCESSORY_SUBCLASSES = new Set(['Cloak', 'Neck', 'Ring', 'Trinket']);
export const GEAR_SLOT_LABELS = {
  ...SLOT_LABELS,
  HEAD: 'Head',
  SHOULDER: 'Shoulders',
  WAIST: 'Waist',
  FINGER: 'Ring',
  FINGER_1: 'Ring 1',
  FINGER_2: 'Ring 2',
  TRINKET: 'Trinket',
  TRINKET_1: 'Trinket 1',
  TRINKET_2: 'Trinket 2',
  TWO_HAND: 'Two-Hand',
  ONE_HAND: 'One-Hand',
  TOME: 'Skill Tome',
};

const NUMERIC_SUM_KEYS = [
  'stamina', 'intellect', 'spirit', 'strength', 'agility', 'spellPower',
  'healingPower', 'attackPower', 'hitPct', 'critPct', 'defense', 'mp5',
  'armor', 'weaponDps', 'dodgePct', 'parryPct', 'blockPct', 'expertisePct',
  'naturePower', 'frostPower', 'shadowPower', 'firePower', 'arcanePower',
  'vsCreatureAp', 'vsCreatureSp',
];

const r1 = (n) => Math.round(n * 10) / 10;

export function isNonGearBook(drop) {
  if (!drop) return false;
  if (NON_COMBAT_BOOK_SUBCLASSES.has(drop.itemSubclass)) return true;
  if (drop.slot === null && drop.itemSubclass === null) {
    return (drop.equipEffects || []).some((e) => /Teaches\s/i.test(e));
  }
  return false;
}

export function isManualTokenDrop(drop) {
  if (!drop || isNonGearBook(drop)) return false;
  if (drop.slot === null && Array.isArray(drop.classes) && drop.classes.length > 0) return true;
  const s = normalizeItemStats(drop);
  const numericSum = NUMERIC_SUM_KEYS.reduce((acc, k) => acc + (s[k] || 0), 0);
  return numericSum === 0;
}

export function inferDisplaySlot(drop) {
  if (drop?.slot) return drop.slot;
  if (/Pauldrons/i.test(drop?.name || '')) return 'SHOULDER';
  return isNonGearBook(drop) ? 'TOME' : 'UNKNOWN';
}

function checkProficiencyGate(drop, className) {
  const sub = drop.itemSubclass;
  if (!sub || SHARED_ACCESSORY_SUBCLASSES.has(sub)) return { ok: true };
  if (RELIC_AND_OFFHAND_CLASSES[sub]) {
    const allowed = RELIC_AND_OFFHAND_CLASSES[sub];
    return allowed.has(className) ? { ok: true } : { ok: false, reason: `${sub} restricted to ${[...allowed].join('/')}` };
  }
  if (ARMOR_SUBCLASSES.has(sub)) {
    const prof = CLASS_ARMOR_PROFICIENCY[className];
    return prof?.has(sub) ? { ok: true } : { ok: false, reason: `${className} does not prioritize ${sub} armor` };
  }
  const wpnProf = CLASS_WEAPON_PROFICIENCY[className];
  return wpnProf?.has(sub) ? { ok: true } : { ok: false, reason: `${className} cannot equip ${sub}` };
}

function checkArchetypeGate(drop, player) {
  const norm = normalizeItemStats(drop);
  if ((norm.defense > 0 || norm.blockPct > 0) && player.role !== ROLES.TANK) {
    return { eligible: false, gate: 'ARCHETYPE_TANK', reason: 'Defense / block tank item (Tanks only)' };
  }
  if (norm.healingPower > norm.spellPower * 1.5 && player.role !== ROLES.HEALER) {
    return { eligible: false, gate: 'ARCHETYPE_HEALER', reason: 'Healing-dominant item (Healers only)' };
  }
  return null;
}

/**
 * Checks 3 eligibility gates: (1) drop.classes, (2) armor/weapon proficiency, (3) archetype gate.
 */
export function checkEligibility(drop, player) {
  if (!drop || !player) return { eligible: false, gate: 'INVALID', reason: 'Missing drop or player' };
  if (isNonGearBook(drop)) return { eligible: false, gate: 'NON_GEAR_BOOK', reason: 'Non-gear skill tome' };

  const className = player.className || player.armory?.className || 'Unknown';
  if (Array.isArray(drop.classes) && drop.classes.length > 0 && !drop.classes.includes(className)) {
    return { eligible: false, gate: 'CLASS_RESTRICTION', reason: `Restricted to ${drop.classes.join(', ')}` };
  }

  if (!isManualTokenDrop(drop)) {
    const profCheck = checkProficiencyGate(drop, className);
    if (!profCheck.ok) return { eligible: false, gate: 'PROFICIENCY', reason: profCheck.reason };
    const archFail = checkArchetypeGate(drop, player);
    if (archFail) return archFail;
  }

  return { eligible: true, gate: 'ELIGIBLE', reason: 'Eligible' };
}

function getItemsMap(player) {
  const items = player.rawItems || player.armory?.items || [];
  return new Map(items.filter(Boolean).map((it) => [it.slot, it]));
}

function scoreEquippedItem(item, player, slot, opts = {}) {
  if (!item) return { totalPts: 0, dpsPts: 0, hpsPts: 0, survPts: 0 };
  return scoreItemForRole(normalizeItemStats(item), player.role, player.className, slot, opts);
}

function pickWeakerPairSlot(bySlot, slotA, slotB, player) {
  const itemA = bySlot.get(slotA) || null;
  const itemB = bySlot.get(slotB) || null;
  const scoreA = scoreEquippedItem(itemA, player, slotA);
  const scoreB = scoreEquippedItem(itemB, player, slotB);
  if (!itemA) return { item: null, score: scoreA };
  if (!itemB) return { item: null, score: scoreB };
  return scoreA.totalPts <= scoreB.totalPts ? { item: itemA, score: scoreA } : { item: itemB, score: scoreB };
}

function compareTwoHandCurrent(bySlot, player) {
  const mh = bySlot.get('MAIN_HAND') || null;
  const oh = bySlot.get('OFF_HAND') || null;
  const mhScore = scoreEquippedItem(mh, player, 'MAIN_HAND');
  const ohScore = scoreEquippedItem(oh, player, 'OFF_HAND', { isOffHand: true });
  const names = [mh?.name, oh?.name].filter(Boolean).join(' + ') || 'Empty MH + OH';
  const ilvls = [mh?.ilvl, oh?.ilvl].filter((x) => typeof x === 'number' && x > 0);
  return {
    currentName: names,
    currentIlvl: ilvls.length ? Math.min(...ilvls) : null,
    currentScore: {
      totalPts: r1(mhScore.totalPts + ohScore.totalPts),
      dpsPts: r1(mhScore.dpsPts + ohScore.dpsPts),
      hpsPts: r1(mhScore.hpsPts + ohScore.hpsPts),
      survPts: r1(mhScore.survPts + ohScore.survPts),
    },
  };
}

function getCurrentComparison(drop, player) {
  const bySlot = getItemsMap(player);
  const slot = inferDisplaySlot(drop);
  if (slot === 'TWO_HAND') return compareTwoHandCurrent(bySlot, player);

  if (slot === 'FINGER' || slot === 'TRINKET') {
    const weaker = pickWeakerPairSlot(bySlot, `${slot}_1`, `${slot}_2`, player);
    return {
      currentName: weaker.item?.name || `Empty ${GEAR_SLOT_LABELS[slot] || slot}`,
      currentIlvl: weaker.item?.ilvl ?? null,
      currentScore: weaker.score,
    };
  }

  const targetSlot = slot === 'ONE_HAND' ? 'MAIN_HAND' : slot;
  const cur = bySlot.get(targetSlot) || null;
  return {
    currentName: cur?.name || `Empty ${GEAR_SLOT_LABELS[targetSlot] || targetSlot}`,
    currentIlvl: cur?.ilvl ?? null,
    currentScore: scoreEquippedItem(cur, player, targetSlot),
  };
}

function assignVerdict(deltaPts, rankIndex, manualToken) {
  if (manualToken) return 'Token / Manual LC';
  if (rankIndex === 0 && deltaPts >= 8) return '#1 BiS Priority';
  if (deltaPts >= 15) return 'Major Upgrade';
  if (deltaPts >= 4) return 'Moderate Upgrade';
  return 'Sidegrade';
}

function buildUpgradeReason(drop, currentName, currentIlvl, deltaPts, manualToken) {
  if (manualToken) {
    return /Libram/i.test(drop.name) ? 'Libram Holy Strike CD effect — manual LC' : 'Tier Shoulder Token — council class roll';
  }
  const sign = deltaPts >= 0 ? `+${deltaPts.toFixed(1)}` : deltaPts.toFixed(1);
  if (currentName.startsWith('Empty ')) return `Fills empty slot (${sign} pts)`;
  const ilvlPart = typeof currentIlvl === 'number' && currentIlvl > 0 ? `iLvl ${currentIlvl} ` : '';
  return `Replaces ${ilvlPart}${currentName} (${sign} pts)`;
}

function scorePlayerForDrop(drop, normDrop, displaySlot, manualToken, player) {
  if (!player || player.status === 'VERIFY') return null;
  if (!checkEligibility(drop, player).eligible) return null;

  const dropScore = manualToken
    ? { totalPts: 0, dpsPts: 0, hpsPts: 0, survPts: 0 }
    : scoreItemForRole(normDrop, player.role, player.className, displaySlot);
  const cmp = getCurrentComparison(drop, player);
  const deltaPts = manualToken ? 0 : r1(dropScore.totalPts - cmp.currentScore.totalPts);

  return {
    name: player.name,
    slug: player.slug,
    className: player.className,
    role: player.role,
    roleLabel: player.roleLabel,
    specLabel: player.specLabel,
    currentItem: cmp.currentName,
    currentIlvl: cmp.currentIlvl,
    currentPts: cmp.currentScore.totalPts,
    dropPts: dropScore.totalPts,
    deltaPts,
    deltaDpsPts: manualToken ? 0 : r1(dropScore.dpsPts - cmp.currentScore.dpsPts),
    deltaHpsPts: manualToken ? 0 : r1(dropScore.hpsPts - cmp.currentScore.hpsPts),
    deltaSurvPts: manualToken ? 0 : r1(dropScore.survPts - cmp.currentScore.survPts),
    verdict: 'Sidegrade',
    reason: '',
  };
}

/**
 * Ranks all eligible raiders for a Hyjal drop sorted by deltaPts DESC.
 */
export function rankDropForRoster(drop, players) {
  const displaySlot = inferDisplaySlot(drop);
  if (isNonGearBook(drop)) {
    return {
      manualToken: false,
      nonGearBook: true,
      displaySlot,
      rankings: [],
      note: 'Non-gear Hunter skill tome (Tranquilizing Shot — required for Council of Thorns)',
    };
  }

  const manualToken = isManualTokenDrop(drop);
  const normDrop = normalizeItemStats(drop);
  const candidates = (players || [])
    .map((p) => scorePlayerForDrop(drop, normDrop, displaySlot, manualToken, p))
    .filter(Boolean)
    .sort((a, b) => b.deltaPts - a.deltaPts || b.dropPts - a.dropPts || a.name.localeCompare(b.name));

  candidates.forEach((row, idx) => {
    row.rank = idx + 1;
    row.verdict = assignVerdict(row.deltaPts, idx, manualToken);
    row.reason = buildUpgradeReason(drop, row.currentItem, row.currentIlvl, row.deltaPts, manualToken);
  });

  return { manualToken, nonGearBook: false, displaySlot, rankings: candidates };
}

function calcMedian(nums) {
  if (!nums.length) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function buildTierAReasons(item, hasIlvl, isLowQuality, slotPts, medianPts) {
  const reasons = [];
  if (hasIlvl && item.ilvl <= 52) reasons.push(`iLvl ${item.ilvl} <= 52`);
  if (isLowQuality) reasons.push(item.quality);
  if (slotPts < 0.55 * medianPts) reasons.push(`<55% median (${slotPts.toFixed(1)} vs ${medianPts.toFixed(1)})`);
  return reasons.join(' · ');
}

const RELIC_SUBCLASSES = new Set(['Idol', 'Libram', 'Totem']);
const LOW_QUALITIES = new Set(['UNCOMMON', 'COMMON']);

function isHighIlvlProcItem(item, ilvl, hasProcOrUse) {
  if (ilvl === null || ilvl < 60) return false;
  return Boolean(hasProcOrUse || RELIC_SUBCLASSES.has(item.itemSubclass));
}

function classifyEasyUpgrade(item, slotPts, medianPts, hasProcOrUse) {
  const ilvl = typeof item.ilvl === 'number' && item.ilvl > 0 ? item.ilvl : null;
  const isLowQuality = LOW_QUALITIES.has(item.quality);
  const lowIlvl = ilvl !== null && ilvl <= 52;
  const lowPts = !isHighIlvlProcItem(item, ilvl, hasProcOrUse) && slotPts < 0.55 * medianPts;
  if (lowIlvl || isLowQuality || lowPts) {
    return { tier: 'TIER_A', reason: buildTierAReasons(item, ilvl !== null, isLowQuality, slotPts, medianPts) };
  }
  if (ilvl !== null && ilvl >= 53 && ilvl <= 59 && slotPts < 0.75 * medianPts) {
    return { tier: 'TIER_B', reason: `iLvl ${ilvl} (<75% median: ${slotPts.toFixed(1)} vs ${medianPts.toFixed(1)})` };
  }
  return null;
}

function compareEasyUpgrades(a, b) {
  if (a.tier !== b.tier) return a.tier === 'TIER_A' ? -1 : 1;
  if (b.gapPts !== a.gapPts) return b.gapPts - a.gapPts;
  return b.ilvlGap - a.ilvlGap;
}

/**
 * Flags non-cosmetic weak pre-raid gear slots (Tier A / Tier B) and computes Gear Point Score.
 */
export function computeEasyUpgrades(player) {
  const rawList = player?.rawItems || player?.armory?.items || [];
  const items = rawList.filter((it) => it && !COSMETIC_SLOTS.has(it.slot));
  if (items.length === 0) return { gearPointsTotal: 0, medianSlotPts: 0, easyUpgrades: [] };

  const scored = items.map((it) => {
    const isOffHand = it.slot === 'OFF_HAND' && it.inventoryType !== 'SHIELD' && it.inventoryType !== 'HOLDABLE';
    const norm = normalizeItemStats(it);
    const totalPts = scoreItemForRole(norm, player.role, player.className, it.slot, { isOffHand }).totalPts;
    return { item: it, slotPts: totalPts, hasProcOrUse: norm.hasProcOrUse };
  });

  const gearPointsTotal = r1(scored.reduce((acc, x) => acc + x.slotPts, 0));
  const medianSlotPts = r1(calcMedian(scored.map((x) => x.slotPts)));

  const easyUpgrades = [];
  for (const { item, slotPts, hasProcOrUse } of scored) {
    const flag = classifyEasyUpgrade(item, slotPts, medianSlotPts, hasProcOrUse);
    if (!flag) continue;
    easyUpgrades.push({
      slot: item.slot,
      slotLabel: GEAR_SLOT_LABELS[item.slot] || item.slot.replace('_', ' '),
      itemName: item.name,
      ilvl: item.ilvl ?? null,
      quality: item.quality || 'UNKNOWN',
      slotPts,
      gapPts: r1(Math.max(0, medianSlotPts - slotPts)),
      ilvlGap: typeof item.ilvl === 'number' && item.ilvl > 0 ? Math.max(0, 60 - item.ilvl) : 0,
      tier: flag.tier,
      reason: flag.reason,
    });
  }

  easyUpgrades.sort(compareEasyUpgrades);
  return { gearPointsTotal, medianSlotPts, easyUpgrades };
}
