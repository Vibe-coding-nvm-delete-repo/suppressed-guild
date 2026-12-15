import {
  NON_MANA_CLASSES,
  round1,
  midOf,
  makeRange,
  scaleRange,
  makeOption,
  parseUpgradeExistingSp,
  parseUpgradeExistingArmor,
  detectSpecProfile,
} from './impact-tables.mjs';

function sameOption(opt) {
  return { cheap: opt, bis: { ...opt, surv: { ...opt.surv } } };
}

function armorStatText(prefix, existingArmor, netKitArmor, fullArmor = 40) {
  return existingArmor > 0 ? `${prefix}, +${netKitArmor} net Armor` : `${prefix}, +${fullArmor} Armor`;
}

const TANK_KIT_SLOTS = new Set(['CHEST', 'LEGS', 'HANDS', 'FEET']);

const TANK_SLOT_BUILDERS = {
  NECK: () => sameOption(makeOption({
    enchantName: 'Defense +5', statGain: '+5 Defense', gold: [15, 25],
    surv: { defense: 5 }, tag: "Merchant's Favor", note: 'Mitigation / Survivability (0 DPS)',
  })),
  BACK: (ctx) => sameOption(makeOption({
    enchantName: 'Armor +70 (Superior Defense)', statGain: '+70 Armor', gold: [4, 6],
    surv: { armor: ctx.netCloakArmor }, note: 'Mitigation / Survivability (0 DPS)',
  })),
  KIT: (ctx) => sameOption(makeOption({
    enchantName: 'Rugged Armor Kit',
    statGain: armorStatText('+5 Stamina', ctx.existingArmor, ctx.netKitArmor),
    gold: [6, 8], surv: { stamina: 5, armor: ctx.netKitArmor }, note: 'Mitigation / Survivability (0 DPS)',
  })),
  WRIST: () => ({
    cheap: makeOption({
      enchantName: 'Stamina +7 / Defense +7', statGain: '+7 Stamina or +7 Defense',
      gold: [8, 12], surv: { stamina: 7 }, note: 'Mitigation / Survivability (0 DPS)',
    }),
    bis: makeOption({
      enchantName: 'Superior Stamina (+9 Stam)', statGain: '+9 Stamina',
      gold: [20, 30], surv: { stamina: 9 }, note: 'Mitigation / Survivability (0 DPS)',
    }),
  }),
  MAIN_HAND: () => ({
    cheap: makeOption({
      enchantName: 'Fiery Weapon / Recovery', statGain: 'Threat / Survivability',
      gold: [10, 14], note: 'Mitigation / Threat',
    }),
    bis: makeOption({
      enchantName: 'Crusader / +15 Agility', statGain: 'Mitigation + Threat',
      gold: [60, 85], note: 'Mitigation / Threat',
    }),
  }),
  OFF_HAND: () =>
    sameOption(
      makeOption({
        enchantName: 'Greater Stamina (+7 Stam)', statGain: '+7 Stamina',
        gold: [8, 12], surv: { stamina: 7 }, note: 'Mitigation / Survivability (0 DPS)',
      })
    ),
};

