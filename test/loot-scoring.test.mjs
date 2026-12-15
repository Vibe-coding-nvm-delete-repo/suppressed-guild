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
  const mage = players.find((p) => p.name === 'Mana Check');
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
  const mana = players.find((p) => p.name === 'Mana Check');
  const hunter = players.find((p) => p.name === 'Carlos Mendez');
  const tank = players.find((p) => p.name === 'Cytokine Stormz');

  const casterChecklist = buildBossPrepChecklist(mana, prep);
  assert.equal(casterChecklist.roleLabel, 'Caster DPS');
  assert.ok(casterChecklist.roleConsumables.some((c) => /Supreme Power/i.test(c.name)));
  assert.equal(casterChecklist.bossChecklists.length, 13);

  const hunterChecklist = buildBossPrepChecklist(hunter, prep);
  assert.ok(hunterChecklist.roleConsumables.some((c) => /Tranquilizing Shot/i.test(c.name)));

  const tankChecklist = buildBossPrepChecklist(tank, prep);
  assert.ok(tankChecklist.roleConsumables.some((c) => /Titans/i.test(c.name)));
  assert.ok(tankChecklist.bossChecklists.some((b) => b.resists.includes('Nature Resist')));
});
