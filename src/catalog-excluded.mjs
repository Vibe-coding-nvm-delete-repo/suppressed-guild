export const ROLES = {
  TANK: 'TANK',
  HEALER: 'HEALER',
  MELEE: 'MELEE',
  CASTER: 'CASTER',
  HUNTER: 'HUNTER',
};

export const ROLE_LABELS = {
  TANK: 'Tank',
  HEALER: 'Healer',
  MELEE: 'Melee DPS',
  CASTER: 'Caster DPS',
  HUNTER: 'Hunter',
};

export const CORE_AUDIT_SLOTS = [
  'NECK',
  'BACK',
  'CHEST',
  'WRIST',
  'HANDS',
  'LEGS',
  'FEET',
  'MAIN_HAND',
  'OFF_HAND',
  'RANGED',
];

export const SLOT_LABELS = {
  HEAD: 'Head',
  NECK: 'Neck',
  SHOULDER: 'Shoulder',
  BACK: 'Back',
  CHEST: 'Chest',
  WRIST: 'Wrist',
  HANDS: 'Hands',
  LEGS: 'Legs',
  FEET: 'Feet',
  MAIN_HAND: 'Main Hand',
  OFF_HAND: 'Off Hand',
  RANGED: 'Ranged',
};

export const TIERS = {
  TIER_1_BUDGET: 'TIER_1_BUDGET',
  TIER_2_MID: 'TIER_2_MID',
  EXCLUDED_EXPENSIVE: 'EXCLUDED_EXPENSIVE',
};

export const TIER_LABELS = {
  TIER_1_BUDGET: 'Tier 1 Budget',
  TIER_2_MID: 'Tier 2 Mid-Budget',
  EXCLUDED_EXPENSIVE: 'Excluded BiS / Raid-Gated',
};

export const ALL_COMBAT_ROLES = [ROLES.TANK, ROLES.HEALER, ROLES.MELEE, ROLES.CASTER, ROLES.HUNTER];
export const PHYSICAL_ROLES = [ROLES.TANK, ROLES.MELEE, ROLES.HUNTER];
export const CASTER_HEALER_ROLES = [ROLES.CASTER, ROLES.HEALER];

/**
 * Expensive / Raid-Gated BiS enchants excluded from the missing penalty & budget shopping list.
 * If a player already has one equipped, it still counts as OK (0% penalty).
 */
export const EXCLUDED_ENCHANTS = [
  {
    id: 'excl-crusader',
    name: 'Crusader',
    slot: 'MAIN_HAND',
    slots: ['MAIN_HAND', 'OFF_HAND'],
    roles: [ROLES.MELEE, ROLES.TANK],
    effect: '+100 Strength & Heal on Hit Proc',
    source: 'Enchanting 300 (Righteous Orbs + Large Brilliant Shards)',
    reason: 'Expensive BiS (Righteous Orbs); Fiery Weapon or +5/+9 Damage is the affordable target.',
    patterns: [/^crusader$/i],
  },
  {
    id: 'excl-sp-30',
    name: 'Spell Power +30',
    slot: 'MAIN_HAND',
    roles: [ROLES.CASTER],
    effect: '+30 Spell Damage & Healing',
    source: 'Molten Core Boss Drop + Golden Pearls / Essences',
    reason: 'Raid-gated MC recipe & high material cost; Revelation is the affordable target.',
    patterns: [/spell power \+30/i, /\+30 spell power/i],
  },
  {
    id: 'excl-heal-55',
    name: 'Healing Power +55',
    slot: 'MAIN_HAND',
    roles: [ROLES.HEALER],
    effect: '+55 Healing Spells',
    source: 'Molten Core Boss Drop + Righteous Orbs',
    reason: 'Raid-gated MC recipe & high material cost; Revelation or Recovery is the affordable target.',
    patterns: [/healing.*55/i, /\+55 healing/i],
  },
  {
    id: 'excl-greater-stats',
    name: 'Greater Stats (+4 All Stats)',
    slot: 'CHEST',
    roles: ALL_COMBAT_ROLES,
    effect: '+4 All Stats',
    source: 'Rare World Drop + 4 Large Brilliant Shards + Essences',
    reason: 'Rare recipe & expensive shards; All Stats +3 or Rugged Kits are the affordable target.',
    patterns: [/all stats \+4/i, /greater stats/i],
  },
  {
    id: 'excl-agi-weapon',
    name: 'Agility +15 (1H) / +25 (2H)',
    slot: 'MAIN_HAND',
    slots: ['MAIN_HAND', 'OFF_HAND'],
    roles: [ROLES.MELEE, ROLES.TANK, ROLES.HUNTER],
    effect: '+15 or +25 Agility',
    source: 'Timbermaw Hold Reputation + Essences of Air',
    reason: 'Reputation-gated & high Essence of Air cost.',
    patterns: [/^agility \+(15|25)$/i],
  },
  {
    id: 'excl-head-arcanum',
    name: 'Head Arcanums / ZG Class Idols (+8 Stats / +18 SP / +24 Heal)',
    slot: 'HEAD',
    roles: ALL_COMBAT_ROLES,
    effect: 'Class-specific Head/Leg Arcanum',
    source: "Zul'Gurub Primal Hakkari Idol / Libram Turn-in",
    reason: 'Head slot is excluded from missing penalty due to ZG/Libram gating.',
    patterns: [/arcanum/i, /presence of/i, /syncretist/i, /falcon/i, /voracity/i, /constitution/i, /rumination/i],
  },
  {
    id: 'excl-shoulder-zg',
    name: 'Shoulder Signets (Zandalar / Argent Dawn / Naxx)',
    slot: 'SHOULDER',
    roles: ALL_COMBAT_ROLES,
    effect: '+18 SP / +30 AP / +33 Heal / +5 All Res',
    source: 'Zandalar Exalted / Argent Dawn Revered / Naxxramas',
    reason: 'Shoulder slot is excluded from missing penalty due to Exalted/raid gating.',
    patterns: [/zandalar signet/i, /chromatic mantle/i, /might of the scourge/i, /power of the scourge/i, /fortitude of the scourge/i],
  },
  {
    id: 'excl-biznicks',
    name: 'Biznicks 247x128 Accurascope (+3% Hit)',
    slot: 'RANGED',
    roles: [ROLES.HUNTER],
    effect: '+3% Ranged Hit',
    source: 'Molten Core Schematic + Lava/Fiery Cores',
    reason: 'Raid-gated schematic; Deadly (+5) or Sniper (+7) Scope is the affordable target.',
    patterns: [/biznicks/i, /3%.*hit/i],
  },
];

