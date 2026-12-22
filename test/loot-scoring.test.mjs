import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { auditRoster } from '../src/scoring.mjs';
import { RATING_TO_PCT_DIVISOR, normalizeItemStats, scoreItemForRole } from '../src/loot-weights.mjs';
import {
  checkEligibility,
  rankDropForRoster,
  computeEasyUpgrades,
  buildBossPrepChecklist,
  buildLootPayload,
  scoreDropForPlayer,
  getCurrentItemsForDrop,
} from '../src/loot-scoring.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const RAW_PATH = path.join(ROOT_DIR, 'data', 'roster-raw.json');
const LOOT_RAW_PATH = path.join(ROOT_DIR, 'data', 'hyjal-loot-raw.json');
const PREP_RAW_PATH = path.join(ROOT_DIR, 'data', 'hyjal-prep.json');

function loadFixtures() {
  const raw = JSON.parse(fs.readFileSync(RAW_PATH, 'utf8'));
  const loot = JSON.parse(fs.readFileSync(LOOT_RAW_PATH, 'utf8'));
  const prep = JSON.parse(fs.readFileSync(PREP_RAW_PATH, 'utf8'));
  const audit = auditRoster(raw);
  const rawByName = new Map(raw.players.map((p) => [p.name, p]));
  const players = audit.players.map((p) => ({ ...p, rawItems: rawByName.get(p.name)?.armory?.items || [] }));
  return { raw, loot, prep, players };
}

test('normalizeItemStats maps Blizzard aliases, rating->pct divisor (10), and strips trailing commas', () => {
  assert.equal(RATING_TO_PCT_DIVISOR, 10);
  const norm = normalizeItemStats({
    armor: 50,
    stats: [
      { type: 'SPELL_DAMAGE_DONE', value: 21 },
      { type: 'SPELL_HEALING_DONE', value: 40 },
      { type: 'MANA_REGENERATION', value: 7 },
      { type: 'DEFENSE_SKILL_RATING', value: 11 },
      { type: 'HIT_RATING', value: 15 },
      { type: 'CRIT_RATING', value: 10 },
      { type: 'EXTRA_ARMOR', value: 100 },
      { type: 'BONUS_STAT_DAGGERS_SKILL,', value: 1 },
      { type: 'UNKNOWN_FUTURE_STAT', value: 5 },
    ],
  });

  assert.equal(norm.spellPower, 21);
  assert.equal(norm.healingPower, 40);
  assert.equal(norm.mp5, 7);
  assert.equal(norm.defense, 11);
  assert.equal(norm.hitPct, 1.5);
  assert.equal(norm.critPct, 1.0);
  assert.equal(norm.armor, 150);
  assert.equal(norm.weaponSkill, 1);
  assert.deepEqual(norm.unmappedStatTypes, ['UNKNOWN_FUTURE_STAT']);
});

test('checkEligibility enforces class, proficiency, non-gear book, and archetype gates', () => {
  const { loot, players } = loadFixtures();
  const mage = players.find((p) => p.name === 'Budds Lightyear');
  const tank = players.find((p) => p.name === 'Cytokine Stormz');
  const healer = players.find((p) => p.name === 'Whiteboi Dru');
  const hunter = players.find((p) => p.name === 'Carlos Mendez');
  const meleeWar = players.find((p) => p.name === 'Brother Grippy');

  const ironoak = loot.items.find((i) => i.name === 'Ironoak Breastplate');
  assert.equal(checkEligibility(ironoak, tank).eligible, true);
  assert.equal(checkEligibility(ironoak, meleeWar).eligible, false);
  assert.equal(checkEligibility(ironoak, meleeWar).gate, 'ARCHETYPE_TANK');

  const wand = loot.items.find((i) => i.name === 'Wand of Pale Light');
  assert.equal(checkEligibility(wand, healer).eligible, false);
  assert.equal(checkEligibility(wand, mage).eligible, false); // healingPower 23 > spellPower 8 * 1.5
  const priestHealer = players.find((p) => p.name === 'Thickee Mouse');
  assert.equal(checkEligibility(wand, priestHealer).eligible, true);

  const tome = loot.items.find((i) => i.name === 'Tome of Tranquilizing Shot');
  assert.equal(checkEligibility(tome, hunter).eligible, false);
  assert.equal(checkEligibility(tome, hunter).gate, 'NON_GEAR_BOOK');
});

