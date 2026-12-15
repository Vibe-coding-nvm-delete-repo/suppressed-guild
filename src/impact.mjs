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
    strMult: 2, // overridden to 1 for Rogue
    agi: [0.08, 0.14], // overridden to [0.16, 0.22] for Rogue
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

function round2(n) {
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100) / 100;
}

function round1(n) {
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 10) / 10;
}

function midOf(low, high) {
  return (low + high) / 2;
}

function makeRange(low, high) {
  const safeLow = round2(Math.max(0, low));
  const safeHigh = round2(Math.max(safeLow, high));
  return {
    low: safeLow,
    mid: round2((safeLow + safeHigh) / 2),
    high: safeHigh,
  };
}

function scaleRange([low, high], qty) {
  return makeRange(low * qty, high * qty);
}

/**
 * Resolves verified Classic 60 / WoW Forever spec throughput profile for a scored player.
 */
export function detectSpecProfile(player) {
  const role = player?.role || ROLES.MELEE;
  const className = player?.className || 'Unknown';
  const specLabel = String(player?.specLabel || '').toLowerCase();
  const weaponGroup = player?.weaponGroup || '2H';

  if (role === ROLES.TANK) {
    return {
      key: 'TANK',
      category: 'MITIGATION',
      label: SPEC_COEFFICIENTS.TANK.label,
      className,
      isTank: true,
      isHealer: false,
      isDps: false,
    };
  }

  if (role === ROLES.HEALER) {
    return {
      key: 'HEALER',
      category: 'HEALER',
      label: SPEC_COEFFICIENTS.HEALER.label,
      className,
      heal: SPEC_COEFFICIENTS.HEALER.heal,
      wisdomHps: SPEC_COEFFICIENTS.HEALER.wisdomHps,
      spiritWristHps: SPEC_COEFFICIENTS.HEALER.spiritWristHps,
      isTank: false,
      isHealer: true,
      isDps: false,
    };
  }

  if (role === ROLES.HUNTER) {
    return {
      key: 'HUNTER',
      category: 'PHYSICAL',
      label: SPEC_COEFFICIENTS.HUNTER.label,
      className,
      ap: SPEC_COEFFICIENTS.HUNTER.ap,
      str: [0, 0],
      agi: SPEC_COEFFICIENTS.HUNTER.agi,
      isTank: false,
      isHealer: false,
      isDps: true,
    };
  }

  if (role === ROLES.CASTER) {
    if (className === 'Mage') {
      return {
        key: 'MAGE',
        category: 'CASTER',
        label: SPEC_COEFFICIENTS.MAGE.label,
        className,
        sp: SPEC_COEFFICIENTS.MAGE.sp,
        intPerPoint: SPEC_COEFFICIENTS.MAGE.intPerPoint,
        schoolLabel: 'Spell',
        isTank: false,
        isHealer: false,
        isDps: true,
      };
    }
    if (className === 'Priest' || specLabel.includes('shadow')) {
      return {
        key: 'SHADOW_PRIEST',
        category: 'CASTER',
        label: SPEC_COEFFICIENTS.SHADOW_PRIEST.label,
        className,
        sp: SPEC_COEFFICIENTS.SHADOW_PRIEST.sp,
        intPerPoint: SPEC_COEFFICIENTS.SHADOW_PRIEST.intPerPoint,
        schoolLabel: 'Shadow',
        isTank: false,
        isHealer: false,
        isDps: true,
      };
    }
    if (className === 'Warlock') {
      return {
        key: 'WARLOCK',
        category: 'CASTER',
        label: SPEC_COEFFICIENTS.WARLOCK.label,
        className,
        sp: SPEC_COEFFICIENTS.WARLOCK.sp,
        intPerPoint: SPEC_COEFFICIENTS.WARLOCK.intPerPoint,
        schoolLabel: 'Shadow',
        isTank: false,
        isHealer: false,
        isDps: true,
      };
    }
    return {
      key: 'CASTER_OTHER',
      category: 'CASTER',
      label: SPEC_COEFFICIENTS.CASTER_OTHER.label,
      className,
      sp: SPEC_COEFFICIENTS.CASTER_OTHER.sp,
      intPerPoint: SPEC_COEFFICIENTS.CASTER_OTHER.intPerPoint,
      schoolLabel: 'Spell',
      isTank: false,
      isHealer: false,
      isDps: true,
    };
  }

  // MELEE
  if (className === 'Druid' || specLabel.includes('feral')) {
    return {
      key: 'FERAL_CAT',
      category: 'PHYSICAL',
      label: SPEC_COEFFICIENTS.FERAL_CAT.label,
      className,
      ap: SPEC_COEFFICIENTS.FERAL_CAT.ap,
      str: [SPEC_COEFFICIENTS.FERAL_CAT.ap[0] * 2, SPEC_COEFFICIENTS.FERAL_CAT.ap[1] * 2],
      agi: SPEC_COEFFICIENTS.FERAL_CAT.agi,
      isTank: false,
      isHealer: false,
      isDps: true,
    };
  }

  if (className === 'Rogue') {
    const ap = SPEC_COEFFICIENTS.MELEE_DW.ap;
    return {
      key: 'ROGUE_DW',
      category: 'PHYSICAL',
      label: 'Rogue (DW Combat)',
      className,
      ap,
      str: [ap[0], ap[1]], // 1 AP per Strength for Rogue
      agi: [0.16, 0.22],
      isTank: false,
      isHealer: false,
      isDps: true,
    };
  }

  if (weaponGroup === 'DW') {
    const ap = SPEC_COEFFICIENTS.MELEE_DW.ap;
    return {
      key: 'MELEE_DW',
      category: 'PHYSICAL',
      label: SPEC_COEFFICIENTS.MELEE_DW.label,
      className,
      ap,
      str: [ap[0] * 2, ap[1] * 2],
      agi: SPEC_COEFFICIENTS.MELEE_DW.agi,
      isTank: false,
      isHealer: false,
      isDps: true,
    };
  }

  const ap = SPEC_COEFFICIENTS.MELEE_2H.ap;
  return {
    key: 'MELEE_2H',
    category: 'PHYSICAL',
    label: SPEC_COEFFICIENTS.MELEE_2H.label,
    className,
    ap,
    str: [ap[0] * 2, ap[1] * 2],
    agi: SPEC_COEFFICIENTS.MELEE_2H.agi,
    enhSp: player?.isEnhancementShaman ? SPEC_COEFFICIENTS.MELEE_2H.enhSp : null,
    isTank: false,
    isHealer: false,
    isDps: true,
  };
}

