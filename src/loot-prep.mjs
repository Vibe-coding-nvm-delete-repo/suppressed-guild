import { ROLES } from './catalog.mjs';
import { ARCHETYPE_LABELS } from './loot-weights.mjs';

const ROLE_CONSUMABLES = {
  [ROLES.TANK]: [
    { id: 'tank-flask', category: 'Flask', name: 'Flask of the Titans', detail: '+1200 HP (persists through death)', qty: '2' },
    { id: 'tank-def-elixir', category: 'Elixir', name: 'Elixir of Superior Defense + Mongoose', detail: '+450 Armor & +25 Agi / 2% Crit', qty: '4 each' },
    { id: 'tank-food', category: 'Food', name: 'Dirge\'s Kickin\' Chimaerok Chops / Tender Wolf Steak', detail: '+25 Stamina (or +12 Stam/Spi)', qty: '10' },
    { id: 'tank-pots', category: 'Potions', name: 'Greater Stoneshield + Lesser Invulnerability Potion', detail: '+2000 Armor & Bandalar LIP safety', qty: '5+3' },
  ],
  [ROLES.HEALER]: [
    { id: 'heal-flask', category: 'Flask', name: 'Flask of Distilled Wisdom', detail: '+2000 Max Mana', qty: '2' },
    { id: 'heal-elixir', category: 'Elixir / Oil', name: 'Mageblood Potion + Brilliant Mana Oil', detail: '+12 MP5 & +12 MP5 / +25 Heal', qty: '4+1' },
    { id: 'heal-food', category: 'Food', name: 'Nightfin Soup / Sagefish Delight', detail: '+8 MP5 / +6 MP5', qty: '10' },
    { id: 'heal-pots', category: 'Potions', name: 'Major Mana Potion + Dark / Demonic Rune', detail: 'Essential for Bandalar, Elder Minderel & Nythus', qty: '10+5' },
  ],
  [ROLES.MELEE]: [
    { id: 'melee-elixir', category: 'Elixirs', name: 'Elixir of the Mongoose + Juju Power / Giants', detail: '+25 Agi/2% Crit + +25-30 Str', qty: '5 each' },
    { id: 'melee-stone', category: 'Weapon Buff', name: 'Elemental Sharpening Stone / Windfury / Poisons', detail: '+2% Crit (avoid MH stone if Windfury active)', qty: '4' },
    { id: 'melee-food', category: 'Food', name: 'Smoked Desert Dumplings / Grilled Squid', detail: '+20 Str (or +10 Agi for Rogue)', qty: '10' },
    { id: 'melee-pots', category: 'Potions', name: 'Mighty Rage / Thistle Tea + Free Action / LIP', detail: 'Burst burn phases + emergency threat drop', qty: '5+3' },
  ],
  [ROLES.CASTER]: [
    { id: 'caster-flask', category: 'Flask / Elixir', name: 'Flask of Supreme Power (or Greater Arcane Elixir)', detail: '+150 SP (or +35 SP + school elixir)', qty: '2 or 5' },
    { id: 'caster-oil', category: 'Weapon Buff', name: 'Brilliant Wizard Oil', detail: '+36 Spell Damage & +1% Spell Crit', qty: '1' },
    { id: 'caster-food', category: 'Food', name: 'Runn Tum Tuber Surprise / Sagefish Delight', detail: '+10 Int / +6 MP5', qty: '10' },
    { id: 'caster-pots', category: 'Potions', name: 'Major Mana Potion + Lesser Invulnerability Potion', detail: 'Kathris / Wild King burn & LIP aggro save', qty: '10+3' },
  ],
  [ROLES.HUNTER]: [
    { id: 'hunter-elixir', category: 'Elixirs', name: 'Elixir of the Mongoose + Mageblood Potion', detail: '+25 Agi / 2% Crit + 12 MP5', qty: '5 each' },
    { id: 'hunter-ammo', category: 'Ammo / Stone', name: 'Thorium Headed Arrows / Doomshot + Sharpening', detail: 'Highest DPS quiver stock for 13 bosses', qty: '3000+' },
    { id: 'hunter-food', category: 'Food', name: 'Grilled Squid', detail: '+10 Agility', qty: '10' },
    { id: 'hunter-pots', category: 'Potions', name: 'Major Mana Potion + Restorative / LIP', detail: 'Multi-phase mana sustain + emergency feign backup', qty: '8+3' },
  ],
};