test('weapon normalization: 2H vs MH+OH, 1H vs MH, Wand RANGED-only, and manualToken items', () => {
  const { loot, players } = loadFixtures();

  // Wand weaponDps (76.76) must NEVER score in melee
  const wand = loot.items.find((i) => i.name === 'Wand of Pale Light');
  const wandMeleeScore = scoreItemForRole(normalizeItemStats(wand), 'MELEE', 'Warrior', 'MAIN_HAND');
  assert.equal(wandMeleeScore.dpsPts, 0);

  // 2H compares against MH + OH combined
  const abyss = loot.items.find((i) => i.name === 'Abysswalker Greathammer');
  const rankedAbyss = rankDropForRoster(abyss, players);
  const brotherRow = rankedAbyss.rankings.find((r) => r.name === 'Brother Grippy');
  assert.ok(brotherRow, 'Expected Brother Grippy eligible for 2H Mace');
  assert.match(brotherRow.currentItem, /\+/, 'Expected MH + OH combined comparison for dual-wielder');

  // Tier Pauldrons & Libram flagged manualToken: true, never scored as 0 Sidegrade
  for (const tokenName of [
    'Corrupted Pauldrons of the Harbinger',
    'Corrupted Pauldrons of the Sentinel',
    'Corrupted Pauldrons of the Warden',
    'Libram of the Wild Sky',
  ]) {
    const drop = loot.items.find((i) => i.name === tokenName);
    const ranked = rankDropForRoster(drop, players);
    assert.equal(ranked.manualToken, true, `Expected manualToken=true on ${tokenName}`);
    assert.ok(ranked.rankings.length > 0, `Expected eligible raiders on ${tokenName}`);
    assert.equal(ranked.rankings[0].verdict, 'Token / Manual LC');
  }
});

test('computeEasyUpgrades flags weak slots (Whiteboi iLvl 40 cloak, Thickee iLvl 52 beads) & excludes cosmetics', () => {
  const { players } = loadFixtures();

  const whiteboi = players.find((p) => p.name === 'Whiteboi Dru');
  const wbUpgrades = computeEasyUpgrades(whiteboi);
  assert.ok(wbUpgrades.gearPointsTotal > 0);
  const cloakFlag = wbUpgrades.easyUpgrades.find((u) => u.itemName === 'Priestess Cloak');
  assert.ok(cloakFlag, 'Expected iLvl 40 Priestess Cloak flagged on Whiteboi Dru');
  assert.equal(cloakFlag.tier, 'TIER_A');

  const thickee = players.find((p) => p.name === 'Thickee Mouse');
  const tmUpgrades = computeEasyUpgrades(thickee);
  assert.ok(tmUpgrades.easyUpgrades.some((u) => u.itemName === 'Blessed Prayer Beads' && u.tier === 'TIER_A'));

  // Cosmetic SHIRT / TABARD / AMMO never flagged across entire roster
  for (const p of players) {
    const eu = computeEasyUpgrades(p);
    for (const u of eu.easyUpgrades) {
      assert.equal(['SHIRT', 'TABARD', 'AMMO'].includes(u.slot), false, `Cosmetic slot ${u.slot} leaked on ${p.name}`);
    }
  }
});