export const NON_COMBAT_PATTERNS = [
  { pattern: /mithril spurs/i, reason: 'Mount speed only; zero raid combat value' },
  { pattern: /herbalism/i, reason: 'Gathering profession skill; zero raid combat value' },
  { pattern: /mining/i, reason: 'Gathering profession skill; zero raid combat value' },
  { pattern: /skinning/i, reason: 'Gathering profession skill; zero raid combat value' },
  { pattern: /fishing/i, reason: 'Fishing skill; zero raid combat value' },
  { pattern: /riding skill/i, reason: 'Mount speed only; zero raid combat value' },
];

export const LOW_TIER_PATTERNS = [
  {
    pattern: /scope \(\+2 damage\)/i,
    roles: [ROLES.HUNTER],
    reason: 'Low-tier scope (+2); upgrade to Deadly (+5) or Sniper (+7) Scope',
  },
  {
    pattern: /stamina \+3 and armor \+24/i,
    roles: ALL_COMBAT_ROLES,
    reason: 'Low-tier Heavy Armor Kit (+3 Stam); upgrade to Rugged/Forceful/Mystic Kit',
  },
  {
    pattern: /stamina \+4 and armor \+32/i,
    roles: ALL_COMBAT_ROLES,
    reason: 'Low-tier Thick Armor Kit (+4 Stam); upgrade to Rugged/Forceful/Mystic Kit',
  },
  {
    pattern: /spell power \+4 and armor \+24/i,
    roles: CASTER_HEALER_ROLES,
    reason: 'Low-tier Heavy Mystic Armor Kit (+4 SP); upgrade to Thick (+5 SP) or Rugged (+6 SP) Mystic Kit',
  },
  {
    pattern: /^(minor|lesser) /i,
    roles: ALL_COMBAT_ROLES,
    reason: 'Low-tier leveling enchant',
  },
];

export function entryAppliesToSlot(entry, slot) {
  if (!slot) return true;
  if (Array.isArray(entry.slots)) return entry.slots.includes(slot);
  return entry.slot === slot;
}

export function matchNonCombat(trimmed) {
  const match = NON_COMBAT_PATTERNS.find((nc) => nc.pattern.test(trimmed));
  if (!match) return null;
  return { verdict: 'NON_COMBAT', penaltyRate: 1, reason: match.reason, matchedCatalogEntry: null };
}

export function matchLowTier(trimmed) {
  if (/minor speed|minor haste|lesser agility/i.test(trimmed)) return null;
  const match = LOW_TIER_PATTERNS.find((lt) => lt.pattern.test(trimmed));
  if (!match) return null;
  return { verdict: 'UPGRADEABLE', penaltyRate: 0.4, reason: match.reason, matchedCatalogEntry: null };
}

export function matchExcluded(trimmed, slot, role) {
  const excl = EXCLUDED_ENCHANTS.find(
    (e) => entryAppliesToSlot(e, slot) && e.patterns.some((p) => p.test(trimmed))
  );
  if (!excl) return null;
  if (excl.roles.includes(role)) {
    return { verdict: 'OK', penaltyRate: 0, reason: `BiS/Raid-tier enchant (${excl.name})`, matchedCatalogEntry: excl };
  }
  return {
    verdict: 'WRONG_ROLE',
    penaltyRate: 1,
    reason: `${excl.name} is not suited for ${ROLE_LABELS[role] || role}`,
    matchedCatalogEntry: excl,
  };
}

const FALLBACK_RULES = [
  {
    test: (trimmed, ctx) => /strength \+/i.test(trimmed) && [ROLES.HUNTER, ROLES.CASTER, ROLES.HEALER].includes(ctx.role),
    verdict: 'WRONG_ROLE',
    penaltyRate: 1,
    reason: (ctx) => `Strength does not benefit ${ROLE_LABELS[ctx.role] || ctx.role}`,
  },
  {
    test: (trimmed, ctx) =>
      /(spell power|healing|intellect|spirit|mana)/i.test(trimmed) && ctx.role === ROLES.MELEE && !ctx.isEnhancementShaman,
    verdict: 'WRONG_ROLE',
    penaltyRate: 1,
    reason: (ctx) => `Caster stat does not benefit ${ROLE_LABELS[ctx.role] || ctx.role}`,
  },
];

export function matchFallbackHeuristic(trimmed, ctx) {
  const rule = FALLBACK_RULES.find((r) => r.test(trimmed, ctx));
  if (rule) {
    return { verdict: rule.verdict, penaltyRate: rule.penaltyRate, reason: rule.reason(ctx), matchedCatalogEntry: null };
  }
  return { verdict: 'OK', penaltyRate: 0, reason: 'Combat enchant equipped', matchedCatalogEntry: null };
}
