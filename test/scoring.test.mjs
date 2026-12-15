import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ROLES,
  AFFORDABLE_ENCHANTS,
  EXCLUDED_ENCHANTS,
  classifyEnchant,
  getRecommendedEnchant,
} from '../src/catalog.mjs';
import {
  playerSlug,
  detectWeaponGroup,
  detectPlayerRole,
  scorePlayer,
  compareAuditedPlayers,
  auditRoster,
} from '../src/scoring.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const RAW_PATH = path.join(ROOT_DIR, 'data', 'roster-raw.json');

function loadRawRoster() {
  return JSON.parse(fs.readFileSync(RAW_PATH, 'utf8'));
}

test('catalog contains Tier 1, Tier 2, and Excluded Expensive/Raid-Gated enchants with required fields', () => {
  assert.ok(AFFORDABLE_ENCHANTS.length >= 15, 'Expected comprehensive affordable enchant catalog');
  assert.ok(EXCLUDED_ENCHANTS.length >= 6, 'Expected excluded expensive/raid-gated enchants');

  const tiers = new Set(AFFORDABLE_ENCHANTS.map((e) => e.tier));
  assert.ok(tiers.has('TIER_1_BUDGET'), 'Missing TIER_1_BUDGET enchants');
  assert.ok(tiers.has('TIER_2_MID'), 'Missing TIER_2_MID enchants');

  for (const entry of AFFORDABLE_ENCHANTS) {
    assert.ok(entry.name, 'Missing enchant name');
    assert.ok(entry.slot, `Missing slot on ${entry.name}`);
    assert.ok(Array.isArray(entry.roles) && entry.roles.length > 0, `Missing roles on ${entry.name}`);
    assert.ok(entry.effect, `Missing effect on ${entry.name}`);
    assert.ok(entry.source, `Missing source on ${entry.name}`);
  }

  const excludedNames = EXCLUDED_ENCHANTS.map((e) => e.name).join(' | ');
  assert.match(excludedNames, /Crusader/i);
  assert.match(excludedNames, /(Spell Power \+30|\+30 Spell Power)/i);
  assert.match(excludedNames, /(Healing Power \+55|\+55 Healing)/i);
  assert.match(excludedNames, /Greater Stats|All Stats \+4/i);
});

test('weapon group weights always normalize to exactly 10 pts across all 5 weapon archetypes', () => {
  const sumWeights = (weights) => Object.values(weights).reduce((acc, n) => acc + n, 0);

  // 2H Weapon
  const twoH = detectWeaponGroup([{ slot: 'MAIN_HAND', inventoryType: 'TWOHWEAPON' }], ROLES.MELEE);
  assert.equal(twoH.group, '2H');
  assert.equal(twoH.weights.MAIN_HAND, 10);
  assert.equal(sumWeights(twoH.weights), 10);

  // Dual-Wield
  const dw = detectWeaponGroup(
    [
      { slot: 'MAIN_HAND', inventoryType: 'WEAPON' },
      { slot: 'OFF_HAND', inventoryType: 'WEAPONOFFHAND' },
    ],
    ROLES.MELEE
  );
  assert.equal(dw.group, 'DW');
  assert.equal(dw.weights.MAIN_HAND, 5);
  assert.equal(dw.weights.OFF_HAND, 5);
  assert.equal(sumWeights(dw.weights), 10);

  // MH + Caster Off-Hand (HOLDABLE)
  const casterOh = detectWeaponGroup(
    [
      { slot: 'MAIN_HAND', inventoryType: 'WEAPONMAINHAND' },
      { slot: 'OFF_HAND', inventoryType: 'HOLDABLE' },
    ],
    ROLES.CASTER
  );
  assert.equal(casterOh.group, 'MH_CASTER_OH');
  assert.equal(casterOh.weights.MAIN_HAND, 7);
  assert.equal(casterOh.weights.OFF_HAND, 3);
  assert.equal(sumWeights(casterOh.weights), 10);

  // MH + Shield
  const shield = detectWeaponGroup(
    [
      { slot: 'MAIN_HAND', inventoryType: 'WEAPON' },
      { slot: 'OFF_HAND', inventoryType: 'SHIELD' },
    ],
    ROLES.TANK
  );
  assert.equal(shield.group, 'MH_SHIELD');
  assert.equal(shield.weights.MAIN_HAND, 6);
  assert.equal(shield.weights.OFF_HAND, 4);
  assert.equal(sumWeights(shield.weights), 10);

  // Hunter Ranged
  const hunter = detectWeaponGroup(
    [
      { slot: 'MAIN_HAND', inventoryType: 'TWOHWEAPON' },
      { slot: 'RANGED', inventoryType: 'RANGED' },
    ],
    ROLES.HUNTER
  );
  assert.equal(hunter.group, 'HUNTER_RANGED');
  assert.equal(hunter.weights.RANGED, 8);
  assert.equal(hunter.weights.MAIN_HAND, 2);
  assert.equal(sumWeights(hunter.weights), 10);
});