const HEALER_SLOT_BUILDERS = {
  NECK: ({ spec }) =>
    sameOption(
      makeOption({
        enchantName: 'Healing Power +11', statGain: '+11 Healing, +4 Spell Dmg',
        hps: scaleRange(spec.heal, 11), gold: [15, 25], tag: "Merchant's Favor",
      })
    ),
  BACK: ({ netCloakArmor }) =>
    sameOption(
      makeOption({
        enchantName: 'Armor +70 (Superior Defense)', statGain: '+70 Armor',
        gold: [4, 6], surv: { armor: netCloakArmor }, note: 'Mitigation only (0 eHPS)',
      })
    ),
  CHEST: ({ spec, existingArmor, netKitArmor }) => ({
    cheap: makeOption({
      enchantName: 'Mystic Rugged Armor Kit',
      statGain: existingArmor > 0 ? `+6 SP/Heal, +${netKitArmor} net Armor` : '+6 Spell/Healing Power, +40 Armor',
      hps: scaleRange(spec.heal, 6), gold: [6, 8], surv: { armor: netKitArmor },
    }),
    bis: makeOption({
      enchantName: 'Major Intellect (+10 Int) / Greater Stats',
      statGain: '+10 Intellect (mana sustain)', hps: makeRange(0.4, 1.0),
      gold: [12, 18], surv: { intellect: 10 }, note: 'Mana sustain on long fights',
    }),
  }),
  WRIST: ({ spec }) => ({
    cheap: makeOption({
      enchantName: 'Spirit +7 / +9', statGain: '+7 to +9 Spirit (regen)',
      hps: makeRange(spec.spiritWristHps[0], spec.spiritWristHps[1]),
      gold: [8, 12], surv: { spirit: 7 }, note: 'Mana regen sustain',
    }),
    bis: makeOption({
      enchantName: 'Healing Power +24', statGain: '+24 Healing Power',
      hps: scaleRange(spec.heal, 24), gold: [35, 55],
    }),
  }),
  HANDS: ({ spec, currentEnchant, existingArmor, netKitArmor }) => {
    const prevNote = currentEnchant ? `Replaces ${currentEnchant}` : null;
    return {
      cheap: makeOption({
        enchantName: 'Mystic Rugged Armor Kit',
        statGain: existingArmor > 0 ? `+6 Heal/SP, +${netKitArmor} net Armor` : '+6 Healing/Spell Power, +40 Armor',
        hps: scaleRange(spec.heal, 6), gold: [6, 8], surv: { armor: netKitArmor }, note: prevNote,
      }),
      bis: makeOption({
        enchantName: 'Healing Power +30', statGain: '+30 Healing Power',
        hps: scaleRange(spec.heal, 30), gold: [55, 75], note: prevNote,
      }),
    };
  },
  LEGS: ({ spec, existingArmor, netKitArmor }) =>
    sameOption(
      makeOption({
        enchantName: 'Mystic Rugged Armor Kit',
        statGain: existingArmor > 0 ? `+6 Heal/SP, +${netKitArmor} net Armor` : '+6 Healing/Spell Power, +40 Armor',
        hps: scaleRange(spec.heal, 6), gold: [6, 8], surv: { armor: netKitArmor },
      })
    ),
  FEET: ({ spec, existingArmor, netKitArmor }) => ({
    cheap: makeOption({
      enchantName: 'Minor Speed Increase', statGain: '+8% Run Speed (uptime)',
      hps: makeRange(0, 0), gold: [6, 8], surv: { minorSpeed: 1 }, note: '0 raw sheet eHPS; raid positioning uptime',
    }),
    bis: makeOption({
      enchantName: 'Mystic Rugged Armor Kit',
      statGain: existingArmor > 0 ? `+6 Heal/SP, +${netKitArmor} net Armor` : '+6 Healing/Spell Power, +40 Armor',
      hps: scaleRange(spec.heal, 6), gold: [6, 8], surv: { armor: netKitArmor },
      note: 'Throughput kit (or Minor Speed for movement)',
    }),
  }),
  MAIN_HAND: ({ spec }) => ({
    cheap: makeOption({
      enchantName: 'Insight', statGain: 'Healer mana/regen proc',
      hps: makeRange(1.5, 3.5), gold: [9, 15], tag: 'est.', note: 'Estimated sustain eHPS',
    }),
    bis: makeOption({
      enchantName: 'Healing Power +55', statGain: '+55 Healing Power',
      hps: scaleRange(spec.heal, 55), gold: [80, 110],
    }),
  }),
  OFF_HAND: ({ spec }) =>
    sameOption(
      makeOption({
        enchantName: 'Wisdom', statGain: '+6 Intellect, +5 Spirit',
        hps: makeRange(spec.wisdomHps[0], spec.wisdomHps[1]),
        gold: [30, 40], surv: { intellect: 6, spirit: 5 }, note: 'Mana sustain (0 raw burst eHPS)',
      })
    ),
};

