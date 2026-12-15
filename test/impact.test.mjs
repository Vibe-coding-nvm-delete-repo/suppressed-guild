import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { auditRoster, scorePlayer } from '../src/scoring.mjs';
import {
  FIGHT_DURATIONS,
  computeSlotImpact,
  computePlayerImpact,
  computeRaidImpact,
  compareImpactPlayers,
} from '../src/impact.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const RAW_PATH = path.join(ROOT_DIR, 'data', 'roster-raw.json');

function loadAudit() {
  const raw = JSON.parse(fs.readFileSync(RAW_PATH, 'utf8'));
  return auditRoster(raw);
}

function assertAllFinite(obj, label = 'value') {
  if (typeof obj === 'number') {
    assert.ok(Number.isFinite(obj), `Expected finite number at ${label}, got ${obj}`);
    return;
  }
  if (Array.isArray(obj)) {
    obj.forEach((v, idx) => assertAllFinite(v, `${label}[${idx}]`));
    return;
  }
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      assertAllFinite(v, `${label}.${k}`);
    }
  }
}

test('zero double-counting on already-equipped OK slots across live roster', () => {
  const audit = loadAudit();

  // Gerthy, Brother Grippy, Mekree all have 2x Crusader OK -> neither MH nor OH in slotBreakdown
  for (const name of ['Gerthy Bahkshawts', 'Brother Grippy', 'Mekree Theking']) {
    const p = audit.players.find((x) => x.name === name);
    assert.ok(p, `Missing ${name}`);
    const slots = p.impact.slotBreakdown.map((s) => s.slot);
    assert.equal(slots.includes('MAIN_HAND'), false, `${name} should not double-count MAIN_HAND Crusader`);
    assert.equal(slots.includes('OFF_HAND'), false, `${name} should not double-count OFF_HAND Crusader`);
  }

  // Mekree only missing NECK
  const mekree = audit.players.find((x) => x.name === 'Mekree Theking');
  assert.deepEqual(
    mekree.impact.slotBreakdown.map((s) => s.slot),
    ['NECK']
  );

  // Lodie Thunderbeard has Crusader OK and only LEGS upgradeable (+6 SP -> +10 AP)
  const lodie = audit.players.find((x) => x.name === 'Lodie Thunderbeard');
  assert.equal(lodie.impact.missingSlotsCount, 1);
  assert.equal(lodie.impact.slotBreakdown[0].slot, 'LEGS');
  assert.equal(lodie.impact.cheap.goldMid, 7);
  assert.ok(lodie.impact.cheap.dpsMid > 0 && lodie.impact.cheap.dpsMid < 1.0);

  // Carlos Mendez has Sniper Scope +7 OK on RANGED -> RANGED excluded, only 5 slots incl. MAIN_HAND +15 Agi
  const carlos = audit.players.find((x) => x.name === 'Carlos Mendez');
  assert.equal(carlos.impact.slotBreakdown.some((s) => s.slot === 'RANGED'), false);
  const carlosMh = carlos.impact.slotBreakdown.find((s) => s.slot === 'MAIN_HAND');
  assert.ok(carlosMh);
  assert.equal(carlosMh.cheap.enchantName, 'Agility +15');
  assert.equal(carlosMh.cheap.dpsLow, 3.6);
  assert.equal(carlosMh.cheap.dpsHigh, 4.8);

  // Whiteboi Dru has all 9 slots OK in Dec 15 live snapshot -> 0 slots in breakdown
  const whiteboi = audit.players.find((x) => x.name === 'Whiteboi Dru');
  assert.deepEqual(
    whiteboi.impact.slotBreakdown.map((s) => s.slot).sort(),
    []
  );

  // Direct OK slot check returns null
  const okSlot = lodie.slots.find((s) => s.slot === 'MAIN_HAND');
  assert.equal(computeSlotImpact(okSlot, lodie), null);
});

test('tanks yield strictly 0 DPS and 0 HPS (Mitigation / Survivability only)', () => {
  const audit = loadAudit();
  for (const tankName of ['Cytokine Stormz', 'Aoe Ceo']) {
    const tank = audit.players.find((p) => p.name === tankName);
    assert.ok(tank, `Missing ${tankName}`);
    assert.equal(tank.impact.primaryMetric, 'MITIGATION');
    assert.equal(tank.impact.cheap.dpsLow, 0);
    assert.equal(tank.impact.cheap.dpsMid, 0);
    assert.equal(tank.impact.cheap.dpsHigh, 0);
    assert.equal(tank.impact.cheap.hpsMid, 0);
    assert.equal(tank.impact.bis.dpsLow, 0);
    assert.equal(tank.impact.bis.dpsMid, 0);
    assert.equal(tank.impact.bis.dpsHigh, 0);
    assert.equal(tank.impact.bis.hpsMid, 0);
    assert.ok(tank.impact.cheap.goldMid > 0, `${tankName} should have positive gold cost for missing tank slots`);
  }
});

