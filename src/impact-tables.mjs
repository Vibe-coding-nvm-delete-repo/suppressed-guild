import { ROLES } from './catalog.mjs';

export const FIGHT_DURATIONS = {
  bandalarSec: 236,
  bandalarLabel: '3:56',
  oldGloomlurkerSec: 412,
  oldGloomlurkerLabel: '6:52',
  totalSec: 648,
  totalLabel: '10m 48s',
};

export const MARKET_PRICE_NOTE =
  'WoW Forever Dec 2026 market estimates (LBS ~2g, GEE ~3.6g, Illusion Dust ~0.7g, Armor Kits ~7g, Crusader ~60-85g); live AH varies hourly';

export const SPEC_COEFFICIENTS = {
  MELEE_2H: {
    key: 'MELEE_2H',
    label: '2H Melee (Ret/Enh/Arms)',
    ap: [0.09, 0.12],
    strMult: 2,
    agi: [0.08, 0.14],
    enhSp: [0.05, 0.09],
  },
  MELEE_DW: {
    key: 'MELEE_DW',
    label: 'DW Melee (Fury/Combat)',
    ap: [0.07, 0.10],
    strMult: 2,
    agi: [0.08, 0.14],
  },
  FERAL_CAT: {
    key: 'FERAL_CAT',
    label: 'Feral Cat DPS',
    ap: [0.06, 0.09],
    strMult: 2,
    agi: [0.16, 0.22],
  },
  HUNTER: {
    key: 'HUNTER',
    label: 'Hunter',
    ap: [0.07, 0.10],
    strMult: 0,
    agi: [0.24, 0.32],
  },
  MAGE: {
    key: 'MAGE',
    label: 'Mage',
    sp: [0.25, 0.35],
    intPerPoint: [0.04, 0.09],
  },
  SHADOW_PRIEST: {
    key: 'SHADOW_PRIEST',
    label: 'Shadow Priest',
    sp: [0.18, 0.28],
    intPerPoint: [0.03, 0.07],
  },
  WARLOCK: {
    key: 'WARLOCK',
    label: 'Affliction Warlock',
    sp: [0.15, 0.25],
    intPerPoint: [0.03, 0.06],
  },
  CASTER_OTHER: {
    key: 'CASTER_OTHER',
    label: 'Elemental / Balance Caster',
    sp: [0.20, 0.30],
    intPerPoint: [0.03, 0.07],
  },
  HEALER: {
    key: 'HEALER',
    label: 'Healer (eHPS after 20-40% overheal)',
    heal: [0.15, 0.30],
    wisdomHps: [0.4, 1.0],
    spiritWristHps: [0.4, 0.8],
  },
  TANK: {
    key: 'TANK',
    label: 'Tank (Mitigation / Survivability)',
  },
};

export const NON_MANA_CLASSES = new Set(['Warrior', 'Rogue']);

export function round2(n) {
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100) / 100;
}

export function round1(n) {
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 10) / 10;
}

export function midOf(low, high) {
  return (low + high) / 2;
}

export function makeRange(low, high) {
  const safeLow = round2(Math.max(0, low));
  const safeHigh = round2(Math.max(safeLow, high));
  return { low: safeLow, mid: round2((safeLow + safeHigh) / 2), high: safeHigh };
}

export function scaleRange([low, high], qty) {
  return makeRange(low * qty, high * qty);
}

export function emptySurv() {
  return { stamina: 0, hp: 0, armor: 0, defense: 0, intellect: 0, mana: 0, spirit: 0, minorSpeed: 0 };
}

export function makeSurv({ stamina = 0, armor = 0, defense = 0, intellect = 0, spirit = 0, minorSpeed = 0 } = {}) {
  const safeStam = Math.max(0, Math.round(stamina));
  const safeInt = Math.max(0, Math.round(intellect));
  return {
    stamina: safeStam,
    hp: safeStam * 10,
    armor: Math.max(0, Math.round(armor)),
    defense: Math.max(0, Math.round(defense)),
    intellect: safeInt,
    mana: safeInt * 15,
    spirit: Math.max(0, Math.round(spirit)),
    minorSpeed: Math.max(0, Math.round(minorSpeed)),
  };
}

export function accumulateSurv(target, src) {
  if (!src) return;
  target.stamina += src.stamina || 0;
  target.hp = target.stamina * 10;
  target.armor += src.armor || 0;
  target.defense += src.defense || 0;
  target.intellect += src.intellect || 0;
  target.mana = target.intellect * 15;
  target.spirit += src.spirit || 0;
  target.minorSpeed += src.minorSpeed || 0;
}

export function makeOption({
  enchantName,
  statGain,
  dps = { low: 0, mid: 0, high: 0 },
  hps = { low: 0, mid: 0, high: 0 },
  gold = [0, 0],
  surv = {},
  tag = null,
  note = null,
}) {
  const gLow = round1(gold[0]);
  const gHigh = round1(Math.max(gold[0], gold[1]));
  return {
    enchantName,
    statGain,
    dpsLow: round2(dps.low),
    dpsMid: round2(dps.mid),
    dpsHigh: round2(dps.high),
    hpsLow: round2(hps.low),
    hpsMid: round2(hps.mid),
    hpsHigh: round2(hps.high),
    goldLow: gLow,
    goldMid: round1(midOf(gLow, gHigh)),
    goldHigh: gHigh,
    surv: makeSurv(surv),
    tag,
    note,
  };
}

