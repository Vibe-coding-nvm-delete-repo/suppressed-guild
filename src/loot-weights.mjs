import { ROLES } from './catalog.mjs';

export const RATING_TO_PCT_DIVISOR = 10;

export const COSMETIC_SLOTS = new Set(['SHIRT', 'TABARD', 'AMMO']);

export const NON_COMBAT_BOOK_SUBCLASSES = new Set(['Book']);

export const ARCHETYPE_LABELS = {
  [ROLES.TANK]: 'Tank',
  [ROLES.HEALER]: 'Healer',
  [ROLES.MELEE]: 'Melee DPS',
  [ROLES.CASTER]: 'Caster DPS',
  [ROLES.HUNTER]: 'Hunter',
};

export const ARCHETYPE_WEIGHTS = {
  [ROLES.TANK]: {
    primaryStat: 'defense / stamina',
    defense: 12.0,
    stamina: 1.2,
    armor: 0.04,
    dodgePct: 9.0,
    parryPct: 9.0,
    blockPct: 9.0,
    blockValue: 0.35,
    agility: 0.45,
    feralAgility: 0.85,
    strength: 0.45,
    attackPower: 0.30,
    critPct: 4.0,
    hitPct: 8.0,
    expertisePct: 8.0,
    spellPower: 0,
    healingPower: 0,
    intellect: 0,
    spirit: 0,
    mp5: 0,
    weaponDps: 0.8,
    feralWeaponDps: 0,
    resist: 0.3,
  },
  [ROLES.HEALER]: {
    primaryStat: 'healingPower',
    healingPower: 1.00,
    spellPower: 0.85,
    spellPowerHybridFallback: 0.85,
    intellect: 0.45,
    spirit: 0.55,
    druidSpirit: 0.85,
    mp5: 2.2,
    critPct: 6.0,
    hitPct: 0,
    spellHitPct: 0,
    strength: 0,
    agility: 0,
    attackPower: 0,
    defense: 0,
    stamina: 0.12,
    armor: 0.03,
    resist: 0.2,
  },
  [ROLES.MELEE]: {
    primaryStat: 'attackPower / strength',
    attackPower: 1.00,
    strength: 1.00,
    enhStrength: 0.65,
    rogueStrength: 0.30,
    agility: 0.55,
    rogueAgility: 1.15,
    critPct: 13.0,
    hitPct: 15.0,
    offHandHitPct: 7.5,
    expertisePct: 15.0,
    stamina: 0.08,
    weaponDps: 2.0,
    ohWeaponDpsMult: 0.80,
    spellPower: 0,
    healingPower: 0,
    intellect: 0,
    spirit: 0,
    mp5: 0,
    spellPowerHybrid: 0.30,
    intellectHybrid: 0.12,
    mp5Hybrid: 0.20,
    armor: 0.005,
    resist: 0.15,
  },
  [ROLES.CASTER]: {
    primaryStat: 'spellPower',
    spellPower: 1.00,
    intellect: 0.38,
    spirit: 0.18,
    shadowPriestSpirit: 0.45,
    critPct: 11.0,
    hitPct: 17.0,
    mp5: 0.9,
    stamina: 0.12,
    schoolPower: 1.00,
    offSchoolPower: 0.35,
    strength: 0,
    agility: 0,
    attackPower: 0,
    defense: 0,
    dodgePct: 0,
    parryPct: 0,
    blockPct: 0,
    armor: 0.005,
    resist: 0.15,
  },
  [ROLES.HUNTER]: {
    primaryStat: 'attackPower',
    attackPower: 1.00,
    agility: 1.15,
    critPct: 13.0,
    hitPct: 15.0,
    stamina: 0.08,
    intellect: 0.15,
    spellPower: 0,
    healingPower: 0,
    strength: 0,
    spirit: 0,
    defense: 0,
    rangedWeaponDps: 2.0,
    armor: 0.005,
    resist: 0.15,
  },
};

export const CLASS_ARMOR_PROFICIENCY = {
  Mage: new Set(['Cloth']),
  Warlock: new Set(['Cloth']),
  Priest: new Set(['Cloth']),
  Rogue: new Set(['Leather']),
  Druid: new Set(['Leather']),
  Hunter: new Set(['Mail']),
  Shaman: new Set(['Mail']),
  Warrior: new Set(['Plate']),
  Paladin: new Set(['Plate']),
};