test('bis.goldMid >= cheap.goldMid for every player and slot, and zero NaN/Infinity', () => {
  const audit = loadAudit();
  assertAllFinite(audit.summary.impact, 'summary.impact');

  for (const p of audit.players) {
    assertAllFinite(p.impact, `player.${p.name}.impact`);
    assert.ok(
      p.impact.bis.goldMid >= p.impact.cheap.goldMid,
      `${p.name}: expected bis.goldMid (${p.impact.bis.goldMid}) >= cheap.goldMid (${p.impact.cheap.goldMid})`
    );
    assert.ok(
      p.impact.bis.goldLow >= p.impact.cheap.goldLow,
      `${p.name}: expected bis.goldLow >= cheap.goldLow`
    );
    assert.ok(
      p.impact.bis.goldHigh >= p.impact.cheap.goldHigh,
      `${p.name}: expected bis.goldHigh >= cheap.goldHigh`
    );
    for (const s of p.impact.slotBreakdown) {
      assert.ok(
        s.bis.goldMid >= s.cheap.goldMid,
        `${p.name} ${s.slot}: expected slot bis.goldMid >= cheap.goldMid`
      );
    }
  }
});

test('raid totals strictly equal sum of per-player rows and fight projections match 648s', () => {
  const audit = loadAudit();
  const imp = audit.summary.impact;

  const round2 = (n) => Math.round(n * 100) / 100;
  const round1 = (n) => Math.round(n * 10) / 10;

  const sumCheapDps = round2(audit.players.reduce((acc, p) => acc + p.impact.cheap.dpsMid, 0));
  const sumBisDps = round2(audit.players.reduce((acc, p) => acc + p.impact.bis.dpsMid, 0));
  const sumCheapHps = round2(audit.players.reduce((acc, p) => acc + p.impact.cheap.hpsMid, 0));
  const sumBisHps = round2(audit.players.reduce((acc, p) => acc + p.impact.bis.hpsMid, 0));
  const sumCheapGold = round1(audit.players.reduce((acc, p) => acc + p.impact.cheap.goldMid, 0));
  const sumBisGold = round1(audit.players.reduce((acc, p) => acc + p.impact.bis.goldMid, 0));
  const sumSlots = audit.players.reduce((acc, p) => acc + p.impact.missingSlotsCount, 0);

  assert.equal(imp.cheap.dpsMid, sumCheapDps);
  assert.equal(imp.bis.dpsMid, sumBisDps);
  assert.equal(imp.cheap.hpsMid, sumCheapHps);
  assert.equal(imp.bis.hpsMid, sumBisHps);
  assert.equal(imp.cheap.goldMid, sumCheapGold);
  assert.equal(imp.bis.goldMid, sumBisGold);
  assert.equal(imp.totalMissingSlots, sumSlots);

  assert.equal(FIGHT_DURATIONS.bandalarSec + FIGHT_DURATIONS.oldGloomlurkerSec, FIGHT_DURATIONS.totalSec);
  assert.equal(FIGHT_DURATIONS.totalSec, 648);
  assert.equal(imp.projections.totalFightExtraDmgCheap, Math.round(imp.cheap.dpsMid * 648));
  assert.equal(imp.projections.totalFightExtraDmgBis, Math.round(imp.bis.dpsMid * 648));
  assert.equal(imp.projections.totalFightExtraHealCheap, Math.round(imp.cheap.hpsMid * 648));
  assert.equal(imp.projections.totalFightExtraHealBis, Math.round(imp.bis.hpsMid * 648));
});

test('hostile unverified / null player impact and deterministic comparator', () => {
  const unverified = scorePlayer(null);
  const unvImp = computePlayerImpact(unverified);
  assertAllFinite(unvImp, 'unverified.impact');
  assert.equal(unvImp.missingSlotsCount, 0);
  assert.equal(unvImp.cheap.goldMid, 0);

  const raidFromEmpty = computeRaidImpact([unverified]);
  assertAllFinite(raidFromEmpty, 'raidFromEmpty');
  assert.equal(raidFromEmpty.cheap.dpsMid, 0);

  const audit = loadAudit();
  const sortedByBis = [...audit.players].sort((a, b) => compareImpactPlayers(a, b, 'default'));
  assert.equal(sortedByBis[0].name, 'Cornbob Porkbun'); // 22.95 eHPS vs Jug 22.36 DPS
  const sortedByCheapGoldAsc = [...audit.players].sort((a, b) =>
    compareImpactPlayers(a, b, 'cheapGold', 'asc')
  );
  assert.equal(sortedByCheapGoldAsc[0].name, 'Whiteboi Dru');
});