test('buildBossPrepChecklist produces role-tailored consumables and all 13 Hyjal bosses', () => {
  const { prep, players } = loadFixtures();
  const caster = players.find((p) => p.name === 'Budds Lightyear');
  const hunter = players.find((p) => p.name === 'Carlos Mendez');
  const tank = players.find((p) => p.name === 'Cytokine Stormz');

  const casterChecklist = buildBossPrepChecklist(caster, prep);
  assert.equal(casterChecklist.roleLabel, 'Caster DPS');
  assert.ok(casterChecklist.roleConsumables.some((c) => /Supreme Power/i.test(c.name)));
  assert.equal(casterChecklist.bossChecklists.length, 13);

  const hunterChecklist = buildBossPrepChecklist(hunter, prep);
  assert.ok(hunterChecklist.roleConsumables.some((c) => /Tranquilizing Shot/i.test(c.name)));

  const tankChecklist = buildBossPrepChecklist(tank, prep);
  assert.ok(tankChecklist.roleConsumables.some((c) => /Titans/i.test(c.name)));
  assert.ok(tankChecklist.bossChecklists.some((b) => b.resists.includes('Nature Resist')));
});

test('regression: zero cross-role leakage, relic/2H locks, and strict #1 BiS verdict gate across all tracked drops', () => {
  const { loot, players } = loadFixtures();

  const wildkeeper = loot.items.find((i) => i.name === "Wildkeeper's Cord");
  const wkNames = rankDropForRoster(wildkeeper, players).rankings.map((r) => r.name);
  assert.deepEqual(wkNames.sort(), ['Cornbob Porkbun', 'Whiteboi Dru']);
  for (const excluded of ['Aoe Ceo', 'Budds Lightyear', 'Sagad Dawnstone']) {
    assert.equal(wkNames.includes(excluded), false, `Wildkeeper's Cord must exclude ${excluded}`);
  }

  const libram = loot.items.find((i) => i.name === 'Libram of the Wild Sky');
  const libNames = rankDropForRoster(libram, players).rankings.map((r) => r.name);
  assert.deepEqual(libNames, ['Sagad Dawnstone']);

  for (const twoHandName of ['Halberd of Regret', 'Dreampiercer']) {
    const drop = loot.items.find((i) => i.name === twoHandName);
    const names = rankDropForRoster(drop, players).rankings.map((r) => r.name);
    assert.equal(names.includes('Cytokine Stormz'), false, `${twoHandName} must exclude Prot Warrior Cytokine Stormz`);
  }

  for (const drop of loot.items) {
    const ranked = rankDropForRoster(drop, players);
    for (const row of ranked.rankings) {
      if (row.deltaPts <= 0) {
        assert.notEqual(row.verdict, '#1 BiS Priority', `${drop.name} gave #1 BiS Priority to <=0 delta (${row.name})`);
      }
    }
  }
});

test('regression: zero cross-role weights and Use: cooldown crit not counted as passive crit', () => {
  const casterBelt = normalizeItemStats({
    itemSubclass: 'Leather',
    intellect: 11,
    spellPower: 16,
    healingPower: 16,
    mp5: 5,
    hitPct: 1.5,
  });
  assert.equal(scoreItemForRole(casterBelt, 'TANK', 'Druid', 'WAIST').hpsPts, 0);
  const tankCasterBeltOnlySp = normalizeItemStats({ spellPower: 20, intellect: 15, spirit: 10, mp5: 5 });
  assert.equal(scoreItemForRole(tankCasterBeltOnlySp, 'TANK', 'Warrior', 'WAIST').totalPts, 0);
  assert.equal(scoreItemForRole(tankCasterBeltOnlySp, 'MELEE', 'Rogue', 'WAIST').totalPts, 0);
  assert.equal(scoreItemForRole(normalizeItemStats({ hitPct: 2, strength: 10 }), 'HEALER', 'Druid', 'HANDS').totalPts, 0);

  const blackhands = normalizeItemStats({
    spells: [
      { description: 'Equip: Improves your chance to get a Critical Strike with Melee and Ranged attacks by 1.0%.' },
      { description: 'Use: Marks your target, increasing your Critical Strike chance against them by 5% for 20 sec.' },
    ],
  });
  assert.equal(blackhands.critPct, 1.0);
});