export const CLASS_WEAPON_PROFICIENCY = {
  Warrior: new Set(['Sword', 'Axe', 'Mace', 'Dagger', 'Fist Weapon', 'Polearm', 'Staff', 'Bow', 'Crossbow', 'Gun', 'Thrown']),
  Paladin: new Set(['Sword', 'Axe', 'Mace', 'Polearm']),
  Hunter: new Set(['Sword', 'Axe', 'Dagger', 'Fist Weapon', 'Polearm', 'Staff', 'Bow', 'Crossbow', 'Gun', 'Thrown']),
  Rogue: new Set(['Sword', 'Mace', 'Dagger', 'Fist Weapon', 'Bow', 'Crossbow', 'Gun', 'Thrown']),
  Priest: new Set(['Mace', 'Dagger', 'Staff', 'Wand']),
  Shaman: new Set(['Axe', 'Mace', 'Dagger', 'Fist Weapon', 'Staff']),
  Mage: new Set(['Sword', 'Dagger', 'Staff', 'Wand']),
  Warlock: new Set(['Sword', 'Dagger', 'Staff', 'Wand']),
  Druid: new Set(['Mace', 'Dagger', 'Fist Weapon', 'Staff']),
};

export const RELIC_AND_OFFHAND_CLASSES = {
  'Held In Off-hand': new Set(['Mage', 'Warlock', 'Priest', 'Druid', 'Shaman', 'Paladin']),
  Shield: new Set(['Warrior', 'Paladin', 'Shaman']),
  Wand: new Set(['Mage', 'Warlock', 'Priest']),
  Libram: new Set(['Paladin']),
  Idol: new Set(['Druid']),
  Totem: new Set(['Shaman']),
};

const STAT_ALIAS_HANDLERS = {
  STAMINA: (out, v) => { out.stamina += v; },
  INTELLECT: (out, v) => { out.intellect += v; },
  SPIRIT: (out, v) => { out.spirit += v; },
  STRENGTH: (out, v) => { out.strength += v; },
  AGILITY: (out, v) => { out.agility += v; },
  ATTACK_POWER: (out, v) => { out.attackPower += v; },
  SPELL_POWER: (out, v) => {
    out.spellPower += v;
    out.healingPower += v;
  },
  SPELL_DAMAGE_DONE: (out, v) => { out.spellPower += v; },
  SPELL_HEALING_DONE: (out, v) => { out.healingPower += v; },
  MANA_REGENERATION: (out, v) => { out.mp5 += v; },
  DEFENSE_SKILL_RATING: (out, v) => { out.defense += v; },
  HIT_RATING: (out, v) => { out.hitPct += v / RATING_TO_PCT_DIVISOR; },
  CRIT_RATING: (out, v) => { out.critPct += v / RATING_TO_PCT_DIVISOR; },
  DODGE_RATING: (out, v) => { out.dodgePct += v / RATING_TO_PCT_DIVISOR; },
  PARRY_RATING: (out, v) => { out.parryPct += v / RATING_TO_PCT_DIVISOR; },
  EXPERTISE_RATING: (out, v) => { out.expertisePct += v / RATING_TO_PCT_DIVISOR; },
  BLOCK_VALUE: (out, v) => { out.blockValue += v; },
  EXTRA_ARMOR: (out, v) => { out.armor += v; },
  FIRE_RESISTANCE: (out, v) => { out.fireRes += v; },
  NATURE_RESISTANCE: (out, v) => { out.natureRes += v; },
  SHADOW_RESISTANCE: (out, v) => { out.shadowRes += v; },
  FROST_RESISTANCE: (out, v) => { out.frostRes += v; },
  ARCANE_RESISTANCE: (out, v) => { out.arcaneRes += v; },
  SPELL_PENETRATION: (out, v) => { out.spellPen += v; },
  BONUS_STAT_SHADOW_DAMAGE_DONE: (out, v) => { out.shadowPower += v; },
  BONUS_STAT_HOLY_DAMAGE_DONE: (out, v) => { out.holyPower += v; },
  BONUS_STAT_DAGGERS_SKILL: (out, v) => { out.weaponSkill += v; },
};

const FLAT_NUMERIC_KEYS = [
  'stamina', 'intellect', 'spirit', 'strength', 'agility',
  'spellPower', 'healingPower', 'attackPower', 'defense', 'mp5',
  'armor', 'weaponDps', 'weaponSpeed',
  'fireRes', 'natureRes', 'shadowRes', 'frostRes', 'arcaneRes',
];