test('raid-wide surv sums equal sum of all 19 players for both cheap and bis', () => {
  const audit = loadAudit();
  const imp = audit.summary.impact;
  const keys = ['stamina', 'hp', 'armor', 'defense', 'intellect', 'mana', 'spirit', 'minorSpeed'];

  for (const tier of ['cheap', 'bis']) {
    for (const k of keys) {
      const sum = audit.players.reduce((acc, p) => acc + p.impact[tier].surv[k], 0);
      assert.equal(imp[tier].surv[k], sum, `Mismatch on summary.impact.${tier}.surv.${k}`);
    }
    assert.equal(imp[tier].surv.hp, imp[tier].surv.stamina * 10);
    assert.equal(imp[tier].surv.mana, imp[tier].surv.intellect * 15);
  }

  assert.equal(imp.minorSpeedCount, imp.cheap.surv.minorSpeed);
  assert.equal(imp.minorSpeedCount, 1); // Tiny Smoke (Whiteboi Dru enchanted Minor Speed on Dec 15)
});

test('net armor math on upgradeable kits has zero double-counting', () => {
  const audit = loadAudit();

  // Jug Oathbrew: LEGS has Spell Power +5 and Armor +32 -> +40 - +32 = +8 net Armor
  const jug = audit.players.find((p) => p.name === 'Jug Oathbrew');
  const jugLegs = jug.impact.slotBreakdown.find((s) => s.slot === 'LEGS');
  assert.ok(jugLegs);
  assert.equal(jugLegs.cheap.surv.armor, 8);
  assert.equal(jugLegs.bis.surv.armor, 8);

  // Tiny Smoke: CHEST has Spell Power +4 and Armor +24 -> +40 - +24 = +16 net Armor
  const tiny = audit.players.find((p) => p.name === 'Tiny Smoke');
  const tinyChest = tiny.impact.slotBreakdown.find((s) => s.slot === 'CHEST');
  assert.ok(tinyChest);
  assert.equal(tinyChest.cheap.surv.armor, 16);
  assert.equal(tinyChest.bis.surv.armor, 16);

  // Lodie Thunderbeard: LEGS has Spell Power +6 and Armor +40 -> +40 - +40 = 0 net Armor (only 1 upgradeable slot, 0 OK double-counting)
  const lodie = audit.players.find((p) => p.name === 'Lodie Thunderbeard');
  assert.equal(lodie.impact.missingSlotsCount, 1);
  assert.equal(lodie.impact.cheap.surv.armor, 0);
  assert.equal(lodie.impact.bis.surv.armor, 0);

  // Synthetic +32 kit upgradeable check -> +40 - +32 = +8 net Armor
  const synth = computeSlotImpact(
    {
      slot: 'LEGS',
      slotLabel: 'Legs',
      applicable: true,
      verdict: 'UPGRADEABLE',
      currentEnchant: 'Stamina +4 and Armor +32',
    },
    { role: 'MELEE', className: 'Warrior', weaponGroup: '2H' }
  );
  assert.equal(synth.cheap.surv.armor, 8);
  assert.equal(synth.bis.surv.armor, 8);
});

test('Cytokine Stormz and Aoe Ceo get exact Tank Stamina/HP/Armor/Defense totals', () => {
  const audit = loadAudit();
  const cytokine = audit.players.find((p) => p.name === 'Cytokine Stormz');
  const aoe = audit.players.find((p) => p.name === 'Aoe Ceo');

  assert.deepEqual(cytokine.impact.cheap.surv, {
    stamina: 5,
    hp: 50,
    armor: 110, // +70 Back + +40 Legs
    defense: 5, // +5 Neck
    intellect: 0,
    mana: 0,
    spirit: 0,
    minorSpeed: 0,
  });
  assert.deepEqual(cytokine.impact.bis.surv, cytokine.impact.cheap.surv);

  assert.deepEqual(aoe.impact.cheap.surv, {
    stamina: 5,
    hp: 50,
    armor: 40, // +40 Legs (Back +60 OK excluded)
    defense: 5, // +5 Neck
    intellect: 0,
    mana: 0,
    spirit: 0,
    minorSpeed: 0,
  });
  assert.deepEqual(aoe.impact.bis.surv, aoe.impact.cheap.surv);

  // +10 Defense combined across both tanks
  assert.equal(cytokine.impact.cheap.surv.defense + aoe.impact.cheap.surv.defense, 10);
});