test('classifyEnchant handles NON_COMBAT, WRONG_ROLE, UPGRADEABLE, Minor Speed OK, and Enh Shaman SP legs', () => {
  // Non-combat enchants -> 100% penalty
  const spurs = classifyEnchant('Mithril Spurs', { slot: 'FEET', role: ROLES.MELEE });
  assert.equal(spurs.verdict, 'NON_COMBAT');
  assert.equal(spurs.penaltyRate, 1);

  const herb = classifyEnchant('Herbalism +5', { slot: 'HANDS', role: ROLES.HEALER });
  assert.equal(herb.verdict, 'NON_COMBAT');
  assert.equal(herb.penaltyRate, 1);

  // Wrong role: Strength +5 on Hunter wrist -> 100% penalty
  const strHunter = classifyEnchant('Strength +5', { slot: 'WRIST', role: ROLES.HUNTER });
  assert.equal(strHunter.verdict, 'WRONG_ROLE');
  assert.equal(strHunter.penaltyRate, 1);

  // Spell Power +6 on Enhancement Shaman legs -> UPGRADEABLE 40%
  const spEnh = classifyEnchant('Spell Power +6 and Armor +40', {
    slot: 'LEGS',
    role: ROLES.MELEE,
    isEnhancementShaman: true,
  });
  assert.equal(spEnh.verdict, 'UPGRADEABLE');
  assert.equal(spEnh.penaltyRate, 0.4);

  // Minor Speed Increase counts as OK
  const minorSpeed = classifyEnchant('Minor Speed Increase', { slot: 'FEET', role: ROLES.CASTER });
  assert.equal(minorSpeed.verdict, 'OK');
  assert.equal(minorSpeed.penaltyRate, 0);

  // Low-tier kits and Scope +2 -> UPGRADEABLE 40%
  const scope2 = classifyEnchant('Scope (+2 Damage)', { slot: 'RANGED', role: ROLES.HUNTER });
  assert.equal(scope2.verdict, 'UPGRADEABLE');
  assert.equal(scope2.penaltyRate, 0.4);

  const stam3 = classifyEnchant('Stamina +3 and Armor +24', { slot: 'LEGS', role: ROLES.MELEE });
  assert.equal(stam3.verdict, 'UPGRADEABLE');
  assert.equal(stam3.penaltyRate, 0.4);

  const stam4 = classifyEnchant('Stamina +4 and Armor +32', { slot: 'FEET', role: ROLES.MELEE });
  assert.equal(stam4.verdict, 'UPGRADEABLE');
  assert.equal(stam4.penaltyRate, 0.4);

  const sp4 = classifyEnchant('Spell Power +4 and Armor +24', { slot: 'CHEST', role: ROLES.CASTER });
  assert.equal(sp4.verdict, 'UPGRADEABLE');
  assert.equal(sp4.penaltyRate, 0.4);

  // Newly verified live enchants
  assert.equal(classifyEnchant('Healing Spells +11, Damage Spells +4', { slot: 'NECK', role: ROLES.HEALER }).verdict, 'OK');
  assert.equal(classifyEnchant('Agility +10', { slot: 'HANDS', role: ROLES.MELEE }).verdict, 'OK');
  assert.equal(classifyEnchant('Spirit +7', { slot: 'WRIST', role: ROLES.HEALER }).verdict, 'OK');
  assert.equal(classifyEnchant('Spell Power +5 and Armor +32', { slot: 'LEGS', role: ROLES.HEALER }).verdict, 'OK');
  assert.equal(classifyEnchant('Insight', { slot: 'MAIN_HAND', role: ROLES.HEALER }).verdict, 'OK');
});

