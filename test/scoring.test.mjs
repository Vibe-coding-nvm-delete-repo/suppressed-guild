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

test('socketBonus is NEVER counted as an enchant (derived from live Dec 16 raw items)', () => {
  const raw = loadRawRoster();
  const rawMainHand = (player) => (player.armory?.items || []).find((i) => i.slot === 'MAIN_HAND');
  const jug = raw.players.find((p) => p.name === 'Jug Oathbrew');
  assert.ok(jug, 'Jug Oathbrew missing from roster-raw.json');

  const scored = scorePlayer(jug);
  const mh = scored.slots.find((s) => s.slot === 'MAIN_HAND');
  assert.ok(mh);
  assert.equal(mh.socketBonus, rawMainHand(jug)?.socketBonus ?? null);
  assert.equal(mh.currentEnchant, rawMainHand(jug)?.enchant || null);
  if (!rawMainHand(jug)?.enchant) assert.equal(mh.verdict, 'MISSING');

  const cloud = raw.players.find((p) => p.name === 'Cloud Bane');
  assert.ok(cloud, 'Cloud Bane missing from roster-raw.json');
  const scoredCloud = scorePlayer(cloud);
  const cloudMh = scoredCloud.slots.find((s) => s.slot === 'MAIN_HAND');
  assert.equal(cloudMh.currentEnchant, rawMainHand(cloud)?.enchant || null);
  assert.equal(cloudMh.socketBonus, rawMainHand(cloud)?.socketBonus ?? null);
  if (rawMainHand(cloud)?.enchant) assert.notEqual(cloudMh.verdict, 'MISSING');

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

const SLOT_VERDICTS = new Set(['OK', 'MISSING', 'UPGRADEABLE', 'NON_COMBAT', 'WRONG_ROLE', 'N/A']);

function countVerdicts(applicable, verdict) {
  return applicable.filter((s) => s.verdict === verdict).length;
}

function countBadVerdicts(applicable) {
  return applicable.filter((s) => s.verdict !== 'OK' && s.verdict !== 'UPGRADEABLE').length;
}

function assertBadgesWellFormed(player) {
  assert.ok(Array.isArray(player.badges) && player.badges.every((b) => typeof b.code === 'string' && b.code), `${player.name} badges`);
}

function assertShoppingListWellFormed(player) {
  assert.ok(player.shoppingList.every((item) => item.count >= 1 && item.label), `${player.name} shopping list`);
}

function assertSlotVerdictsKnown(player) {
  for (const s of player.slots) assert.ok(SLOT_VERDICTS.has(s.verdict), `${player.name} ${s.slot} verdict ${s.verdict}`);
}

function assertSlotInvariantsForPlayer(p) {
  const applicable = p.slots.filter((s) => s.applicable);
  assert.equal(p.equippedValidQty, countVerdicts(applicable, 'OK'), `${p.name} equippedValidQty`);
  assert.equal(p.upgradeQty, countVerdicts(applicable, 'UPGRADEABLE'), `${p.name} upgradeQty`);
  assert.equal(p.missingQty, countBadVerdicts(applicable), `${p.name} missingQty`);
  assert.equal(p.equippedValidQty + p.upgradeQty + p.missingQty, applicable.length, `${p.name} slot total`);
  assertSlotVerdictsKnown(p);
  assertBadgesWellFormed(p);
  assertShoppingListWellFormed(p);
}

function assertPlayerSlotInvariants(players) {
  for (const p of players) assertSlotInvariantsForPlayer(p);
}

function assertVerifiedPlayerInvariants(verified, isoRe) {
  for (const p of verified) {
    assert.match(p.armoryUrl, /^https:\/\/foreverarmoury\.com\/armoury\?q=.*&region=us$/);
    assert.ok(p.missingScore >= 0 && p.missingScore <= 100);
    if (p.lastLogin) assert.match(p.lastLogin, isoRe);
    if (p.armoryFetchedAt) assert.match(p.armoryFetchedAt, isoRe);
  }
}

function assertUnverifiedInvariants(unverified) {
  for (const p of unverified) assert.equal(p.missingScore, null);
}

function assertNamedPlayersPresent(audit, names) {
  for (const name of names) assert.ok(audit.players.some((x) => x.name === name), `Missing ${name}`);
}

test('audits live roster players with scoring invariants', () => {
  const raw = loadRawRoster();
  const audit = auditRoster(raw);

  assert.equal(audit.players.length, raw.players.length);
  const verified = audit.players.filter((p) => p.status === 'OK');
  const unverified = audit.players.filter((p) => p.status === 'VERIFY');
  assert.equal(verified.length + unverified.length, audit.players.length);
  const isoRe = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
  assertPlayerSlotInvariants(audit.players);
  assertVerifiedPlayerInvariants(verified, isoRe);
  assertUnverifiedInvariants(unverified);
  const namedRoster = ['Gerthy Bahkshawts', 'Tiny Smoke', 'Whiteboi Dru', 'Cornbob Porkbun', 'Carlos Mendez'];
  const namedRosterExtra = ['Cytokine Stormz', 'Möjo Sodope', 'Aoe Ceo', 'Sagad Dawnstone'];
  assertNamedPlayersPresent(audit, [...namedRoster, ...namedRosterExtra]);
  assert.equal(audit.summary.totalPlayers, audit.players.length);
  assert.equal(
    audit.summary.totalEquippedValid,
    verified.reduce((sum, p) => sum + p.equippedValidQty, 0)
  );
  assert.equal(
    audit.summary.totalApplicableSlots,
    verified.reduce((sum, p) => sum + p.slots.filter((s) => s.applicable).length, 0)
  );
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

test('playerSlug folds accents deterministically and produces unique slugs on live roster', () => {
  assert.equal(playerSlug('Mana Check'), 'mana-check');
  assert.equal(playerSlug('Fällën Lëäf'), 'fallen-leaf');
  assert.equal(playerSlug('Tatertot Surprise'), 'tatertot-surprise');
  assert.equal(playerSlug('Cytokine Stormz'), 'cytokine-stormz');
  assert.equal(playerSlug(null), '');

  const raw = loadRawRoster();
  const audit = auditRoster(raw);
  const slugs = audit.players.map((p) => p.slug);
  assert.equal(slugs.length, raw.players.length);
  assert.equal(new Set(slugs).size, slugs.length, 'Expected all roster player slugs to be unique');
  for (const s of slugs) {
    assert.match(s, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  }
  assert.equal(audit.players.find((p) => p.name === 'Möjo Sodope').slug, 'mojo-sodope');
  assert.equal(audit.players.find((p) => p.name === 'Sagad Dawnstone').slug, 'sagad-dawnstone');
});