const CASTER_SLOT_BUILDERS = {
  NECK: ({ spec }) =>
    sameOption(
      makeOption({
        enchantName: 'Spell Power +6', statGain: '+6 Spell Power',
        dps: scaleRange(spec.sp, 6), gold: [15, 25], tag: "Merchant's Favor",
      })
    ),
  BACK: ({ netCloakArmor }) =>
    sameOption(
      makeOption({
        enchantName: 'Armor +70 (Superior Defense)', statGain: '+70 Armor',
        gold: [4, 6], surv: { armor: netCloakArmor }, note: 'Mitigation only (0 DPS)',
      })
    ),
  CHEST: ({ spec, slotObj, currentEnchant, existingArmor, netKitArmor }) => {
    const existingSp = slotObj.verdict === 'UPGRADEABLE' ? parseUpgradeExistingSp(currentEnchant) : 0;
    const netSp = Math.max(0, 6 - existingSp);
    const note = existingSp > 0
      ? `Upgrade from +${existingSp} SP, +${existingArmor} Armor (+${netSp} net SP, +${netKitArmor} net Armor)`
      : null;
    return sameOption(
      makeOption({
        enchantName: 'Mystic Rugged Armor Kit',
        statGain: existingSp > 0 ? `+${netSp} net SP, +${netKitArmor} net Armor` : '+6 Spell Power, +40 Armor',
        dps: scaleRange(spec.sp, netSp), gold: [6, 8], surv: { armor: netKitArmor }, note,
      })
    );
  },
  WRIST: ({ spec, currentEnchant }) => {
    const note = currentEnchant ? `Upgrade from ${currentEnchant}` : null;
    return {
      cheap: makeOption({
        enchantName: 'Greater Intellect (+7 Int)', statGain: '+7 Intellect (crit + mana)',
        dps: scaleRange(spec.intPerPoint, 7), gold: [8, 12], surv: { intellect: 7 }, note,
      }),
      bis: makeOption({
        enchantName: 'Greater Spellpower +16', statGain: '+16 Spell Power',
        dps: scaleRange(spec.sp, 16), gold: [45, 65], note,
      }),
    };
  },
  HANDS: ({ spec, existingArmor, netKitArmor }) => ({
    cheap: makeOption({
      enchantName: 'Mystic Rugged Armor Kit',
      statGain: armorStatText('+6 SP', existingArmor, netKitArmor),
      dps: scaleRange(spec.sp, 6), gold: [6, 8], surv: { armor: netKitArmor },
    }),
    bis: makeOption({
      enchantName: spec.key === 'MAGE' ? 'Fire/Frost Power +20' : 'Shadow Power +20',
      statGain: '+20 School Spell Power', dps: scaleRange(spec.sp, 20), gold: [65, 95],
    }),
  }),
  LEGS: ({ spec, existingArmor, netKitArmor }) =>
    sameOption(
      makeOption({
        enchantName: 'Mystic Rugged Armor Kit',
        statGain: armorStatText('+6 SP', existingArmor, netKitArmor),
        dps: scaleRange(spec.sp, 6), gold: [6, 8], surv: { armor: netKitArmor },
      })
    ),
  FEET: ({ spec, existingArmor, netKitArmor }) => ({
    cheap: makeOption({
      enchantName: 'Minor Speed Increase', statGain: '+8% Run Speed (uptime)',
      dps: makeRange(0, 0), gold: [6, 8], surv: { minorSpeed: 1 }, note: '0 raw sheet DPS; raid positioning uptime',
    }),
    bis: makeOption({
      enchantName: 'Mystic Rugged Armor Kit',
      statGain: armorStatText('+6 SP', existingArmor, netKitArmor),
      dps: scaleRange(spec.sp, 6), gold: [6, 8], surv: { armor: netKitArmor },
      note: 'Raw SP kit (or Minor Speed for movement)',
    }),
  }),
  MAIN_HAND: ({ spec }) => ({
    cheap: makeOption({
      enchantName: 'Revelation', statGain: 'Caster spell/mana proc',
      dps: makeRange(5.0, 9.0), gold: [9, 15], tag: 'est. post-nerf', note: 'Conservative post-nerf estimate',
    }),
    bis: makeOption({
      enchantName: 'Spell Power +30', statGain: '+30 Spell Power',
      dps: scaleRange(spec.sp, 30), gold: [70, 100],
    }),
  }),
  OFF_HAND: ({ spec }) =>
    sameOption(
      makeOption({
        enchantName: 'Wisdom', statGain: '+6 Intellect, +5 Spirit',
        dps: scaleRange(spec.intPerPoint, 6), gold: [30, 40], surv: { intellect: 6, spirit: 5 },
        note: 'Crit + mana sustain',
      })
    ),
};