test('socketBonus (e.g. Windfury 4 / Spellstone 3) is NEVER counted as an enchant', () => {
  const raw = loadRawRoster();
  const jug = raw.players.find((p) => p.name === 'Jug Oathbrew');
  assert.ok(jug, 'Jug Oathbrew missing from roster-raw.json');

  const scored = scorePlayer(jug);
  const mh = scored.slots.find((s) => s.slot === 'MAIN_HAND');
  assert.ok(mh);
  assert.equal(mh.currentEnchant, null);
  assert.equal(mh.socketBonus, 'Windfury 4');
  assert.equal(mh.verdict, 'MISSING');

  const cloud = raw.players.find((p) => p.name === 'Cloud Bane');
  assert.ok(cloud, 'Cloud Bane missing from roster-raw.json');
  const scoredCloud = scorePlayer(cloud);
  const cloudMh = scoredCloud.slots.find((s) => s.slot === 'MAIN_HAND');
  assert.equal(cloudMh.currentEnchant, 'Revelation');
  assert.equal(cloudMh.socketBonus, null);
  assert.equal(cloudMh.verdict, 'OK');

  // Synthetic socketBonus-only item must still score MISSING
  const syntheticSpellstone = scorePlayer({
    name: 'Test Warlock',
    status: 'FOUND',
    logRoles: ['DPS'],
    armory: {
      className: 'Warlock',
      items: [{ slot: 'MAIN_HAND', inventoryType: 'WEAPON', name: 'Witchblade', enchant: null, socketBonus: 'Spellstone 3' }],
    },
    talents: [{ active: true, trees: [{ name: 'Affliction', points: 31 }] }],
  });
  const synthMh = syntheticSpellstone.slots.find((s) => s.slot === 'MAIN_HAND');
  assert.equal(synthMh.currentEnchant, null);
  assert.equal(synthMh.socketBonus, 'Spellstone 3');
  assert.equal(synthMh.verdict, 'MISSING');
});