const ZERO_EXTENDED_STATS = {
  hitPct: 0, critPct: 0, dodgePct: 0, parryPct: 0, blockPct: 0,
  blockValue: 0, expertisePct: 0, offHandHitPct: 0, spellPen: 0,
  shadowPower: 0, holyPower: 0, naturePower: 0, frostPower: 0,
  firePower: 0, arcanePower: 0, vsCreatureAp: 0, vsCreatureSp: 0,
  weaponSkill: 0, hasProcOrUse: false,
};

function createEmptyNormalizedStats(item) {
  const out = { ...ZERO_EXTENDED_STATS, procNotes: [], unmappedStatTypes: [] };
  const src = item || {};
  for (const key of FLAT_NUMERIC_KEYS) out[key] = Number(src[key]) || 0;
  out.hitPct = Math.max(Number(src.hitPct) || 0, Number(src.spellHitPct) || 0);
  out.critPct = Math.max(Number(src.critPct) || 0, Number(src.spellCritPct) || 0);
  out.isWand = src.itemSubclass === 'Wand';
  out.itemSubclass = src.itemSubclass || '';
  out.itemSlot = src.slot || '';
  return out;
}

function applyArrayStats(out, statsArr) {
  for (const s of statsArr) {
    if (!s || !s.type) continue;
    const cleanType = String(s.type).replace(/,+$/g, '').trim();
    const val = Number(s.value) || 0;
    const handler = STAT_ALIAS_HANDLERS[cleanType];
    if (handler) {
      handler(out, val);
    } else if (cleanType.startsWith('BONUS_STAT_ATTACK_POWER_VS_')) {
      out.vsCreatureAp += val;
    } else if (cleanType.startsWith('BONUS_STAT_SPELL_DAMAGE_VS_')) {
      out.vsCreatureSp += val;
    } else {
      out.unmappedStatTypes.push(cleanType);
    }
  }
}

function parseEffectCombatStats(out, line) {
  const vsApMatch = line.match(/\+(\d+)\s+Attack Power against/i);
  if (vsApMatch) out.vsCreatureAp += parseInt(vsApMatch[1], 10);
  const vsSpMatch = line.match(/damage done to \w+ by magical spells and effects by up to (\d+)/i);
  if (vsSpMatch) out.vsCreatureSp += parseInt(vsSpMatch[1], 10);
  const spPenMatch = line.match(/spells pierce (\d+) Magical Resistance/i);
  if (spPenMatch) out.spellPen += parseInt(spPenMatch[1], 10);
}

function parseEffectLine(out, line) {
  const blockMatch = line.match(/chance to Block attacks with a shield by ([\d.]+)%/i);
  if (blockMatch) out.blockPct += parseFloat(blockMatch[1]);
  const parryMatch = line.match(/chance to Parry an attack by ([\d.]+)%/i);
  if (parryMatch) out.parryPct += parseFloat(parryMatch[1]);
  const dodgeMatch = line.match(/chance to Dodge an attack by ([\d.]+)%/i);
  if (dodgeMatch) out.dodgePct += parseFloat(dodgeMatch[1]);
  const expMatch = line.match(/Reduces chance to be Dodged or Parried by ([\d.]+)%/i);
  if (expMatch) out.expertisePct += parseFloat(expMatch[1]);
  const ohHitMatch = line.match(/hit with Off Hand attacks by ([\d.]+)%/i);
  if (ohHitMatch) out.offHandHitPct += parseFloat(ohHitMatch[1]);
  const schoolMatch = line.match(/damage done by (Nature|Frost|Shadow|Fire|Arcane|Holy) spells and effects by up to (\d+)/i);
  if (schoolMatch) {
    const key = `${schoolMatch[1].toLowerCase()}Power`;
    out[key] = (out[key] || 0) + parseInt(schoolMatch[2], 10);
  }
  parseEffectCombatStats(out, line);
  if (/^(?:Chance on hit|Use:|Equip: Chance on)/i.test(line) || /Chance on harmful/i.test(line)) {
    out.hasProcOrUse = true;
    out.procNotes.push(line);
  }
}

function parseRosterSpellStats(out, line) {
  if (/^Use:/i.test(line)) return;
  const critMatch = line.match(/Critical Strike.*?by ([\d.]+)%/i);
  if (critMatch) out.critPct += parseFloat(critMatch[1]);
  const hitMatch = line.match(/chance to hit.*?by ([\d.]+)%/i);
  if (hitMatch) out.hitPct += parseFloat(hitMatch[1]);
  const apMatch = line.match(/Equip:\s*\+(\d+)\s+Attack Power\./i);
  if (apMatch) out.attackPower += parseInt(apMatch[1], 10);
  const mp5Match = line.match(/Restores \+(\d+) mana per 5 sec/i);
  if (mp5Match) out.mp5 += parseInt(mp5Match[1], 10);
  if (/3% chance on successful spellcast|Chance on harmful spellcast|Chance on hit|reduces the remaining cooldown/i.test(line)) {
    out.hasProcOrUse = true;
  }
}