export function emptyTotals() {
  return {
    dpsLow: 0, dpsMid: 0, dpsHigh: 0,
    hpsLow: 0, hpsMid: 0, hpsHigh: 0,
    goldLow: 0, goldMid: 0, goldHigh: 0,
    surv: emptySurv(),
  };
}

export function accumulateTotals(totals, option) {
  totals.dpsLow = round2(totals.dpsLow + option.dpsLow);
  totals.dpsMid = round2(totals.dpsMid + option.dpsMid);
  totals.dpsHigh = round2(totals.dpsHigh + option.dpsHigh);
  totals.hpsLow = round2(totals.hpsLow + option.hpsLow);
  totals.hpsMid = round2(totals.hpsMid + option.hpsMid);
  totals.hpsHigh = round2(totals.hpsHigh + option.hpsHigh);
  totals.goldLow = round1(totals.goldLow + option.goldLow);
  totals.goldMid = round1(totals.goldMid + option.goldMid);
  totals.goldHigh = round1(totals.goldHigh + option.goldHigh);
  accumulateSurv(totals.surv, option.surv);
}

export function parseUpgradeExistingSp(currentEnchant) {
  if (!currentEnchant) return 0;
  const match = String(currentEnchant).match(/spell power \+(\d+)/i);
  return match ? Number(match[1]) : 0;
}

export function parseUpgradeExistingArmor(currentEnchant) {
  if (!currentEnchant) return 0;
  const match = String(currentEnchant).match(/armor \+(\d+)/i);
  return match ? Number(match[1]) : 0;
}

function buildCasterProfile(className, specLabel) {
  let coeffKey = 'CASTER_OTHER';
  let schoolLabel = 'Spell';
  if (className === 'Mage') coeffKey = 'MAGE';
  else if (className === 'Priest' || specLabel.includes('shadow')) {
    coeffKey = 'SHADOW_PRIEST';
    schoolLabel = 'Shadow';
  } else if (className === 'Warlock') {
    coeffKey = 'WARLOCK';
    schoolLabel = 'Shadow';
  }
  const c = SPEC_COEFFICIENTS[coeffKey];
  return {
    key: c.key, category: 'CASTER', label: c.label, className,
    sp: c.sp, intPerPoint: c.intPerPoint, schoolLabel,
    isTank: false, isHealer: false, isDps: true,
  };
}

function buildPhysicalProfile(className, specLabel, weaponGroup, player) {
  if (className === 'Druid' || specLabel.includes('feral')) {
    const c = SPEC_COEFFICIENTS.FERAL_CAT;
    return {
      key: c.key, category: 'PHYSICAL', label: c.label, className,
      ap: c.ap, str: [c.ap[0] * 2, c.ap[1] * 2], agi: c.agi,
      isTank: false, isHealer: false, isDps: true,
    };
  }
  if (className === 'Rogue') {
    const ap = SPEC_COEFFICIENTS.MELEE_DW.ap;
    return {
      key: 'ROGUE_DW', category: 'PHYSICAL', label: 'Rogue (DW Combat)', className,
      ap, str: [ap[0], ap[1]], agi: [0.16, 0.22],
      isTank: false, isHealer: false, isDps: true,
    };
  }
  const isDw = weaponGroup === 'DW';
  const c = isDw ? SPEC_COEFFICIENTS.MELEE_DW : SPEC_COEFFICIENTS.MELEE_2H;
  return {
    key: c.key, category: 'PHYSICAL', label: c.label, className,
    ap: c.ap, str: [c.ap[0] * 2, c.ap[1] * 2], agi: c.agi,
    enhSp: !isDw && player?.isEnhancementShaman ? c.enhSp : null,
    isTank: false, isHealer: false, isDps: true,
  };
}

const BASE_ROLE_PROFILES = {
  [ROLES.TANK]: (className) => ({
    key: 'TANK', category: 'MITIGATION', label: SPEC_COEFFICIENTS.TANK.label, className,
    isTank: true, isHealer: false, isDps: false,
  }),
  [ROLES.HEALER]: (className) => ({
    key: 'HEALER', category: 'HEALER', label: SPEC_COEFFICIENTS.HEALER.label, className,
    heal: SPEC_COEFFICIENTS.HEALER.heal,
    wisdomHps: SPEC_COEFFICIENTS.HEALER.wisdomHps,
    spiritWristHps: SPEC_COEFFICIENTS.HEALER.spiritWristHps,
    isTank: false, isHealer: true, isDps: false,
  }),
  [ROLES.HUNTER]: (className) => ({
    key: 'HUNTER', category: 'PHYSICAL', label: SPEC_COEFFICIENTS.HUNTER.label, className,
    ap: SPEC_COEFFICIENTS.HUNTER.ap, str: [0, 0], agi: SPEC_COEFFICIENTS.HUNTER.agi,
    isTank: false, isHealer: false, isDps: true,
  }),
};

/**
 * Resolves verified Classic 60 / WoW Forever spec throughput profile for a scored player.
 */
export function detectSpecProfile(player) {
  const role = player?.role || ROLES.MELEE;
  const className = player?.className || 'Unknown';
  const specLabel = String(player?.specLabel || '').toLowerCase();
  const weaponGroup = player?.weaponGroup || '2H';

  if (BASE_ROLE_PROFILES[role]) return BASE_ROLE_PROFILES[role](className);
  if (role === ROLES.CASTER) return buildCasterProfile(className, specLabel);
  return buildPhysicalProfile(className, specLabel, weaponGroup, player);
}