function emptySurv() {
  return {
    stamina: 0,
    hp: 0,
    armor: 0,
    defense: 0,
    intellect: 0,
    mana: 0,
    spirit: 0,
    minorSpeed: 0,
  };
}

function makeSurv({
  stamina = 0,
  armor = 0,
  defense = 0,
  intellect = 0,
  spirit = 0,
  minorSpeed = 0,
} = {}) {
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

function accumulateSurv(target, src) {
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

const NON_MANA_CLASSES = new Set(['Warrior', 'Rogue']);

function makeOption({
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
  const gMid = round1(midOf(gLow, gHigh));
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
    goldMid: gMid,
    goldHigh: gHigh,
    surv: makeSurv(surv),
    tag,
    note,
  };
}

function parseUpgradeExistingSp(currentEnchant) {
  if (!currentEnchant) return 0;
  const match = String(currentEnchant).match(/spell power \+(\d+)/i);
  return match ? Number(match[1]) : 0;
}

function parseUpgradeExistingArmor(currentEnchant) {
  if (!currentEnchant) return 0;
  const match = String(currentEnchant).match(/armor \+(\d+)/i);
  return match ? Number(match[1]) : 0;
}

/**
 * Computes Cheap Minimum vs Most Expensive BiS impact for ONE missing/upgradeable slot.
 * Strictly returns null if slot is not applicable or verdict === 'OK' (no double-counting).
 */
export function computeSlotImpact(slotObj, player, spec = detectSpecProfile(player)) {
  if (!slotObj || !slotObj.applicable || slotObj.verdict === 'OK') {
    return null;
  }

  const slot = slotObj.slot;
  const currentEnchant = slotObj.currentEnchant || null;
  const existingArmor = parseUpgradeExistingArmor(currentEnchant);
  const netKitArmor = Math.max(0, 40 - existingArmor);
  const netCloakArmor = Math.max(0, 70 - existingArmor);
  const playerUsesMana = !NON_MANA_CLASSES.has(spec.className);
  let cheap = null;
  let bis = null;

  // TANK: all non-OK slots yield 0 DPS / 0 HPS (Mitigation / Survivability)
  if (spec.isTank) {
    if (slot === 'NECK') {
      const opt = makeOption({
        enchantName: 'Defense +5',
        statGain: '+5 Defense',
        gold: [15, 25],
        surv: { defense: 5 },
        tag: "Merchant's Favor",
        note: 'Mitigation / Survivability (0 DPS)',
      });
      cheap = opt;
      bis = { ...opt, surv: { ...opt.surv } };
    } else if (slot === 'BACK') {
      const opt = makeOption({
        enchantName: 'Armor +70 (Superior Defense)',
        statGain: '+70 Armor',
        gold: [4, 6],
        surv: { armor: netCloakArmor },
        note: 'Mitigation / Survivability (0 DPS)',
      });
      cheap = opt;
      bis = { ...opt, surv: { ...opt.surv } };
    } else if (slot === 'CHEST' || slot === 'LEGS' || slot === 'HANDS' || slot === 'FEET') {
      const opt = makeOption({
        enchantName: 'Rugged Armor Kit',
        statGain: existingArmor > 0 ? `+5 Stamina, +${netKitArmor} net Armor` : '+5 Stamina, +40 Armor',
        gold: [6, 8],
        surv: { stamina: 5, armor: netKitArmor },
        note: 'Mitigation / Survivability (0 DPS)',
      });
      cheap = opt;
      bis = { ...opt, surv: { ...opt.surv } };
    } else if (slot === 'WRIST') {
      cheap = makeOption({
        enchantName: 'Stamina +7 / Defense +7',
        statGain: '+7 Stamina or +7 Defense',
        gold: [8, 12],
        surv: { stamina: 7 },
        note: 'Mitigation / Survivability (0 DPS)',
      });
      bis = makeOption({
        enchantName: 'Superior Stamina (+9 Stam)',
        statGain: '+9 Stamina',
        gold: [20, 30],
        surv: { stamina: 9 },
        note: 'Mitigation / Survivability (0 DPS)',
      });
    } else if (slot === 'MAIN_HAND') {
      cheap = makeOption({
        enchantName: 'Fiery Weapon / Recovery',
        statGain: 'Threat / Survivability',
        gold: [10, 14],
        note: 'Mitigation / Threat',
      });
      bis = makeOption({
        enchantName: 'Crusader / +15 Agility',
        statGain: 'Mitigation + Threat',
        gold: [60, 85],
        note: 'Mitigation / Threat',
      });
    } else if (slot === 'OFF_HAND') {
      const opt = makeOption({
        enchantName: 'Greater Stamina (+7 Stam)',
        statGain: '+7 Stamina',
        gold: [8, 12],
        surv: { stamina: 7 },
        note: 'Mitigation / Survivability (0 DPS)',
      });
      cheap = opt;
      bis = { ...opt, surv: { ...opt.surv } };
    }
  } else if (spec.isHealer) {
    switch (slot) {
      case 'NECK': {
        const hps = scaleRange(spec.heal, 11);
        const opt = makeOption({
          enchantName: 'Healing Power +11',
          statGain: '+11 Healing, +4 Spell Dmg',
          hps,
          gold: [15, 25],
          tag: "Merchant's Favor",
        });
        cheap = opt;
        bis = { ...opt, surv: { ...opt.surv } };
        break;
      }
      case 'BACK': {
        const opt = makeOption({
          enchantName: 'Armor +70 (Superior Defense)',
          statGain: '+70 Armor',
          gold: [4, 6],
          surv: { armor: netCloakArmor },
          note: 'Mitigation only (0 eHPS)',
        });
        cheap = opt;
        bis = { ...opt, surv: { ...opt.surv } };
        break;
      }
      case 'CHEST': {
        cheap = makeOption({
          enchantName: 'Mystic Rugged Armor Kit',
          statGain: existingArmor > 0 ? `+6 SP/Heal, +${netKitArmor} net Armor` : '+6 Spell/Healing Power, +40 Armor',
          hps: scaleRange(spec.heal, 6),
          gold: [6, 8],
          surv: { armor: netKitArmor },
        });
        bis = makeOption({
          enchantName: 'Major Intellect (+10 Int) / Greater Stats',
          statGain: '+10 Intellect (mana sustain)',
          hps: makeRange(0.4, 1.0),
          gold: [12, 18],
          surv: { intellect: 10 },
          note: 'Mana sustain on long fights',
        });
        break;
      }
      case 'WRIST': {
        cheap = makeOption({
          enchantName: 'Spirit +7 / +9',
          statGain: '+7 to +9 Spirit (regen)',
          hps: makeRange(spec.spiritWristHps[0], spec.spiritWristHps[1]),
          gold: [8, 12],
          surv: { spirit: 7 },
          note: 'Mana regen sustain',
        });
        bis = makeOption({
          enchantName: 'Healing Power +24',
          statGain: '+24 Healing Power',
          hps: scaleRange(spec.heal, 24),
          gold: [35, 55],
        });
        break;
      }
      case 'HANDS': {
        const prevNote = currentEnchant ? `Replaces ${currentEnchant}` : null;
        cheap = makeOption({
          enchantName: 'Mystic Rugged Armor Kit',
          statGain: existingArmor > 0 ? `+6 Heal/SP, +${netKitArmor} net Armor` : '+6 Healing/Spell Power, +40 Armor',
          hps: scaleRange(spec.heal, 6),
          gold: [6, 8],
          surv: { armor: netKitArmor },
          note: prevNote,
        });
        bis = makeOption({
          enchantName: 'Healing Power +30',
          statGain: '+30 Healing Power',
          hps: scaleRange(spec.heal, 30),
          gold: [55, 75],
          note: prevNote,
        });
        break;
      }
      case 'LEGS': {
        const opt = makeOption({
          enchantName: 'Mystic Rugged Armor Kit',
          statGain: existingArmor > 0 ? `+6 Heal/SP, +${netKitArmor} net Armor` : '+6 Healing/Spell Power, +40 Armor',
          hps: scaleRange(spec.heal, 6),
          gold: [6, 8],
          surv: { armor: netKitArmor },
        });
        cheap = opt;
        bis = { ...opt, surv: { ...opt.surv } };
        break;
      }
      case 'FEET': {
        cheap = makeOption({
          enchantName: 'Minor Speed Increase',
          statGain: '+8% Run Speed (uptime)',
          hps: makeRange(0, 0),
          gold: [6, 8],
          surv: { minorSpeed: 1 },
          note: '0 raw sheet eHPS; raid positioning uptime',
        });
        bis = makeOption({
          enchantName: 'Mystic Rugged Armor Kit',
          statGain: existingArmor > 0 ? `+6 Heal/SP, +${netKitArmor} net Armor` : '+6 Healing/Spell Power, +40 Armor',
          hps: scaleRange(spec.heal, 6),
          gold: [6, 8],
          surv: { armor: netKitArmor },
          note: 'Throughput kit (or Minor Speed for movement)',
        });
        break;
      }
      case 'MAIN_HAND': {
        cheap = makeOption({
          enchantName: 'Insight',
          statGain: 'Healer mana/regen proc',
          hps: makeRange(1.5, 3.5),
          gold: [9, 15],
          tag: 'est.',
          note: 'Estimated sustain eHPS',
        });
        bis = makeOption({
          enchantName: 'Healing Power +55',
          statGain: '+55 Healing Power',
          hps: scaleRange(spec.heal, 55),
          gold: [80, 110],
        });
        break;
      }
      case 'OFF_HAND': {
        const opt = makeOption({
          enchantName: 'Wisdom',
          statGain: '+6 Intellect, +5 Spirit',
          hps: makeRange(spec.wisdomHps[0], spec.wisdomHps[1]),
          gold: [30, 40],
          surv: { intellect: 6, spirit: 5 },
          note: 'Mana sustain (0 raw burst eHPS)',
        });
        cheap = opt;
        bis = { ...opt, surv: { ...opt.surv } };
        break;
      }
    }
  } else if (spec.category === 'CASTER') {
    switch (slot) {
      case 'NECK': {
        const opt = makeOption({
          enchantName: 'Spell Power +6',
          statGain: '+6 Spell Power',
          dps: scaleRange(spec.sp, 6),
          gold: [15, 25],
          tag: "Merchant's Favor",
        });
        cheap = opt;
        bis = { ...opt, surv: { ...opt.surv } };
        break;
      }
      case 'BACK': {
        const opt = makeOption({
          enchantName: 'Armor +70 (Superior Defense)',
          statGain: '+70 Armor',
          gold: [4, 6],
          surv: { armor: netCloakArmor },
          note: 'Mitigation only (0 DPS)',
        });
        cheap = opt;
        bis = { ...opt, surv: { ...opt.surv } };
        break;
      }
      case 'CHEST': {
        const existingSp = slotObj.verdict === 'UPGRADEABLE' ? parseUpgradeExistingSp(currentEnchant) : 0;
        const netSp = Math.max(0, 6 - existingSp);
        const note = existingSp > 0 ? `Upgrade from +${existingSp} SP, +${existingArmor} Armor (+${netSp} net SP, +${netKitArmor} net Armor)` : null;
        const opt = makeOption({
          enchantName: 'Mystic Rugged Armor Kit',
          statGain: existingSp > 0 ? `+${netSp} net SP, +${netKitArmor} net Armor` : '+6 Spell Power, +40 Armor',
          dps: scaleRange(spec.sp, netSp),
          gold: [6, 8],
          surv: { armor: netKitArmor },
          note,
        });
        cheap = opt;
        bis = { ...opt, surv: { ...opt.surv } };
        break;
      }
      case 'WRIST': {
        const note = currentEnchant ? `Upgrade from ${currentEnchant}` : null;
        cheap = makeOption({
          enchantName: 'Greater Intellect (+7 Int)',
          statGain: '+7 Intellect (crit + mana)',
          dps: scaleRange(spec.intPerPoint, 7),
          gold: [8, 12],
          surv: { intellect: 7 },
          note,
        });
        bis = makeOption({
          enchantName: 'Greater Spellpower +16',
          statGain: '+16 Spell Power',
          dps: scaleRange(spec.sp, 16),
          gold: [45, 65],
          note,
        });
        break;
      }
      case 'HANDS': {
        cheap = makeOption({
          enchantName: 'Mystic Rugged Armor Kit',
          statGain: existingArmor > 0 ? `+6 SP, +${netKitArmor} net Armor` : '+6 Spell Power, +40 Armor',
          dps: scaleRange(spec.sp, 6),
          gold: [6, 8],
          surv: { armor: netKitArmor },
        });
        const schoolName =
          spec.key === 'SHADOW_PRIEST'
            ? 'Shadow Power +20'
            : spec.key === 'MAGE'
              ? 'Fire/Frost Power +20'
              : 'Shadow Power +20';
        bis = makeOption({
          enchantName: schoolName,
          statGain: '+20 School Spell Power',
          dps: scaleRange(spec.sp, 20),
          gold: [65, 95],
        });
        break;
      }
      case 'LEGS': {
        const opt = makeOption({
          enchantName: 'Mystic Rugged Armor Kit',
          statGain: existingArmor > 0 ? `+6 SP, +${netKitArmor} net Armor` : '+6 Spell Power, +40 Armor',
          dps: scaleRange(spec.sp, 6),
          gold: [6, 8],
          surv: { armor: netKitArmor },
        });
        cheap = opt;
        bis = { ...opt, surv: { ...opt.surv } };
        break;
      }
      case 'FEET': {
        cheap = makeOption({
          enchantName: 'Minor Speed Increase',
          statGain: '+8% Run Speed (uptime)',
          dps: makeRange(0, 0),
          gold: [6, 8],
          surv: { minorSpeed: 1 },
          note: '0 raw sheet DPS; raid positioning uptime',
        });
        bis = makeOption({
          enchantName: 'Mystic Rugged Armor Kit',
          statGain: existingArmor > 0 ? `+6 SP, +${netKitArmor} net Armor` : '+6 Spell Power, +40 Armor',
          dps: scaleRange(spec.sp, 6),
          gold: [6, 8],
          surv: { armor: netKitArmor },
          note: 'Raw SP kit (or Minor Speed for movement)',
        });
        break;
      }
      case 'MAIN_HAND': {
        cheap = makeOption({
          enchantName: 'Revelation',
          statGain: 'Caster spell/mana proc',
          dps: makeRange(5.0, 9.0),
          gold: [9, 15],
          tag: 'est. post-nerf',
          note: 'Conservative post-nerf estimate',
        });
        bis = makeOption({
          enchantName: 'Spell Power +30',
          statGain: '+30 Spell Power',
          dps: scaleRange(spec.sp, 30),
          gold: [70, 100],
        });
        break;
      }
      case 'OFF_HAND': {
        const opt = makeOption({
          enchantName: 'Wisdom',
          statGain: '+6 Intellect, +5 Spirit',
          dps: scaleRange(spec.intPerPoint, 6),
          gold: [30, 40],
          surv: { intellect: 6, spirit: 5 },
          note: 'Crit + mana sustain',
        });
        cheap = opt;
        bis = { ...opt, surv: { ...opt.surv } };
        break;
      }
    }
  } else {
    // PHYSICAL (Melee & Hunter)
    switch (slot) {
      case 'NECK': {
        if (spec.key === 'HUNTER') {
          const opt = makeOption({
            enchantName: 'Agility +5',
            statGain: '+5 Agility',
            dps: scaleRange(spec.agi, 5),
            gold: [15, 25],
            tag: "Merchant's Favor",
          });
          cheap = opt;
          bis = { ...opt, surv: { ...opt.surv } };
        } else if (spec.key === 'ROGUE_DW') {
          cheap = makeOption({
            enchantName: 'Strength +5',
            statGain: '+5 Strength (+5 AP)',
            dps: scaleRange(spec.str, 5),
            gold: [15, 25],
            tag: "Merchant's Favor",
          });
          bis = makeOption({
            enchantName: 'Agility +5',
            statGain: '+5 Agility',
            dps: scaleRange(spec.agi, 5),
            gold: [15, 25],
            tag: "Merchant's Favor",
          });
        } else {
          const opt = makeOption({
            enchantName: 'Strength +5',
            statGain: '+5 Strength (+10 AP)',
            dps: scaleRange(spec.str, 5),
            gold: [15, 25],
            tag: "Merchant's Favor",
          });
          cheap = opt;
          bis = { ...opt, surv: { ...opt.surv } };
        }
        break;
      }
      case 'BACK': {
        const opt = makeOption({
          enchantName: 'Agility +3 (Lesser Agility)',
          statGain: '+3 Agility',
          dps: scaleRange(spec.agi, 3),
          gold: [4, 6],
        });
        cheap = opt;
        bis = { ...opt, surv: { ...opt.surv } };
        break;
      }
      case 'CHEST': {
        cheap = makeOption({
          enchantName: 'Forceful Rugged Armor Kit',
          statGain: existingArmor > 0 ? `+10 AP, +${netKitArmor} net Armor` : '+10 Attack Power, +40 Armor',
          dps: scaleRange(spec.ap, 10),
          gold: [6, 8],
          surv: { armor: netKitArmor },
        });
        // Greater Stats (+4 All Stats)
        const gsLow = 4 * spec.str[0] + 4 * spec.agi[0];
        const gsHigh = 4 * spec.str[1] + 4 * spec.agi[1];
        bis = makeOption({
          enchantName: 'Greater Stats (+4 All Stats)',
          statGain: playerUsesMana ? '+4 Str, +4 Agi (+4 Stam/Int/Spi)' : '+4 Str, +4 Agi (+4 Stam/Spi)',
          dps: makeRange(gsLow, gsHigh),
          gold: [55, 75],
          surv: {
            stamina: 4,
            intellect: playerUsesMana ? 4 : 0,
            spirit: 4,
          },
        });
        break;
      }
      case 'WRIST': {
        if (spec.key === 'HUNTER') {
          cheap = makeOption({
            enchantName: 'Agility +5',
            statGain: '+5 Agility',
            dps: scaleRange(spec.agi, 5),
            gold: [8, 12],
          });
          bis = makeOption({
            enchantName: 'Agility +9',
            statGain: '+9 Agility',
            dps: scaleRange(spec.agi, 9),
            gold: [28, 42],
          });
        } else {
          cheap = makeOption({
            enchantName: 'Strength +7',
            statGain: spec.key === 'ROGUE_DW' ? '+7 Strength (+7 AP)' : '+7 Strength (+14 AP)',
            dps: scaleRange(spec.str, 7),
            gold: [8, 12],
          });
          bis = makeOption({
            enchantName: 'Superior Strength +9',
            statGain: spec.key === 'ROGUE_DW' ? '+9 Strength (+9 AP)' : '+9 Strength (+18 AP)',
            dps: scaleRange(spec.str, 9),
            gold: [28, 42],
          });
        }
        break;
      }
      case 'HANDS': {
        cheap = makeOption({
          enchantName: 'Forceful Rugged Armor Kit',
          statGain: existingArmor > 0 ? `+10 AP, +${netKitArmor} net Armor` : '+10 Attack Power, +40 Armor',
          dps: scaleRange(spec.ap, 10),
          gold: [6, 8],
          surv: { armor: netKitArmor },
        });
        if (spec.key === 'HUNTER' || spec.key === 'ROGUE_DW') {
          bis = makeOption({
            enchantName: 'Agility +10',
            statGain: '+10 Agility',
            dps: scaleRange(spec.agi, 10),
            gold: [35, 55],
          });
        } else {
          bis = makeOption({
            enchantName: 'Strength +10',
            statGain: '+10 Strength (+20 AP)',
            dps: scaleRange(spec.str, 10),
            gold: [35, 55],
          });
        }
        break;
      }
      case 'LEGS': {
        const existingSp =
          slotObj.verdict === 'UPGRADEABLE' && spec.enhSp ? parseUpgradeExistingSp(currentEnchant) : 0;
        const offsetLow = existingSp * (spec.enhSp ? midOf(spec.enhSp[0], spec.enhSp[1]) : 0);
        const apGain = scaleRange(spec.ap, 10);
        const netDps = makeRange(
          Math.max(0.1, apGain.low - offsetLow),
          Math.max(0.2, apGain.high - offsetLow)
        );
        const note =
          existingSp > 0
            ? `Upgrade from +${existingSp} SP, +${existingArmor} Armor (+${netKitArmor} net Armor)`
            : null;
        const opt = makeOption({
          enchantName: 'Forceful Rugged Armor Kit',
          statGain:
            existingSp > 0
              ? `+10 AP (replaces +${existingSp} SP), +${netKitArmor} net Armor`
              : '+10 Attack Power, +40 Armor',
          dps: netDps,
          gold: [6, 8],
          surv: { armor: netKitArmor },
          note,
        });
        cheap = opt;
        bis = { ...opt, surv: { ...opt.surv } };
        break;
      }
      case 'FEET': {
        cheap = makeOption({
          enchantName: 'Agility +5',
          statGain: '+5 Agility',
          dps: scaleRange(spec.agi, 5),
          gold: [6, 10],
        });
        bis = makeOption({
          enchantName: 'Greater Agility +7',
          statGain: '+7 Agility',
          dps: scaleRange(spec.agi, 7),
          gold: [20, 30],
        });
        break;
      }
      case 'MAIN_HAND':
      case 'OFF_HAND': {
        if (spec.key === 'HUNTER') {
          const opt = makeOption({
            enchantName: 'Agility +15',
            statGain: '+15 Agility (Hunter stat stick)',
            dps: scaleRange(spec.agi, 15),
            gold: [20, 30],
          });
          cheap = opt;
          bis = { ...opt, surv: { ...opt.surv } };
        } else {
          cheap = makeOption({
            enchantName: 'Fiery Weapon',
            statGain: '40 Fire Damage Proc',
            dps: makeRange(8.0, 15.0),
            gold: [8, 12],
          });
          bis = makeOption({
            enchantName: 'Crusader',
            statGain: '+100 Strength Proc + Heal',
            dps: makeRange(14.0, 24.0),
            gold: [60, 85],
          });
        }
        break;
      }
      case 'RANGED': {
        if (spec.key === 'HUNTER') {
          cheap = makeOption({
            enchantName: 'Deadly Scope (+5 Damage)',
            statGain: '+5 Ranged Weapon Damage',
            dps: makeRange(2.5, 4.0),
            gold: [10, 16],
          });
          bis = makeOption({
            enchantName: 'Sniper Scope (+7 Damage)',
            statGain: '+7 Ranged Weapon Damage',
            dps: makeRange(3.5, 5.5),
            gold: [20, 30],
          });
        }
        break;
      }
    }
  }

  if (!cheap || !bis) {
    return null;
  }

  return {
    slot: slotObj.slot,
    slotLabel: slotObj.slotLabel,
    verdict: slotObj.verdict,
    itemName: slotObj.itemName || null,
    currentEnchant,
    cheap,
    bis,
    deltaGoldMid: round1(Math.max(0, bis.goldMid - cheap.goldMid)),
  };
}

function emptyTotals() {
  return {
    dpsLow: 0,
    dpsMid: 0,
    dpsHigh: 0,
    hpsLow: 0,
    hpsMid: 0,
    hpsHigh: 0,
    goldLow: 0,
    goldMid: 0,
    goldHigh: 0,
    surv: emptySurv(),
  };
}

function accumulateTotals(totals, option) {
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

/**
 * Computes player-level Cheap vs BiS DPS/HPS & Gold Cost impact across missing/upgradeable slots ONLY.
 */
export function computePlayerImpact(player) {
  if (!player || player.status !== 'OK' || !Array.isArray(player.slots)) {
    return {
      specKey: 'UNKNOWN',
      specProfileLabel: 'Unverified',
      primaryMetric: 'DPS',
      missingSlotsCount: 0,
      slotBreakdown: [],
      cheap: emptyTotals(),
      bis: emptyTotals(),
      deltaGoldLow: 0,
      deltaGoldMid: 0,
      deltaGoldHigh: 0,
      dpsPer100gCheap: 0,
      dpsPer100gBis: 0,
      hpsPer100gCheap: 0,
      hpsPer100gBis: 0,
      valuePer100gCheap: 0,
      valuePer100gBis: 0,
      fightExtraDmgCheapMid: 0,
      fightExtraDmgBisMid: 0,
      fightExtraHealCheapMid: 0,
      fightExtraHealBisMid: 0,
    };
  }

  const spec = detectSpecProfile(player);
  const slotBreakdown = [];
  const cheap = emptyTotals();
  const bis = emptyTotals();

  for (const slotObj of player.slots) {
    const slotImpact = computeSlotImpact(slotObj, player, spec);
    if (!slotImpact) continue;
    slotBreakdown.push(slotImpact);
    accumulateTotals(cheap, slotImpact.cheap);
    accumulateTotals(bis, slotImpact.bis);
  }

  const dpsPer100gCheap = cheap.goldMid > 0 ? round2((cheap.dpsMid / cheap.goldMid) * 100) : 0;
  const dpsPer100gBis = bis.goldMid > 0 ? round2((bis.dpsMid / bis.goldMid) * 100) : 0;
  const hpsPer100gCheap = cheap.goldMid > 0 ? round2((cheap.hpsMid / cheap.goldMid) * 100) : 0;
  const hpsPer100gBis = bis.goldMid > 0 ? round2((bis.hpsMid / bis.goldMid) * 100) : 0;

  const primaryMetric = spec.isTank ? 'MITIGATION' : spec.isHealer ? 'HPS' : 'DPS';
  const valuePer100gCheap = primaryMetric === 'HPS' ? hpsPer100gCheap : primaryMetric === 'DPS' ? dpsPer100gCheap : 0;
  const valuePer100gBis = primaryMetric === 'HPS' ? hpsPer100gBis : primaryMetric === 'DPS' ? dpsPer100gBis : 0;

  return {
    specKey: spec.key,
    specProfileLabel: spec.label,
    primaryMetric,
    missingSlotsCount: slotBreakdown.length,
    slotBreakdown,
    cheap,
    bis,
    deltaGoldLow: round1(Math.max(0, bis.goldLow - cheap.goldLow)),
    deltaGoldMid: round1(Math.max(0, bis.goldMid - cheap.goldMid)),
    deltaGoldHigh: round1(Math.max(0, bis.goldHigh - cheap.goldHigh)),
    dpsPer100gCheap,
    dpsPer100gBis,
    hpsPer100gCheap,
    hpsPer100gBis,
    valuePer100gCheap,
    valuePer100gBis,
    fightExtraDmgCheapMid: Math.round(cheap.dpsMid * FIGHT_DURATIONS.totalSec),
    fightExtraDmgBisMid: Math.round(bis.dpsMid * FIGHT_DURATIONS.totalSec),
    fightExtraHealCheapMid: Math.round(cheap.hpsMid * FIGHT_DURATIONS.totalSec),
    fightExtraHealBisMid: Math.round(bis.hpsMid * FIGHT_DURATIONS.totalSec),
  };
}

/**
 * Computes raid-wide totals strictly as the sum of verified per-player impacts.
 */
export function computeRaidImpact(players) {
  const safePlayers = Array.isArray(players) ? players : [];
  const cheap = emptyTotals();
  const bis = emptyTotals();
  let totalMissingSlots = 0;

  for (const p of safePlayers) {
    if (p?.status !== 'OK' || !p.impact) continue;
    totalMissingSlots += p.impact.missingSlotsCount || 0;
    cheap.dpsLow = round2(cheap.dpsLow + p.impact.cheap.dpsLow);
    cheap.dpsMid = round2(cheap.dpsMid + p.impact.cheap.dpsMid);
    cheap.dpsHigh = round2(cheap.dpsHigh + p.impact.cheap.dpsHigh);
    cheap.hpsLow = round2(cheap.hpsLow + p.impact.cheap.hpsLow);
    cheap.hpsMid = round2(cheap.hpsMid + p.impact.cheap.hpsMid);
    cheap.hpsHigh = round2(cheap.hpsHigh + p.impact.cheap.hpsHigh);
    cheap.goldLow = round1(cheap.goldLow + p.impact.cheap.goldLow);
    cheap.goldMid = round1(cheap.goldMid + p.impact.cheap.goldMid);
    cheap.goldHigh = round1(cheap.goldHigh + p.impact.cheap.goldHigh);
    accumulateSurv(cheap.surv, p.impact.cheap.surv);

    bis.dpsLow = round2(bis.dpsLow + p.impact.bis.dpsLow);
    bis.dpsMid = round2(bis.dpsMid + p.impact.bis.dpsMid);
    bis.dpsHigh = round2(bis.dpsHigh + p.impact.bis.dpsHigh);
    bis.hpsLow = round2(bis.hpsLow + p.impact.bis.hpsLow);
    bis.hpsMid = round2(bis.hpsMid + p.impact.bis.hpsMid);
    bis.hpsHigh = round2(bis.hpsHigh + p.impact.bis.hpsHigh);
    bis.goldLow = round1(bis.goldLow + p.impact.bis.goldLow);
    bis.goldMid = round1(bis.goldMid + p.impact.bis.goldMid);
    bis.goldHigh = round1(bis.goldHigh + p.impact.bis.goldHigh);
    accumulateSurv(bis.surv, p.impact.bis.surv);
  }

  const cheapPctOfBisDps = bis.dpsMid > 0 ? round1((cheap.dpsMid / bis.dpsMid) * 100) : 0;
  const cheapPctOfBisHps = bis.hpsMid > 0 ? round1((cheap.hpsMid / bis.hpsMid) * 100) : 0;
  const cheapPctOfBisGold = bis.goldMid > 0 ? round1((cheap.goldMid / bis.goldMid) * 100) : 0;

  const bandalarExtraDmgCheap = Math.round(cheap.dpsMid * FIGHT_DURATIONS.bandalarSec);
  const bandalarExtraDmgBis = Math.round(bis.dpsMid * FIGHT_DURATIONS.bandalarSec);
  const oldGloomlurkerExtraDmgCheap = Math.round(cheap.dpsMid * FIGHT_DURATIONS.oldGloomlurkerSec);
  const oldGloomlurkerExtraDmgBis = Math.round(bis.dpsMid * FIGHT_DURATIONS.oldGloomlurkerSec);

  const totalFightExtraDmgCheap = Math.round(cheap.dpsMid * FIGHT_DURATIONS.totalSec);
  const totalFightExtraDmgBis = Math.round(bis.dpsMid * FIGHT_DURATIONS.totalSec);
  const totalFightExtraHealCheap = Math.round(cheap.hpsMid * FIGHT_DURATIONS.totalSec);
  const totalFightExtraHealBis = Math.round(bis.hpsMid * FIGHT_DURATIONS.totalSec);

  return {
    totalMissingSlots,
    minorSpeedCount: cheap.surv.minorSpeed,
    cheap,
    bis,
    deltaGoldLow: round1(Math.max(0, bis.goldLow - cheap.goldLow)),
    deltaGoldMid: round1(Math.max(0, bis.goldMid - cheap.goldMid)),
    deltaGoldHigh: round1(Math.max(0, bis.goldHigh - cheap.goldHigh)),
    cheapPctOfBisDps,
    cheapPctOfBisHps,
    cheapPctOfBisGold,
    fightDurations: FIGHT_DURATIONS,
    projections: {
      bandalarExtraDmgCheap,
      bandalarExtraDmgBis,
      oldGloomlurkerExtraDmgCheap,
      oldGloomlurkerExtraDmgBis,
      totalFightExtraDmgCheap,
      totalFightExtraDmgBis,
      totalFightExtraHealCheap,
      totalFightExtraHealBis,
    },
    marketNote: MARKET_PRICE_NOTE,
  };
}

/**
 * Deterministic comparator for the DPS/HPS & Gold Cost table.
 */
export function compareImpactPlayers(a, b, sortKey = 'default', sortDir = 'desc') {
  const aOk = a?.status === 'OK';
  const bOk = b?.status === 'OK';
  if (aOk !== bOk) return aOk ? -1 : 1;

  const ai = a?.impact || {};
  const bi = b?.impact || {};
  const throughput = (imp) => (imp?.bis?.dpsMid || 0) + (imp?.bis?.hpsMid || 0);
  const cheapThroughput = (imp) => (imp?.cheap?.dpsMid || 0) + (imp?.cheap?.hpsMid || 0);

  if (sortKey === 'default') {
    const diff = throughput(bi) - throughput(ai);
    if (diff !== 0) return diff;
    const cheapDiff = cheapThroughput(bi) - cheapThroughput(ai);
    if (cheapDiff !== 0) return cheapDiff;
    return String(a?.name || '').localeCompare(String(b?.name || ''));
  }

  const dir = sortDir === 'asc' ? 1 : -1;
  let cmp = 0;

  switch (sortKey) {
    case 'name':
      cmp = String(a?.name || '').localeCompare(String(b?.name || '')) * dir;
      break;
    case 'role':
      cmp = String(a?.roleLabel || '').localeCompare(String(b?.roleLabel || '')) * dir;
      break;
    case 'missingSlots':
      cmp = ((ai.missingSlotsCount || 0) - (bi.missingSlotsCount || 0)) * dir;
      break;
    case 'cheapImpact':
      cmp = (cheapThroughput(ai) - cheapThroughput(bi)) * dir;
      break;
    case 'bisImpact':
      cmp = (throughput(ai) - throughput(bi)) * dir;
      break;
    case 'cheapGold':
      cmp = ((ai.cheap?.goldMid || 0) - (bi.cheap?.goldMid || 0)) * dir;
      break;
    case 'bisGold':
      cmp = ((ai.bis?.goldMid || 0) - (bi.bis?.goldMid || 0)) * dir;
      break;
    case 'deltaGold':
      cmp = ((ai.deltaGoldMid || 0) - (bi.deltaGoldMid || 0)) * dir;
      break;
    case 'valuePer100g':
      cmp = ((ai.valuePer100gCheap || 0) - (bi.valuePer100gCheap || 0)) * dir;
      break;
    case 'surv': {
      const survScore = (s) =>
        (s?.armor || 0) + (s?.hp || 0) + (s?.mana || 0) + (s?.defense || 0) * 20 + (s?.spirit || 0) * 2 + (s?.minorSpeed || 0) * 15;
      cmp = (survScore(ai.cheap?.surv) - survScore(bi.cheap?.surv)) * dir;
      break;
    }
    default:
      cmp = 0;
  }

  if (cmp !== 0) return cmp;
  return String(a?.name || '').localeCompare(String(b?.name || ''));
}
