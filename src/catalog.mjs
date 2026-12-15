import {
  ROLES,
  ROLE_LABELS,
  CORE_AUDIT_SLOTS,
  SLOT_LABELS,
  TIERS,
  TIER_LABELS,
  EXCLUDED_ENCHANTS,
  entryAppliesToSlot,
  matchNonCombat,
  matchLowTier,
  matchExcluded,
  matchFallbackHeuristic,
} from './catalog-excluded.mjs';
import { AFFORDABLE_ENCHANTS } from './catalog-affordable.mjs';

export {
  ROLES,
  ROLE_LABELS,
  CORE_AUDIT_SLOTS,
  SLOT_LABELS,
  TIERS,
  TIER_LABELS,
  AFFORDABLE_ENCHANTS,
  EXCLUDED_ENCHANTS,
};

function matchEnhancementLegs(trimmed, slot, isEnhancementShaman) {
  if (!isEnhancementShaman || slot !== 'LEGS' || !/spell power \+(5|6)/i.test(trimmed)) return null;
  return {
    verdict: 'UPGRADEABLE',
    penaltyRate: 0.4,
    reason: 'Caster kit on Enhancement Shaman (helps shocks, but Forceful AP +10 / Rugged Stam +5 preferred)',
    matchedCatalogEntry: AFFORDABLE_ENCHANTS.find((e) => e.id === 'kit-mystic-sp-6') || null,
  };
}

function matchAffordableCatalog(trimmed, slot, role) {
  const slotMatches = AFFORDABLE_ENCHANTS.filter(
    (e) => entryAppliesToSlot(e, slot) && e.patterns.some((p) => p.test(trimmed))
  );
  if (slotMatches.length === 0) return null;

  const roleMatch = slotMatches.find((e) => e.roles.includes(role));
  if (roleMatch) {
    return {
      verdict: 'OK',
      penaltyRate: 0,
      reason: `Valid ${TIER_LABELS[roleMatch.tier]} enchant`,
      matchedCatalogEntry: roleMatch,
    };
  }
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

/**
 * Classifies an equipped enchant string for a given slot and player role.
 * Returns { verdict, penaltyRate, reason, matchedCatalogEntry }.
 */
export function classifyEnchant(enchantName, { slot = null, role = ROLES.MELEE, isEnhancementShaman = false } = {}) {
  if (typeof enchantName !== 'string' || !enchantName.trim()) {
    return { verdict: 'MISSING', penaltyRate: 1, reason: 'No enchant equipped on slot', matchedCatalogEntry: null };
  }

  const trimmed = enchantName.trim();
  const ctx = { slot, role, isEnhancementShaman };

  return (
    matchNonCombat(trimmed) ||
    matchLowTier(trimmed) ||
    matchExcluded(trimmed, slot, role) ||
    matchEnhancementLegs(trimmed, slot, isEnhancementShaman) ||
    matchAffordableCatalog(trimmed, slot, role) ||
    matchFallbackHeuristic(trimmed, ctx)
  );
}

const PREFERRED_IDS_BY_ROLE = {
  [ROLES.MELEE]: {
    NECK: 'neck-str-5', BACK: 'back-agi-3', CHEST: 'kit-forceful-ap',
    WRIST: 'wrist-str-7', HANDS: 'kit-forceful-ap', LEGS: 'kit-forceful-ap',
    FEET: 'feet-agi-5', MAIN_HAND: 'mh-fiery',
  },
  [ROLES.TANK]: {
    NECK: 'neck-def-5', BACK: 'back-armor-70', CHEST: 'kit-rugged-stam-5',
    WRIST: 'wrist-def-7', HANDS: 'kit-rugged-stam-5', LEGS: 'kit-rugged-stam-5',
    FEET: 'kit-rugged-stam-5', MAIN_HAND: 'mh-fiery',
  },
  [ROLES.HUNTER]: {
    NECK: 'neck-agi-5', BACK: 'back-agi-3', CHEST: 'kit-forceful-ap',
    WRIST: 'wrist-agi-5', HANDS: 'kit-forceful-ap', LEGS: 'kit-forceful-ap',
    FEET: 'feet-agi-5', MAIN_HAND: 'mh-agi-hunter', RANGED: 'ranged-deadly-scope',
  },
  [ROLES.CASTER]: {
    NECK: 'neck-sp-6', BACK: 'back-armor-70', CHEST: 'kit-mystic-sp-6',
    WRIST: 'wrist-sp-16', HANDS: 'kit-mystic-sp-6', LEGS: 'kit-mystic-sp-6',
    FEET: 'feet-speed', MAIN_HAND: 'mh-revelation',
  },
  [ROLES.HEALER]: {
    NECK: 'neck-heal-11', BACK: 'back-armor-70', CHEST: 'chest-int-10',
    WRIST: 'wrist-sp-16', HANDS: 'kit-mystic-sp-6', LEGS: 'kit-mystic-sp-6',
    FEET: 'feet-speed', MAIN_HAND: 'mh-revelation',
  },
};

const OFF_HAND_BY_TYPE = {
  SHIELD: 'oh-shield-stam-7',
  HOLDABLE: 'oh-caster-wisdom',
};

/**
 * Returns the primary recommended affordable enchant for a slot & role.
 */
export function getRecommendedEnchant(slot, role, { offHandType = null } = {}) {
  const safeRole = ROLE_LABELS[role] ? role : ROLES.MELEE;

  if (slot === 'OFF_HAND') {
    const id = OFF_HAND_BY_TYPE[offHandType] || 'mh-fiery';
    return AFFORDABLE_ENCHANTS.find((e) => e.id === id);
  }

  const targetId = PREFERRED_IDS_BY_ROLE[safeRole]?.[slot];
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