/**
 * Normalizes stats from both flat Hyjal loot items and nested Blizzard roster items.
 */
export function normalizeItemStats(item) {
  const out = createEmptyNormalizedStats(item);
  if (!item || typeof item !== 'object') return out;
  if (Array.isArray(item.stats)) applyArrayStats(out, item.stats);

  if (Array.isArray(item.equipEffects)) {
    for (const line of item.equipEffects) parseEffectLine(out, String(line));
  } else if (Array.isArray(item.spells)) {
    for (const sp of item.spells) {
      if (!sp?.description) continue;
      const line = String(sp.description);
      parseEffectLine(out, line);
      parseRosterSpellStats(out, line);
    }
  }
  return out;
}

const r1 = (n) => Math.round(n * 10) / 10;

function scoreTank(s, w, className, slot, opts) {
  const isFeral = className === 'Druid' || opts.isFeral;
  const isRangedOrWand = s.isWand || s.itemSlot === 'RANGED' || slot === 'RANGED';
  const wpnDpsW = isFeral || isRangedOrWand ? 0 : w.weaponDps;
  const agiW = isFeral ? w.feralAgility : w.agility;
  const dpsPts =
    s.strength * w.strength +
    s.attackPower * w.attackPower +
    s.critPct * w.critPct +
    s.hitPct * w.hitPct +
    s.expertisePct * w.expertisePct +
    s.weaponDps * wpnDpsW;
  const resSum = s.fireRes + s.natureRes + s.shadowRes + s.frostRes + s.arcaneRes;
  const survPts =
    s.defense * w.defense +
    s.stamina * w.stamina +
    s.armor * w.armor +
    s.dodgePct * w.dodgePct +
    s.parryPct * w.parryPct +
    s.blockPct * w.blockPct +
    s.blockValue * w.blockValue +
    s.agility * agiW +
    resSum * w.resist;
  return { totalPts: r1(dpsPts + survPts), dpsPts: r1(dpsPts), hpsPts: 0, survPts: r1(survPts) };
}

function scoreHealer(s, w, className) {
  const spiritW = className === 'Druid' ? w.druidSpirit : w.spirit;
  const effectiveHeal = Math.max(s.healingPower * w.healingPower, s.spellPower * w.spellPower);
  const hpsPts = effectiveHeal + s.intellect * w.intellect + s.spirit * spiritW + s.mp5 * w.mp5 + s.critPct * w.critPct;
  const resSum = s.fireRes + s.natureRes + s.shadowRes + s.frostRes + s.arcaneRes;
  const survPts = s.stamina * w.stamina + s.armor * w.armor + resSum * w.resist;
  return { totalPts: r1(hpsPts + survPts), dpsPts: 0, hpsPts: r1(hpsPts), survPts: r1(survPts) };
}

function getMeleeStatWeights(className, itemSubclass, w) {
  if (className === 'Rogue') return { strW: w.rogueStrength, agiW: w.rogueAgility, spW: 0, intW: 0, mp5W: 0, hybridOk: false };
  const hybridOk = (className === 'Shaman' || className === 'Paladin') && itemSubclass !== 'Cloth' && itemSubclass !== 'Leather';
  if (className === 'Shaman' || className === 'Paladin') {
    const strW = className === 'Shaman' ? w.enhStrength : w.strength;
    return {
      strW,
      agiW: w.agility,
      spW: hybridOk ? w.spellPowerHybrid : 0,
      intW: hybridOk ? w.intellectHybrid : 0,
      mp5W: hybridOk ? w.mp5Hybrid : 0,
      hybridOk,
    };
  }
  return { strW: w.strength, agiW: w.agility, spW: 0, intW: 0, mp5W: 0, hybridOk: false };
}

const MELEE_WEAPON_SLOTS = new Set(['MAIN_HAND', 'ONE_HAND', 'TWO_HAND', 'OFF_HAND']);

function computeMeleeWeaponMult(s, w, className, slot, opts) {
  const isFeral = className === 'Druid' || opts.isFeral;
  const isRangedOrWand = s.isWand || s.itemSlot === 'RANGED' || slot === 'RANGED';
  if (isFeral || isRangedOrWand || !MELEE_WEAPON_SLOTS.has(slot)) return 0;
  return opts.isOffHand ? w.ohWeaponDpsMult : 1.0;
}