const syntheticChest = {
  id: 900001, name: 'Owned Hyjal Chest', raidId: 'hyjal-summit', bossId: 'bandalar', bossName: 'Bandalar',
  wing: 'Gatekeeper', slot: 'CHEST', itemSubclass: 'Cloth', quality: 'EPIC', ilvl: 65, icon: 'inv_chest_01',
  spellPower: 20, healingPower: 20, intellect: 10, stamina: 5, classes: null, equipEffects: [],
};
const syntheticBarrowChest = {
  ...syntheticChest, id: 900002, name: 'Owned Barrow Chest', raidId: 'barrow-deeps', bossId: 'chillhowl',
  bossName: 'Chillhowl', wing: 'Entrance', ilvl: 60,
};
const syntheticMage = {
  name: 'Test Mage', slug: 'test-mage', className: 'Mage', role: 'CASTER', spec: 'Fire', specLabel: 'Fire', status: 'OK',
  armory: { items: [{ id: 900001, name: 'Owned Hyjal Chest', slot: 'CHEST', ilvl: 65, itemSubclass: 'Cloth', spellPower: 20, intellect: 10 }] },
  rawItems: [{ id: 900001, name: 'Owned Hyjal Chest', slot: 'CHEST', ilvl: 65, itemSubclass: 'Cloth', spellPower: 20, intellect: 10 }],
};
const syntheticPriest = {
  name: 'Test Priest', slug: 'test-priest', className: 'Priest', role: 'HEALER', spec: 'Holy', specLabel: 'Holy', status: 'OK',
  armory: { items: [{ id: 900002, name: 'Owned Barrow Chest', slot: 'CHEST', ilvl: 60, itemSubclass: 'Cloth', healingPower: 20, intellect: 10 }] },
  rawItems: [{ id: 900002, name: 'Owned Barrow Chest', slot: 'CHEST', ilvl: 60, itemSubclass: 'Cloth', healingPower: 20, intellect: 10 }],
};

test('already-owned: owner gets Equipped verdict with deltaPts 0, never an upgrade recommendation', () => {
  const ranked = rankDropForRoster(syntheticChest, [syntheticMage, syntheticPriest]);
  const ownerRow = ranked.rankings.find((r) => r.name === 'Test Mage');
  assert.ok(ownerRow, 'Expected owner row in rankings');
  assert.equal(ownerRow.verdict, 'Equipped');
  assert.equal(ownerRow.alreadyOwned, true);
  assert.equal(ownerRow.deltaPts, 0);
  assert.equal(ownerRow.dpsDelta, 0);
  assert.equal(ownerRow.hpsDelta, 0);
  assert.equal(ownerRow.survDelta, 0);
  assert.equal(ownerRow.currentItem, 'Owned Hyjal Chest');
  assert.equal(ownerRow.currentPts, ownerRow.dropPts);
  assert.equal(ownerRow.reason, 'Already equipped');

  const single = scoreDropForPlayer(syntheticChest, syntheticMage);
  assert.equal(single.verdict, 'Equipped');
  assert.equal(single.deltaPts, 0);

  const priestRow = ranked.rankings.find((r) => r.name === 'Test Priest');
  assert.notEqual(priestRow.verdict, 'Equipped');
  assert.equal(priestRow.alreadyOwned, false);
});