const RESIST_MATCHERS = [
  { key: 'Nature Resist', re: /Nature Resist|Nature Protection/i },
  { key: 'Shadow Resist', re: /Shadow Prot|Shadow Aura|Shadow Resistance|Shadow\/Arcane/i },
  { key: 'Arcane Resist', re: /Arcane Protection|Shadow\/Arcane/i },
  { key: 'Fire Resist', re: /Fire Protection/i },
  { key: 'Frost / Knockback', re: /Howling Wind|Freezing|Frost/i },
];

const CONSUMABLE_MATCHERS = [
  { key: 'Nature Prot Pot', re: /Nature Protection Potion|Nature Prot/i },
  { key: 'Shadow/Arcane Prot Pot', re: /Shadow\/Arcane Protection|Prot Pots/i },
  { key: 'Fire Prot Pot', re: /Fire Protection|Fire Prot/i },
  { key: 'LIP (Lesser Invuln)', re: /\bLIP\b|Lesser Invulnerability/i },
  { key: 'Swiftness Potion', re: /Swiftness Potion/i },
  { key: 'Mana Potions', re: /Mana Pot/i },
  { key: 'Goblin Sapper Charge', re: /Goblin Sapper|Sappers/i },
  { key: 'DPS Burst Potions', re: /DPS burst potions|cooldowns & potions/i },
];

function extractMatchingKeywords(text, matchers) {
  return matchers.filter((m) => m.re.test(text)).map((m) => m.key);
}

function summarizeBossForPlayer(boss, className) {
  const bullets = boss.raidPrep?.bullets || [];
  const tags = boss.raidPrep?.classTags || [];
  const combined = [...bullets, ...tags.map((t) => t.text)].join(' | ');
  const classLower = String(className || '').toLowerCase();

  const matchingTags = tags
    .filter((t) => t.cls === 'all' || t.cls === classLower)
    .map((t) => t.text);

  return {
    bossId: boss.id,
    order: boss.order,
    bossName: boss.name,
    wing: boss.wing,
    wipeRuleTitle: boss.wipeRule?.title || '',
    resists: extractMatchingKeywords(combined, RESIST_MATCHERS),
    consumables: extractMatchingKeywords(combined, CONSUMABLE_MATCHERS),
    classDuties: matchingTags,
    bullets,
  };
}

/**
 * Generates role-tailored consumables and per-boss Hyjal Summit readiness checklist.
 */
export function buildBossPrepChecklist(player, hyjalPrep) {
  const roleKey = player?.role || ROLES.MELEE;
  const className = player?.className || 'Unknown';
  const bosses = Array.isArray(hyjalPrep?.bosses) ? hyjalPrep.bosses : [];
  const roleConsumables = (ROLE_CONSUMABLES[roleKey] || ROLE_CONSUMABLES[ROLES.MELEE]).map((c) => ({ ...c }));

  if (className === 'Hunter') {
    roleConsumables.push({
      id: 'hunter-tranq-tome',
      category: 'Boss Utility',
      name: 'Tome of Tranquilizing Shot (Drops Tracker Stillwind)',
      detail: 'Required immediately for Council of Thorns Feral Enrage',
      qty: '1',
    });
  }

  return {
    roleKey,
    roleLabel: ARCHETYPE_LABELS[roleKey] || 'Melee DPS',
    roleConsumables,
    bossChecklists: bosses.map((b) => summarizeBossForPlayer(b, className)),
  };
}