function computeMeleeSchoolBonus(s, className, hybridOk) {
  if (!hybridOk) return 0;
  if (className === 'Shaman') return s.naturePower * 0.30;
  if (className === 'Paladin') return s.holyPower * 0.30;
  return 0;
}

function scoreMelee(s, w, className, slot, opts) {
  const { strW, agiW, spW, intW, mp5W, hybridOk } = getMeleeStatWeights(className, s.itemSubclass, w);
  const wpnMult = computeMeleeWeaponMult(s, w, className, slot, opts);
  const schoolBonus = computeMeleeSchoolBonus(s, className, hybridOk);
  const dpsPts =
    s.attackPower * w.attackPower +
    s.strength * strW +
    s.agility * agiW +
    s.critPct * w.critPct +
    s.hitPct * w.hitPct +
    s.offHandHitPct * w.offHandHitPct +
    s.expertisePct * w.expertisePct +
    s.spellPower * spW +
    s.intellect * intW +
    s.mp5 * mp5W +
    schoolBonus +
    s.vsCreatureAp * 0.25 +
    s.weaponDps * w.weaponDps * wpnMult;
  const resSum = s.fireRes + s.natureRes + s.shadowRes + s.frostRes + s.arcaneRes;
  const survPts = s.stamina * w.stamina + s.armor * w.armor + resSum * w.resist;
  return { totalPts: r1(dpsPts + survPts), dpsPts: r1(dpsPts), hpsPts: 0, survPts: r1(survPts) };
}

function scoreCaster(s, w, className) {
  const spiritW = className === 'Priest' ? w.shadowPriestSpirit : w.spirit;
  const schoolBonus =
    (className === 'Priest' || className === 'Warlock' ? s.shadowPower * w.schoolPower : s.shadowPower * w.offSchoolPower) +
    (className === 'Mage' ? (s.frostPower + s.firePower + s.arcanePower) * w.schoolPower : (s.frostPower + s.firePower + s.arcanePower) * w.offSchoolPower) +
    (className === 'Shaman' || className === 'Druid' ? s.naturePower * w.schoolPower : s.naturePower * w.offSchoolPower);
  const dpsPts =
    s.spellPower * w.spellPower +
    schoolBonus +
    s.intellect * w.intellect +
    s.spirit * spiritW +
    s.critPct * w.critPct +
    s.hitPct * w.hitPct +
    s.mp5 * w.mp5 +
    s.vsCreatureSp * 0.25;
  const resSum = s.fireRes + s.natureRes + s.shadowRes + s.frostRes + s.arcaneRes;
  const survPts = s.stamina * w.stamina + s.armor * w.armor + resSum * w.resist;
  return { totalPts: r1(dpsPts + survPts), dpsPts: r1(dpsPts), hpsPts: 0, survPts: r1(survPts) };
}

function scoreHunter(s, w, slot) {
  const wpnDpsW = slot === 'RANGED' ? w.rangedWeaponDps : 0;
  const dpsPts =
    s.attackPower * w.attackPower +
    s.agility * w.agility +
    s.critPct * w.critPct +
    s.hitPct * w.hitPct +
    s.intellect * w.intellect +
    s.vsCreatureAp * 0.25 +
    s.weaponDps * wpnDpsW;
  const resSum = s.fireRes + s.natureRes + s.shadowRes + s.frostRes + s.arcaneRes;
  const survPts = s.stamina * w.stamina + s.armor * w.armor + resSum * w.resist;
  return { totalPts: r1(dpsPts + survPts), dpsPts: r1(dpsPts), hpsPts: 0, survPts: r1(survPts) };
}

/**
 * Scores normalized item stats for a given archetype, class, and slot.
 */
export function scoreItemForRole(normStats, roleKey, className = 'Unknown', slot = '', opts = {}) {
  const s = normStats || createEmptyNormalizedStats(null);
  const w = ARCHETYPE_WEIGHTS[roleKey] || ARCHETYPE_WEIGHTS[ROLES.MELEE];
  if (roleKey === ROLES.TANK) return scoreTank(s, w, className, slot, opts);
  if (roleKey === ROLES.HEALER) return scoreHealer(s, w, className);
  if (roleKey === ROLES.CASTER) return scoreCaster(s, w, className);
  if (roleKey === ROLES.HUNTER) return scoreHunter(s, w, slot);
  return scoreMelee(s, w, className, slot, opts);
}