test('multi-raid payload: guildDrops, ownedBy, raids summary incl. empty bosses, raidId preserved', () => {
  const lootRaw = {
    raids: [
      {
        id: 'hyjal-summit', name: 'Hyjal Summit', size: 20,
        bosses: [
          { id: 'bandalar', order: 1, name: 'Bandalar', wing: 'Gatekeeper' },
          { id: 'kathris', order: 2, name: 'Kathris', wing: 'North: Undergrove' },
        ],
      },
      {
        id: 'barrow-deeps', name: 'Barrow Deeps', size: 10,
        bosses: [
          { id: 'chillhowl', order: 1, name: 'Chillhowl', wing: 'Entrance' },
          { id: 'sonya-darkhallow', order: 2, name: 'Sonya Darkhallow', wing: 'Finale' },
        ],
      },
    ],
    items: [syntheticChest, syntheticBarrowChest],
  };
  const payload = buildLootPayload(lootRaw, { bosses: [] }, [syntheticMage, syntheticPriest]);

  assert.equal(payload.guildDrops.length, 2);
  assert.equal(payload.guildDrops[0].raidId, 'hyjal-summit');
  assert.equal(payload.guildDrops[0].raidName, 'Hyjal Summit');
  assert.equal(payload.guildDrops[0].dropId, 900001);
  assert.equal(payload.guildDrops[0].playerName, 'Test Mage');
  assert.equal(payload.guildDrops[0].playerSlug, 'test-mage');
  assert.equal(payload.guildDrops[0].equippedSlot, 'CHEST');
  assert.equal(payload.guildDrops[0].bossOrder, 1);
  assert.equal(payload.guildDrops[1].raidId, 'barrow-deeps');
  assert.equal(payload.guildDrops[1].dropId, 900002);
  assert.equal(payload.guildDrops[1].playerName, 'Test Priest');

  const hyjalDrop = payload.drops.find((d) => d.id === 900001);
  assert.equal(hyjalDrop.raidId, 'hyjal-summit');
  assert.equal(hyjalDrop.ownedBy.length, 1);
  assert.equal(hyjalDrop.ownedBy[0].name, 'Test Mage');
  assert.equal(hyjalDrop.ownedBy[0].slug, 'test-mage');
  assert.equal(hyjalDrop.ownedBy[0].spec, 'Fire');
  assert.equal(hyjalDrop.ownedBy[0].slot, 'CHEST');
  const barrowDrop = payload.drops.find((d) => d.id === 900002);
  assert.equal(barrowDrop.raidId, 'barrow-deeps');
  assert.equal(barrowDrop.ownedBy.length, 1);
  assert.equal(barrowDrop.ownedBy[0].name, 'Test Priest');

  const hyjal = payload.raids.find((r) => r.id === 'hyjal-summit');
  assert.equal(hyjal.size, 20);
  assert.equal(hyjal.bossCount, 2);
  assert.equal(hyjal.loggedBossCount, 1);
  assert.equal(hyjal.dropCount, 1);
  assert.equal(hyjal.guildDropCount, 1);
  const barrow = payload.raids.find((r) => r.id === 'barrow-deeps');
  assert.equal(barrow.size, 10);
  assert.equal(barrow.bossCount, 2);
  assert.equal(barrow.loggedBossCount, 1);
  assert.equal(barrow.dropCount, 1);
  assert.equal(barrow.guildDropCount, 1);
  assert.equal(payload.bosses.find((b) => b.id === 'sonya-darkhallow').raidId, 'barrow-deeps');
});

test('SHIELD drops compare against OFF_HAND equipped item', () => {
  const shieldDrop = {
    id: 900003, name: 'Test Shield', slot: 'SHIELD', itemSubclass: 'Shield', quality: 'EPIC', ilvl: 65,
    defense: 10, armor: 100, stamina: 10, classes: null, equipEffects: [],
  };
  const tank = {
    name: 'Test Tank', slug: 'test-tank', className: 'Warrior', role: 'TANK', spec: 'Protection', specLabel: 'Protection', status: 'OK',
    armory: { items: [{ id: 1, name: 'Old Shield', slot: 'OFF_HAND', ilvl: 50, defense: 5, armor: 50, itemSubclass: 'Shield' }] },
    rawItems: [{ id: 1, name: 'Old Shield', slot: 'OFF_HAND', ilvl: 50, defense: 5, armor: 50, itemSubclass: 'Shield' }],
  };
  const current = getCurrentItemsForDrop(shieldDrop, tank);
  assert.equal(current.length, 1);
  assert.equal(current[0].name, 'Old Shield');

  const row = rankDropForRoster(shieldDrop, [tank]).rankings.find((r) => r.name === 'Test Tank');
  assert.ok(row, 'Expected tank eligible for Shield');
  assert.equal(row.currentItem, 'Old Shield');
});
