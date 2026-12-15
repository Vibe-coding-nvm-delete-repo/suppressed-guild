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

const ALL_COMBAT_ROLES = [ROLES.TANK, ROLES.HEALER, ROLES.MELEE, ROLES.CASTER, ROLES.HUNTER];
const PHYSICAL_ROLES = [ROLES.TANK, ROLES.MELEE, ROLES.HUNTER];
const CASTER_HEALER_ROLES = [ROLES.CASTER, ROLES.HEALER];

/**
 * Complete WoW Forever affordable raid enchant catalog (Tier 1 Budget & Tier 2 Mid-Budget).
 * Note: Armor kits in WoW Forever apply to Chest, Legs, Hands, and Feet.
 */
export const AFFORDABLE_ENCHANTS = [
  // NECK (WoW Forever custom 120 Merchant's Favor enchants)
  {
    id: 'neck-str-5',
    name: 'Strength +5',
    slot: 'NECK',
    roles: [ROLES.MELEE, ROLES.TANK],
    effect: '+5 Strength',
    source: "Merchant's Favor (120 Favor)",
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/^strength \+5$/i],
  },
  {
    id: 'neck-agi-5',
    name: 'Agility +5',
    slot: 'NECK',
    roles: [ROLES.HUNTER, ROLES.MELEE, ROLES.TANK],
    effect: '+5 Agility',
    source: "Merchant's Favor (120 Favor)",
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/^agility \+5$/i],
  },
  {
    id: 'neck-def-5',
    name: 'Defense +5',
    slot: 'NECK',
    roles: [ROLES.TANK],
    effect: '+5 Defense',
    source: "Merchant's Favor (120 Favor)",
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/^defense \+5$/i],
  },
  {
    id: 'neck-sp-6',
    name: 'Spell Power +6',
    slot: 'NECK',
    roles: [ROLES.CASTER],
    effect: '+6 Spell Damage & Healing',
    source: "Merchant's Favor (120 Favor)",
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/spell power \+6$/i, /^\+6 spell power$/i],
  },
  {
    id: 'neck-heal-11',
    name: 'Healing Power +11',
    slot: 'NECK',
    roles: [ROLES.HEALER],
    effect: '+11 Healing Spells',
    source: "Merchant's Favor (120 Favor)",
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/healing.*11/i, /^\+11 healing/i],
  },

  // BACK
  {
    id: 'back-agi-3',
    name: 'Agility +3 / +5',
    slot: 'BACK',
    roles: PHYSICAL_ROLES,
    effect: '+3 to +5 Agility',
    source: 'Enchanting 225+ (Lesser Nether Essence / Greater Agility)',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/^agility \+(3|5)$/i, /^\+(3|5) agility$/i, /lesser agility/i],
  },
  {
    id: 'back-armor-70',
    name: 'Armor +70 (Superior Defense)',
    slot: 'BACK',
    roles: ALL_COMBAT_ROLES,
    effect: '+60 to +70 Armor',
    source: 'Enchanting 265-285 (Illusion Dust)',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/^armor \+(50|60|70)$/i, /^\+(50|60|70) armor$/i, /superior defense/i, /greater defense/i],
  },
  {
    id: 'back-res-5',
    name: 'All Resistances +5',
    slot: 'BACK',
    roles: ALL_COMBAT_ROLES,
    effect: '+5 All Resistances',
    source: 'Enchanting 265 (Dream Dust / Lesser Eternal)',
    tier: TIERS.TIER_2_MID,
    patterns: [/all resistances \+5/i, /\+5 all resistances/i, /greater resistance/i],
  },

  // CHEST
  {
    id: 'chest-stats-3',
    name: 'All Stats +3',
    slot: 'CHEST',
    roles: ALL_COMBAT_ROLES,
    effect: '+3 All Stats',
    source: 'Enchanting 245 (Dream Dust / Greater Nether)',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/^all stats \+3$/i],
  },
  {
    id: 'chest-int-10',
    name: 'Intellect +10',
    slot: 'CHEST',
    roles: CASTER_HEALER_ROLES,
    effect: '+10 Intellect (or +100 Mana)',
    source: 'Enchanting 270+ / Major Mana',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/^intellect \+(8|10)$/i, /major mana/i, /mana \+100/i],
  },
  {
    id: 'chest-stam-8',
    name: 'Stamina +8 / +10 / Health +100',
    slot: 'CHEST',
    roles: [ROLES.TANK, ROLES.MELEE],
    effect: '+8/+10 Stamina or +100 Health',
    source: 'Enchanting 275 (Illusion Dust / Small Brilliant)',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/^stamina \+(7|8|10)$/i, /^\+(7|8|10) stamina$/i, /health \+100/i, /major health/i],
  },

  // MULTI-SLOT ARMOR KITS (CHEST, LEGS, HANDS, FEET)
  {
    id: 'kit-forceful-ap',
    name: 'Forceful Rugged Armor Kit (AP +10, Armor +40)',
    slot: 'LEGS',
    slots: ['CHEST', 'LEGS', 'HANDS', 'FEET'],
    roles: PHYSICAL_ROLES,
    effect: '+10 Attack Power and +40 Armor',
    source: 'Leatherworking (WoW Forever Rugged Kit)',
    tier: TIERS.TIER_2_MID,
    patterns: [/attack power \+10 and armor \+40/i],
  },
  {
    id: 'kit-forceful-ap-8',
    name: 'Forceful Thick Armor Kit (AP +8, Armor +32)',
    slot: 'LEGS',
    slots: ['CHEST', 'LEGS', 'HANDS', 'FEET'],
    roles: PHYSICAL_ROLES,
    effect: '+8 Attack Power and +32 Armor',
    source: 'Leatherworking (WoW Forever Thick Kit)',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/attack power \+8 and armor \+32/i],
  },
  {
    id: 'kit-mystic-sp-6',
    name: 'Mystic Rugged Armor Kit (SP +6, Armor +40)',
    slot: 'LEGS',
    slots: ['CHEST', 'LEGS', 'HANDS', 'FEET'],
    roles: CASTER_HEALER_ROLES,
    effect: '+6 Spell Power and +40 Armor',
    source: 'Leatherworking (WoW Forever Rugged Kit)',
    tier: TIERS.TIER_2_MID,
    patterns: [/spell power \+6 and armor \+40/i],
  },
  {
    id: 'kit-mystic-sp-5',
    name: 'Thick Mystic Armor Kit (SP +5, Armor +32)',
    slot: 'LEGS',
    slots: ['CHEST', 'LEGS', 'HANDS', 'FEET'],
    roles: CASTER_HEALER_ROLES,
    effect: '+5 Spell Power and +32 Armor',
    source: 'Leatherworking (WoW Forever Thick Kit)',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/spell power \+5 and armor \+32/i],
  },
  {
    id: 'kit-rugged-stam-5',
    name: 'Rugged Armor Kit (Stamina +5, Armor +40)',
    slot: 'LEGS',
    slots: ['CHEST', 'LEGS', 'HANDS', 'FEET'],
    roles: [ROLES.TANK, ROLES.MELEE, ROLES.HUNTER],
    effect: '+5 Stamina and +40 Armor',
    source: 'Leatherworking 250 (Rugged Leather)',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/stamina \+5 and armor \+40/i],
  },

  // WRIST
  {
    id: 'wrist-str-7',
    name: 'Strength +7 (Superior Strength)',
    slot: 'WRIST',
    roles: [ROLES.MELEE, ROLES.TANK],
    effect: '+5 to +7 Strength',
    source: 'Enchanting 240-295 (Illusion Dust / Greater Eternal)',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/^strength \+(5|7|9)$/i, /superior strength/i],
  },
  {
    id: 'wrist-def-7',
    name: 'Defense +7 / Stamina +7',
    slot: 'WRIST',
    roles: [ROLES.TANK, ROLES.MELEE],
    effect: '+7 Defense or +7/+9 Stamina',
    source: 'Enchanting 245-270 (Illusion Dust)',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/^defense \+7$/i, /^stamina \+(7|9)$/i, /superior stamina/i],
  },
  {
    id: 'wrist-agi-5',
    name: 'Agility +5 / +7 / +9',
    slot: 'WRIST',
    roles: [ROLES.HUNTER, ROLES.MELEE],
    effect: '+5 to +9 Agility',
    source: 'Enchanting / WoW Forever Bracer',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/^agility \+(5|7|9)$/i, /^\+(5|7|9) agility$/i],
  },
  {
    id: 'wrist-sp-16',
    name: 'Spell Power +16 / Healing +16 Dmg +6',
    slot: 'WRIST',
    roles: CASTER_HEALER_ROLES,
    effect: '+16 Spell Power or +16 Healing / +6 Damage',
    source: 'Enchanting / WoW Forever Caster Bracer',
    tier: TIERS.TIER_2_MID,
    patterns: [/^\+16 spell power$/i, /healing spells \+16, damage spells \+6/i, /healing power \+24/i],
  },
  {
    id: 'wrist-int-7',
    name: 'Intellect +5 / +7',
    slot: 'WRIST',
    roles: CASTER_HEALER_ROLES,
    effect: '+5 to +7 Intellect',
    source: 'Enchanting 255-285 (Greater Eternal Essence)',
    tier: TIERS.TIER_2_MID,
    patterns: [/^intellect \+(5|7)$/i, /^\+(5|7) intellect$/i, /superior intellect/i],
  },
  {
    id: 'wrist-spirit-9',
    name: 'Spirit +7 / +9 (Greater / Superior Spirit)',
    slot: 'WRIST',
    roles: [ROLES.HEALER, ROLES.CASTER],
    effect: '+7 to +9 Spirit',
    source: 'Enchanting 240-270 (Nether / Lesser Eternal Essence)',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/^spirit \+(7|9)$/i, /^\+(7|9) spirit$/i, /superior spirit/i],
  },

  // HANDS
  {
    id: 'hands-agi-7',
    name: 'Agility +7 / +10 (Greater Agility)',
    slot: 'HANDS',
    roles: [ROLES.MELEE, ROLES.HUNTER, ROLES.TANK],
    effect: '+5 to +10/+15 Agility',
    source: 'Enchanting 260-270 / WoW Forever Gloves',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/^agility \+(5|7|10|15)$/i, /^\+(5|7|10|15) agility$/i],
  },
  {
    id: 'hands-str-10',
    name: 'Strength +10 / +7',
    slot: 'HANDS',
    roles: [ROLES.MELEE, ROLES.TANK],
    effect: '+7 to +10 Strength',
    source: 'Enchanting 225+ / WoW Forever Gloves',
    tier: TIERS.TIER_2_MID,
    patterns: [/^strength \+(7|10)$/i],
  },
  {
    id: 'hands-haste-1',
    name: 'Haste +1% (Minor Haste)',
    slot: 'HANDS',
    roles: ALL_COMBAT_ROLES,
    effect: '+1% Attack & Casting Speed',
    source: 'Enchanting 250 (Large Radiant Shard / Wildvine)',
    tier: TIERS.TIER_2_MID,
    patterns: [/^haste \+1%$/i, /minor haste/i],
  },

  // FEET
  {
    id: 'feet-speed',
    name: 'Minor Speed Increase',
    slot: 'FEET',
    roles: ALL_COMBAT_ROLES,
    effect: '+8% Run Speed (Raid Positioning)',
    source: 'Enchanting 225 (Small Radiant Shard / Aquamarine)',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/minor speed increase/i, /minor speed/i],
  },
  {
    id: 'feet-agi-5',
    name: 'Agility +5 / +7',
    slot: 'FEET',
    roles: PHYSICAL_ROLES,
    effect: '+5 to +7 Agility',
    source: 'Enchanting 255-295 (Greater Eternal / Illusion Dust)',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/^agility \+(5|7)$/i],
  },
  {
    id: 'feet-spirit-5',
    name: 'Spirit +5',
    slot: 'FEET',
    roles: [ROLES.HEALER],
    effect: '+5 Spirit',
    source: 'Enchanting 275 (Greater Eternal Essence)',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/^spirit \+5$/i],
  },
  {
    id: 'feet-stam-7',
    name: 'Stamina +5 / +7',
    slot: 'FEET',
    roles: [ROLES.TANK, ROLES.MELEE],
    effect: '+5 to +7 Stamina',
    source: 'Enchanting 215-260 (Soul / Dream Dust)',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/^stamina \+(5|7)$/i, /^\+(5|7) stamina$/i],
  },

  // MAIN_HAND
  {
    id: 'mh-fiery',
    name: 'Fiery Weapon',
    slot: 'MAIN_HAND',
    slots: ['MAIN_HAND', 'OFF_HAND'],
    roles: [ROLES.MELEE, ROLES.TANK],
    effect: '40 Fire Damage Proc',
    source: 'Enchanting 265 (Small Radiant Shard + Essence of Fire)',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/^fiery weapon$/i],
  },
  {
    id: 'mh-striking-5',
    name: 'Weapon Damage +5 / 2H Impact +9',
    slot: 'MAIN_HAND',
    slots: ['MAIN_HAND', 'OFF_HAND'],
    roles: [ROLES.MELEE, ROLES.TANK, ROLES.HUNTER],
    effect: '+5 (1H) or +9 (2H) Weapon Damage',
    source: 'Enchanting 265-295 (Illusion Dust / Radiant Shard)',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/superior striking/i, /superior impact/i, /weapon damage \+(5|9)/i],
  },
  {
    id: 'mh-revelation',
    name: 'Revelation (Caster Weapon)',
    slot: 'MAIN_HAND',
    roles: CASTER_HEALER_ROLES,
    effect: 'WoW Forever Caster Spell/Mana Weapon Enchant',
    source: 'WoW Forever Custom Weapon Enchant',
    tier: TIERS.TIER_2_MID,
    patterns: [/^revelation$/i],
  },
  {
    id: 'mh-insight',
    name: 'Insight (Healer / Caster Weapon)',
    slot: 'MAIN_HAND',
    roles: CASTER_HEALER_ROLES,
    effect: 'WoW Forever Healer/Caster Spell/Mana Weapon Enchant',
    source: 'WoW Forever Custom Weapon Enchant',
    tier: TIERS.TIER_2_MID,
    patterns: [/^insight$/i],
  },
  {
    id: 'mh-recovery',
    name: 'Recovery (Tank / Hybrid Weapon)',
    slot: 'MAIN_HAND',
    roles: [ROLES.TANK, ROLES.HEALER, ROLES.MELEE],
    effect: 'WoW Forever Survivability / Regen Weapon Enchant',
    source: 'WoW Forever Custom Weapon Enchant',
    tier: TIERS.TIER_2_MID,
    patterns: [/^recovery$/i],
  },
  {
    id: 'mh-agi-hunter',
    name: 'Agility +15 / +25 (Hunter Stat Stick)',
    slot: 'MAIN_HAND',
    slots: ['MAIN_HAND', 'OFF_HAND'],
    roles: [ROLES.HUNTER],
    effect: '+15 (1H) or +25 (2H) Agility',
    source: 'Enchanting (Timbermaw Hold)',
    tier: TIERS.TIER_2_MID,
    patterns: [/^agility \+(15|25)$/i],
  },

  // OFF_HAND
  {
    id: 'oh-shield-stam-7',
    name: 'Greater Stamina (+5 / +7 / +9 Stamina)',
    slot: 'OFF_HAND',
    roles: [ROLES.TANK],
    effect: '+5 to +9 Stamina on Shield',
    source: 'Enchanting 265 (Dream Dust)',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/^stamina \+(5|7|9)$/i, /^\+(5|7|9) stamina$/i, /greater stamina/i],
  },
  {
    id: 'oh-caster-wisdom',
    name: 'Wisdom (+6 Intellect / +5 Spirit)',
    slot: 'OFF_HAND',
    roles: CASTER_HEALER_ROLES,
    effect: '+6 Intellect / +5 Spirit on Off-Hand',
    source: 'WoW Forever Off-Hand Enchant',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/^wisdom$/i, /intellect \+6.*spirit \+5/i, /\+6 intellect.*\+5 spirit/i],
  },

  // RANGED (Hunter)
  {
    id: 'ranged-deadly-scope',
    name: 'Deadly Scope (+5 Damage)',
    slot: 'RANGED',
    roles: [ROLES.HUNTER],
    effect: '+5 Ranged Weapon Damage',
    source: 'Engineering 210 (Thorium / Aquamarine)',
    tier: TIERS.TIER_1_BUDGET,
    patterns: [/deadly scope/i, /scope \(\+5 damage\)/i],
  },
  {
    id: 'ranged-sniper-scope',
    name: 'Sniper Scope (+7 Damage)',
    slot: 'RANGED',
    roles: [ROLES.HUNTER],
    effect: '+7 Ranged Weapon Damage',
    source: 'Engineering 240 (Truesilver / Star Ruby)',
    tier: TIERS.TIER_2_MID,
    patterns: [/sniper scope/i, /scope \(\+7 damage\)/i],
  },
];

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
    source: 'Zul\'Gurub Primal Hakkari Idol / Libram Turn-in',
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