test('audits all 19 live players: 19 scored OK, 0 VERIFY, Dec 15 2026 live freshness & invariants', () => {
  const raw = loadRawRoster();
  const audit = auditRoster(raw);

  assert.equal(audit.players.length, 19);
  const verified = audit.players.filter((p) => p.status === 'OK');
  const unverified = audit.players.filter((p) => p.status === 'VERIFY');
  assert.equal(verified.length, 19);
  assert.equal(unverified.length, 0);

  // Real foreverarmoury.com URL and Dec 15, 2026 ISO freshness timestamps on all 19 players
  for (const p of verified) {
    assert.match(p.armoryUrl, /^https:\/\/foreverarmoury\.com\/armoury\?q=.*&region=us$/);
    assert.ok(p.missingScore >= 0 && p.missingScore <= 100);
    assert.match(p.lastLogin, /^2026-12-15T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    assert.match(p.armoryFetchedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  }

  // Previously 403-blocked players are now live & scored
  const gerthy = audit.players.find((x) => x.name === 'Gerthy Bahkshawts');
  assert.ok(gerthy, 'Missing Gerthy Bahkshawts');
  assert.equal(gerthy.status, 'OK');
  assert.equal(gerthy.equippedValidQty, 3);
  assert.equal(gerthy.slots.find((s) => s.slot === 'HANDS').verdict, 'OK');

  const tiny = audit.players.find((x) => x.name === 'Tiny Smoke');
  assert.ok(tiny, 'Missing Tiny Smoke');
  assert.equal(tiny.status, 'OK');
  assert.equal(tiny.role, ROLES.CASTER);
  assert.equal(tiny.slots.find((s) => s.slot === 'CHEST').verdict, 'UPGRADEABLE');

  // Whiteboi Dru live Restoration spec & 9/9 enchants (Dec 15 live snapshot)
  const whiteboi = audit.players.find((x) => x.name === 'Whiteboi Dru');
  assert.ok(whiteboi, 'Missing Whiteboi Dru');
  assert.equal(whiteboi.role, ROLES.HEALER);
  assert.equal(whiteboi.equippedValidQty, 9);
  assert.equal(whiteboi.badges.some((b) => b.code === 'SPEC_MISMATCH'), false);
  assert.equal(whiteboi.slots.find((s) => s.slot === 'NECK').verdict, 'OK');
  assert.equal(whiteboi.slots.find((s) => s.slot === 'WRIST').verdict, 'OK');
  assert.equal(whiteboi.slots.find((s) => s.slot === 'MAIN_HAND').verdict, 'OK');

  // Non-combat & upgradeable assertions on live players
  const cornbob = audit.players.find((x) => x.name === 'Cornbob Porkbun');
  assert.equal(cornbob.slots.find((s) => s.slot === 'HANDS').verdict, 'NON_COMBAT');

  const carlos = audit.players.find((x) => x.name === 'Carlos Mendez');
  assert.equal(carlos.guild, 'Suppressed');
  assert.equal(carlos.equippedValidQty, 4);
  assert.equal(carlos.slots.find((s) => s.slot === 'RANGED').verdict, 'OK');

  const cytokine = audit.players.find((x) => x.name === 'Cytokine Stormz');
  assert.equal(cytokine.equippedValidQty, 6);
  assert.equal(cytokine.slots.find((s) => s.slot === 'OFF_HAND').verdict, 'OK');

  // Spec mismatch badge on Fällën Lëäf
  const fallen = audit.players.find((x) => x.name === 'Fällën Lëäf');
  assert.ok(fallen.badges.some((b) => b.code === 'SPEC_MISMATCH'), 'Fällën Lëäf missing SPEC_MISMATCH badge');

  // Dual role badge on Aoe Ceo
  const aoe = audit.players.find((x) => x.name === 'Aoe Ceo');
  assert.equal(aoe.role, ROLES.TANK);
  assert.ok(aoe.badges.some((b) => b.code === 'DUAL_ROLE'));

  // Grouped shopping list collapses repeated armor kits / enchants
  const zero = audit.players.find((x) => x.name === 'Zero Focus');
  assert.ok(zero.shoppingList.some((item) => item.count >= 2), 'Expected collapsed multi-slot shopping list entry');
});

test('back slot weight is 4 for melee/tank/hunter and 3 for caster/healer', () => {
  const caster = scorePlayer({
    name: 'Test Caster',
    status: 'FOUND',
    logRoles: ['DPS'],
    armory: {
      className: 'Mage',
      items: [
        { slot: 'BACK', inventoryType: 'CLOAK', name: 'Test Cloak', enchant: null },
        { slot: 'MAIN_HAND', inventoryType: 'TWOHWEAPON', name: 'Test Staff', enchant: 'Revelation' },
      ],
    },
    talents: [{ active: true, trees: [{ name: 'Arcane', points: 31 }] }],
  });
  const backCaster = caster.slots.find((s) => s.slot === 'BACK');
  assert.equal(backCaster.weight, 3);

  const melee = scorePlayer({
    name: 'Test Melee',
    status: 'FOUND',
    logRoles: ['DPS'],
    armory: {
      className: 'Warrior',
      items: [
        { slot: 'BACK', inventoryType: 'CLOAK', name: 'Test Cloak', enchant: null },
        { slot: 'MAIN_HAND', inventoryType: 'TWOHWEAPON', name: 'Test Axe', enchant: 'Crusader' },
      ],
    },
    talents: [{ active: true, trees: [{ name: 'Fury', points: 31 }] }],
  });
  const backMelee = melee.slots.find((s) => s.slot === 'BACK');
  assert.equal(backMelee.weight, 4);
});

test('deterministic sorting and tie-breaking places OK sorted by missingScore DESC and VERIFY at bottom', () => {
  const rows = [
    { name: 'Zed', status: 'VERIFY', missingScore: null, missingQty: null, weightedMissingPoints: null },
    { name: 'Beta', status: 'OK', missingScore: 50, missingQty: 4, weightedMissingPoints: 20 },
    { name: 'Alpha', status: 'OK', missingScore: 50, missingQty: 4, weightedMissingPoints: 20 },
    { name: 'Top', status: 'OK', missingScore: 100, missingQty: 9, weightedMissingPoints: 50 },
    { name: 'QtyTie', status: 'OK', missingScore: 50, missingQty: 5, weightedMissingPoints: 20 },
  ];

  const sorted = [...rows].sort((a, b) => compareAuditedPlayers(a, b, 'default'));
  assert.deepEqual(
    sorted.map((r) => r.name),
    ['Top', 'QtyTie', 'Alpha', 'Beta', 'Zed']
  );

  // Verify ascending missingScore sort still keeps VERIFY last or predictable
  const asc = [...rows].sort((a, b) => compareAuditedPlayers(a, b, 'missingScore', 'asc'));
  assert.equal(asc[asc.length - 1].name, 'Zed');
});

test('hostile & corrupt input resilience (nulls, missing armory/items, unknown role/slot)', () => {
  const emptyPlayer = scorePlayer(null);
  assert.equal(emptyPlayer.status, 'VERIFY');
  assert.equal(emptyPlayer.missingScore, null);

  const corrupt = scorePlayer({
    name: 'Corrupt',
    status: 'FOUND',
    armory: { className: null, items: [null, { slot: 'UNKNOWN_SLOT', enchant: null }, { slot: 'CHEST', enchant: '' }] },
    talents: null,
  });
  assert.equal(corrupt.status, 'OK');
  assert.equal(corrupt.missingScore, 100);
  assert.equal(corrupt.missingQty, 1);

  const rec = getRecommendedEnchant('CHEST', 'UNKNOWN_ROLE');
  assert.ok(rec, 'Fallback recommendation should still exist for unknown role');
});

test('playerSlug folds accents deterministically and produces 19 unique slugs on live roster', () => {
  assert.equal(playerSlug('Mana Check'), 'mana-check');
  assert.equal(playerSlug('Fällën Lëäf'), 'fallen-leaf');
  assert.equal(playerSlug('Tatertot Surprise'), 'tatertot-surprise');
  assert.equal(playerSlug('Cytokine Stormz'), 'cytokine-stormz');
  assert.equal(playerSlug(null), '');

  const raw = loadRawRoster();
  const audit = auditRoster(raw);
  const slugs = audit.players.map((p) => p.slug);
  assert.equal(slugs.length, 19);
  assert.equal(new Set(slugs).size, 19, 'Expected all 19 roster player slugs to be unique');
  for (const s of slugs) {
    assert.match(s, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  }
  assert.equal(audit.players.find((p) => p.name === 'Fällën Lëäf').slug, 'fallen-leaf');
  assert.equal(audit.players.find((p) => p.name === 'Mana Check').slug, 'mana-check');
});