function buildPhysicalNeck(spec) {
  if (spec.key === 'HUNTER') {
    return sameOption(
      makeOption({
        enchantName: 'Agility +5', statGain: '+5 Agility',
        dps: scaleRange(spec.agi, 5), gold: [15, 25], tag: "Merchant's Favor",
      })
    );
  }
  if (spec.key === 'ROGUE_DW') {
    return {
      cheap: makeOption({
        enchantName: 'Strength +5', statGain: '+5 Strength (+5 AP)',
        dps: scaleRange(spec.str, 5), gold: [15, 25], tag: "Merchant's Favor",
      }),
      bis: makeOption({
        enchantName: 'Agility +5', statGain: '+5 Agility',
        dps: scaleRange(spec.agi, 5), gold: [15, 25], tag: "Merchant's Favor",
      }),
    };
  }
  return sameOption(
    makeOption({
      enchantName: 'Strength +5', statGain: '+5 Strength (+10 AP)',
      dps: scaleRange(spec.str, 5), gold: [15, 25], tag: "Merchant's Favor",
    })
  );
}

const PHYSICAL_SLOT_BUILDERS = {
  NECK: ({ spec }) => buildPhysicalNeck(spec),
  BACK: ({ spec }) =>
    sameOption(
      makeOption({
        enchantName: 'Agility +3 (Lesser Agility)', statGain: '+3 Agility',
        dps: scaleRange(spec.agi, 3), gold: [4, 6],
      })
    ),
  CHEST: ({ spec, existingArmor, netKitArmor, playerUsesMana }) => ({
    cheap: makeOption({
      enchantName: 'Forceful Rugged Armor Kit',
      statGain: armorStatText('+10 AP', existingArmor, netKitArmor),
      dps: scaleRange(spec.ap, 10), gold: [6, 8], surv: { armor: netKitArmor },
    }),
    bis: makeOption({
      enchantName: 'Greater Stats (+4 All Stats)',
      statGain: playerUsesMana ? '+4 Str, +4 Agi (+4 Stam/Int/Spi)' : '+4 Str, +4 Agi (+4 Stam/Spi)',
      dps: makeRange(4 * spec.str[0] + 4 * spec.agi[0], 4 * spec.str[1] + 4 * spec.agi[1]),
      gold: [55, 75],
      surv: { stamina: 4, intellect: playerUsesMana ? 4 : 0, spirit: 4 },
    }),
  }),
  WRIST: ({ spec }) => {
    if (spec.key === 'HUNTER') {
      return {
        cheap: makeOption({ enchantName: 'Agility +5', statGain: '+5 Agility', dps: scaleRange(spec.agi, 5), gold: [8, 12] }),
        bis: makeOption({ enchantName: 'Agility +9', statGain: '+9 Agility', dps: scaleRange(spec.agi, 9), gold: [28, 42] }),
      };
    }
    const isRogue = spec.key === 'ROGUE_DW';
    return {
      cheap: makeOption({
        enchantName: 'Strength +7', statGain: isRogue ? '+7 Strength (+7 AP)' : '+7 Strength (+14 AP)',
        dps: scaleRange(spec.str, 7), gold: [8, 12],
      }),
      bis: makeOption({
        enchantName: 'Superior Strength +9', statGain: isRogue ? '+9 Strength (+9 AP)' : '+9 Strength (+18 AP)',
        dps: scaleRange(spec.str, 9), gold: [28, 42],
      }),
    };
  },
  HANDS: ({ spec, existingArmor, netKitArmor }) => ({
    cheap: makeOption({
      enchantName: 'Forceful Rugged Armor Kit',
      statGain: armorStatText('+10 AP', existingArmor, netKitArmor),
      dps: scaleRange(spec.ap, 10), gold: [6, 8], surv: { armor: netKitArmor },
    }),
    bis: spec.key === 'HUNTER' || spec.key === 'ROGUE_DW'
      ? makeOption({ enchantName: 'Agility +10', statGain: '+10 Agility', dps: scaleRange(spec.agi, 10), gold: [35, 55] })
      : makeOption({ enchantName: 'Strength +10', statGain: '+10 Strength (+20 AP)', dps: scaleRange(spec.str, 10), gold: [35, 55] }),
  }),
  LEGS: ({ spec, slotObj, currentEnchant, existingArmor, netKitArmor }) => {
    const existingSp = slotObj.verdict === 'UPGRADEABLE' && spec.enhSp ? parseUpgradeExistingSp(currentEnchant) : 0;
    const offsetLow = existingSp * (spec.enhSp ? midOf(spec.enhSp[0], spec.enhSp[1]) : 0);
    const apGain = scaleRange(spec.ap, 10);
    return sameOption(
      makeOption({
        enchantName: 'Forceful Rugged Armor Kit',
        statGain: existingSp > 0 ? `+10 AP (replaces +${existingSp} SP), +${netKitArmor} net Armor` : '+10 Attack Power, +40 Armor',
        dps: makeRange(Math.max(0.1, apGain.low - offsetLow), Math.max(0.2, apGain.high - offsetLow)),
        gold: [6, 8], surv: { armor: netKitArmor },
        note: existingSp > 0 ? `Upgrade from +${existingSp} SP, +${existingArmor} Armor (+${netKitArmor} net Armor)` : null,
      })
    );
  },
  FEET: ({ spec }) => ({
    cheap: makeOption({ enchantName: 'Agility +5', statGain: '+5 Agility', dps: scaleRange(spec.agi, 5), gold: [6, 10] }),
    bis: makeOption({ enchantName: 'Greater Agility +7', statGain: '+7 Agility', dps: scaleRange(spec.agi, 7), gold: [20, 30] }),
  }),
  WEAPON: ({ spec }) => {
    if (spec.key === 'HUNTER') {
      return sameOption(
        makeOption({
          enchantName: 'Agility +15', statGain: '+15 Agility (Hunter stat stick)',
          dps: scaleRange(spec.agi, 15), gold: [20, 30],
        })
      );
    }
    return {
      cheap: makeOption({ enchantName: 'Fiery Weapon', statGain: '40 Fire Damage Proc', dps: makeRange(8.0, 15.0), gold: [8, 12] }),
      bis: makeOption({ enchantName: 'Crusader', statGain: '+100 Strength Proc + Heal', dps: makeRange(14.0, 24.0), gold: [60, 85] }),
    };
  },
  RANGED: ({ spec }) =>
    spec.key === 'HUNTER'
      ? {
          cheap: makeOption({ enchantName: 'Deadly Scope (+5 Damage)', statGain: '+5 Ranged Weapon Damage', dps: makeRange(2.5, 4.0), gold: [10, 16] }),
          bis: makeOption({ enchantName: 'Sniper Scope (+7 Damage)', statGain: '+7 Ranged Weapon Damage', dps: makeRange(3.5, 5.5), gold: [20, 30] }),
        }
      : null,
};