const NON_COMBAT_PATTERNS = [
  { pattern: /mithril spurs/i, reason: 'Mount speed only; zero raid combat value' },
  { pattern: /herbalism/i, reason: 'Gathering profession skill; zero raid combat value' },
  { pattern: /mining/i, reason: 'Gathering profession skill; zero raid combat value' },
  { pattern: /skinning/i, reason: 'Gathering profession skill; zero raid combat value' },
  { pattern: /fishing/i, reason: 'Fishing skill; zero raid combat value' },
  { pattern: /riding skill/i, reason: 'Mount speed only; zero raid combat value' },
];

const LOW_TIER_PATTERNS = [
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

function entryAppliesToSlot(entry, slot) {
  if (!slot) return true;
  if (Array.isArray(entry.slots)) return entry.slots.includes(slot);
  return entry.slot === slot;
}

/**
 * Classifies an equipped enchant string for a given slot and player role.
 * Returns { verdict, penaltyRate, reason, matchedCatalogEntry }.
 */
export function classifyEnchant(enchantName, { slot = null, role = ROLES.MELEE, isEnhancementShaman = false } = {}) {
  if (!enchantName || typeof enchantName !== 'string' || !enchantName.trim()) {
    return {
      verdict: 'MISSING',
      penaltyRate: 1,
      reason: 'No enchant equipped on slot',
      matchedCatalogEntry: null,
    };
  }

  const trimmed = enchantName.trim();

  // 1. Non-combat utility/profession enchants (always 100% penalty)
  for (const nc of NON_COMBAT_PATTERNS) {
    if (nc.pattern.test(trimmed)) {
      return {
        verdict: 'NON_COMBAT',
        penaltyRate: 1,
        reason: nc.reason,
        matchedCatalogEntry: null,
      };
    }
  }

  // 2. Low-tier combat enchants explicitly marked UPGRADEABLE (except Minor Speed Increase)
  if (!/minor speed/i.test(trimmed)) {
    for (const lt of LOW_TIER_PATTERNS) {
      if (lt.pattern.test(trimmed)) {
        return {
          verdict: 'UPGRADEABLE',
          penaltyRate: 0.4,
          reason: lt.reason,
          matchedCatalogEntry: null,
        };
      }
    }
  }

  // 3. Check Excluded BiS / Raid-Gated enchants first (e.g. Crusader, +30 SP)
  for (const excl of EXCLUDED_ENCHANTS) {
    if (!entryAppliesToSlot(excl, slot)) continue;
    if (excl.patterns.some((p) => p.test(trimmed))) {
      if (excl.roles.includes(role)) {
        return {
          verdict: 'OK',
          penaltyRate: 0,
          reason: `BiS/Raid-tier enchant (${excl.name})`,
          matchedCatalogEntry: excl,
        };
      }
      return {
        verdict: 'WRONG_ROLE',
        penaltyRate: 1,
        reason: `${excl.name} is not suited for ${ROLE_LABELS[role] || role}`,
        matchedCatalogEntry: excl,
      };
    }
  }

  // 4. Special rule: Spell Power +6 and Armor +40 on Enhancement Shaman legs -> UPGRADEABLE (40%)
  if (isEnhancementShaman && slot === 'LEGS' && /spell power \+(5|6)/i.test(trimmed)) {
    return {
      verdict: 'UPGRADEABLE',
      penaltyRate: 0.4,
      reason: 'Caster kit on Enhancement Shaman (helps shocks, but Forceful AP +10 / Rugged Stam +5 preferred)',
      matchedCatalogEntry: AFFORDABLE_ENCHANTS.find((e) => e.id === 'kit-mystic-sp-6') || null,
    };
  }

  // 5. Check Affordable Catalog entries matching slot
  const slotMatches = AFFORDABLE_ENCHANTS.filter(
    (e) => entryAppliesToSlot(e, slot) && e.patterns.some((p) => p.test(trimmed))
  );

  if (slotMatches.length > 0) {
    const roleMatch = slotMatches.find((e) => e.roles.includes(role));
    if (roleMatch) {
      return {
        verdict: 'OK',
        penaltyRate: 0,
        reason: `Valid ${TIER_LABELS[roleMatch.tier]} enchant`,
        matchedCatalogEntry: roleMatch,
      };
    }

    // Specific known edge cases where stat is suboptimal vs pure wrong role
    if ((role === ROLES.CASTER || role === ROLES.HEALER) && /^stamina \+/i.test(trimmed)) {
      return {
        verdict: 'UPGRADEABLE',
        penaltyRate: 0.4,
        reason: `Survivability stamina on ${ROLE_LABELS[role]}; Intellect/Spell/Healing Power preferred`,
        matchedCatalogEntry: slotMatches[0],
      };
    }

    if (role === ROLES.TANK && /spirit \+/i.test(trimmed)) {
      return {
        verdict: 'WRONG_ROLE',
        penaltyRate: 1,
        reason: 'Spirit provides zero mitigation or threat for Tank',
        matchedCatalogEntry: slotMatches[0],
      };
    }

    return {
      verdict: 'WRONG_ROLE',
      penaltyRate: 1,
      reason: `${trimmed} does not match ${ROLE_LABELS[role] || role}`,
      matchedCatalogEntry: slotMatches[0],
    };
  }

  // 6. Fallback heuristic for unknown WoW Forever / Classic combat enchants
  if (/strength \+/i.test(trimmed) && (role === ROLES.HUNTER || role === ROLES.CASTER || role === ROLES.HEALER)) {
    return {
      verdict: 'WRONG_ROLE',
      penaltyRate: 1,
      reason: `Strength does not benefit ${ROLE_LABELS[role] || role}`,
      matchedCatalogEntry: null,
    };
  }

  if (/(spell power|healing|intellect|spirit|mana)/i.test(trimmed) && role === ROLES.MELEE && !isEnhancementShaman) {
    return {
      verdict: 'WRONG_ROLE',
      penaltyRate: 1,
      reason: `Caster stat does not benefit ${ROLE_LABELS[role] || role}`,
      matchedCatalogEntry: null,
    };
  }

  return {
    verdict: 'OK',
    penaltyRate: 0,
    reason: 'Combat enchant equipped',
    matchedCatalogEntry: null,
  };
}

/**
 * Returns the primary recommended affordable enchant for a slot & role.
 */
export function getRecommendedEnchant(slot, role, { offHandType = null } = {}) {
  const safeRole = ROLE_LABELS[role] ? role : ROLES.MELEE;

  if (slot === 'OFF_HAND') {
    if (offHandType === 'SHIELD') {
      return AFFORDABLE_ENCHANTS.find((e) => e.id === 'oh-shield-stam-7');
    }
    if (offHandType === 'HOLDABLE') {
      return AFFORDABLE_ENCHANTS.find((e) => e.id === 'oh-caster-wisdom');
    }
    return AFFORDABLE_ENCHANTS.find((e) => e.id === 'mh-fiery');
  }

  const preferredIdsByRoleAndSlot = {
    [ROLES.MELEE]: {
      NECK: 'neck-str-5',
      BACK: 'back-agi-3',
      CHEST: 'kit-forceful-ap',
      WRIST: 'wrist-str-7',
      HANDS: 'kit-forceful-ap',
      LEGS: 'kit-forceful-ap',
      FEET: 'feet-agi-5',
      MAIN_HAND: 'mh-fiery',
    },
    [ROLES.TANK]: {
      NECK: 'neck-def-5',
      BACK: 'back-armor-70',
      CHEST: 'kit-rugged-stam-5',
      WRIST: 'wrist-def-7',
      HANDS: 'kit-rugged-stam-5',
      LEGS: 'kit-rugged-stam-5',
      FEET: 'kit-rugged-stam-5',
      MAIN_HAND: 'mh-fiery',
    },
    [ROLES.HUNTER]: {
      NECK: 'neck-agi-5',
      BACK: 'back-agi-3',
      CHEST: 'kit-forceful-ap',
      WRIST: 'wrist-agi-5',
      HANDS: 'kit-forceful-ap',
      LEGS: 'kit-forceful-ap',
      FEET: 'feet-agi-5',
      MAIN_HAND: 'mh-agi-hunter',
      RANGED: 'ranged-deadly-scope',
    },
    [ROLES.CASTER]: {
      NECK: 'neck-sp-6',
      BACK: 'back-armor-70',
      CHEST: 'kit-mystic-sp-6',
      WRIST: 'wrist-sp-16',
      HANDS: 'kit-mystic-sp-6',
      LEGS: 'kit-mystic-sp-6',
      FEET: 'feet-speed',
      MAIN_HAND: 'mh-revelation',
    },
    [ROLES.HEALER]: {
      NECK: 'neck-heal-11',
      BACK: 'back-armor-70',
      CHEST: 'chest-int-10',
      WRIST: 'wrist-sp-16',
      HANDS: 'kit-mystic-sp-6',
      LEGS: 'kit-mystic-sp-6',
      FEET: 'feet-speed',
      MAIN_HAND: 'mh-revelation',
    },
  };

  const targetId = preferredIdsByRoleAndSlot[safeRole]?.[slot];
  if (targetId) {
    const found = AFFORDABLE_ENCHANTS.find((e) => e.id === targetId);
    if (found) return found;
  }

  return (
    AFFORDABLE_ENCHANTS.find((e) => entryAppliesToSlot(e, slot) && e.roles.includes(safeRole)) ||
    AFFORDABLE_ENCHANTS.find((e) => entryAppliesToSlot(e, slot)) ||
    AFFORDABLE_ENCHANTS[0]
  );
}