function resolveSlotBuilder(spec, slot) {
  if (spec.isTank) return TANK_SLOT_BUILDERS[TANK_KIT_SLOTS.has(slot) ? 'KIT' : slot] || null;
  if (spec.isHealer) return HEALER_SLOT_BUILDERS[slot] || null;
  if (spec.category === 'CASTER') return CASTER_SLOT_BUILDERS[slot] || null;
  const key = slot === 'MAIN_HAND' || slot === 'OFF_HAND' ? 'WEAPON' : slot;
  return PHYSICAL_SLOT_BUILDERS[key] || null;
}

/**
 * Computes Cheap Minimum vs Most Expensive BiS impact for ONE missing/upgradeable slot.
 * Strictly returns null if slot is not applicable or verdict === 'OK' (no double-counting).
 */
export function computeSlotImpact(slotObj, player, spec = detectSpecProfile(player)) {
  if (!slotObj || !slotObj.applicable || slotObj.verdict === 'OK') return null;

  const builder = resolveSlotBuilder(spec, slotObj.slot);
  if (!builder) return null;

  const currentEnchant = slotObj.currentEnchant || null;
  const existingArmor = parseUpgradeExistingArmor(currentEnchant);
  const res = builder({
    spec,
    slotObj,
    currentEnchant,
    existingArmor,
    netKitArmor: Math.max(0, 40 - existingArmor),
    netCloakArmor: Math.max(0, 70 - existingArmor),
    playerUsesMana: !NON_MANA_CLASSES.has(spec.className),
  });
  if (!res || !res.cheap || !res.bis) return null;

  return {
    slot: slotObj.slot,
    slotLabel: slotObj.slotLabel,
    verdict: slotObj.verdict,
    itemName: slotObj.itemName || null,
    currentEnchant,
    cheap: res.cheap,
    bis: res.bis,
    deltaGoldMid: round1(Math.max(0, res.bis.goldMid - res.cheap.goldMid)),
  };
}
