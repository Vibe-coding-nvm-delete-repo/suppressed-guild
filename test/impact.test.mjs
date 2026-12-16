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

  // Core invariant for every live player: no OK slot ever appears in the impact breakdown.
  for (const p of audit.players) {
    if (p.status !== 'OK') continue;
    const okSlots = new Set(p.slots.filter((s) => s.verdict === 'OK').map((s) => s.slot));
    const breakdownSlots = p.impact.slotBreakdown.map((s) => s.slot);
    for (const slot of breakdownSlots) {
      assert.equal(okSlots.has(slot), false, `${p.name} double-counts OK slot ${slot}`);
    }
    assert.equal(new Set(breakdownSlots).size, breakdownSlots.length, `${p.name} duplicate breakdown slots`);
    assert.equal(p.impact.missingSlotsCount, breakdownSlots.length, `${p.name} missingSlotsCount`);
    assert.ok(
      breakdownSlots.length <= p.missingQty + p.upgradeQty,
      `${p.name} breakdown exceeds missing+upgradeable slots`
    );
  }

  // Named players: any slot scored OK in Dec 16 data must be excluded from breakdown.
  for (const name of ['Gerthy Bahkshawts', 'Brother Grippy', 'Mekree Theking', 'Carlos Mendez', 'Whiteboi Dru', 'Lodie Thunderbeard']) {
    const p = audit.players.find((x) => x.name === name);
    assert.ok(p, `Missing ${name}`);
    for (const s of p.slots.filter((slot) => slot.verdict === 'OK')) {
      assert.equal(
        p.impact.slotBreakdown.some((b) => b.slot === s.slot),
        false,
        `${name} double-counts OK ${s.slot}`
      );
      assert.equal(computeSlotImpact(s, p), null, `${name} OK ${s.slot} must have null impact`);
    }
  }
});

test('tanks yield strictly 0 DPS and 0 HPS (Mitigation / Survivability only)', () => {
  const audit = loadAudit();
  const tanks = audit.players.filter((p) => p.impact?.primaryMetric === 'MITIGATION');
  assert.ok(tanks.length >= 1, 'Expected at least one MITIGATION tank in live roster');
  for (const tank of tanks) {
    assert.equal(tank.impact.cheap.dpsLow, 0);
    assert.equal(tank.impact.cheap.dpsMid, 0);
    assert.equal(tank.impact.cheap.dpsHigh, 0);
    assert.equal(tank.impact.cheap.hpsMid, 0);
    assert.equal(tank.impact.bis.dpsLow, 0);
    assert.equal(tank.impact.bis.dpsMid, 0);
    assert.equal(tank.impact.bis.dpsHigh, 0);
    assert.equal(tank.impact.bis.hpsMid, 0);
    if (tank.impact.missingSlotsCount > 0) {
      assert.ok(tank.impact.cheap.goldMid > 0, `${tank.name} should have positive gold cost for missing tank slots`);
    }
  }
  for (const tankName of ['Cytokine Stormz', 'Aoe Ceo']) {
    assert.ok(audit.players.some((p) => p.name === tankName), `Missing ${tankName}`);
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
  const maxBis = Math.max(...audit.players.filter((p) => p.status === 'OK').map((p) => (p.impact.bis.dpsMid || 0) + (p.impact.bis.hpsMid || 0)));
  assert.equal((sortedByBis[0].impact.bis.dpsMid || 0) + (sortedByBis[0].impact.bis.hpsMid || 0), maxBis);
  const sortedByCheapGoldAsc = [...audit.players].sort((a, b) =>
    compareImpactPlayers(a, b, 'cheapGold', 'asc')
  );
  const okGolds = sortedByCheapGoldAsc.filter((p) => p.status === 'OK').map((p) => p.impact.cheap.goldMid || 0);
  for (let i = 1; i < okGolds.length; i += 1) assert.ok(okGolds[i] >= okGolds[i - 1], 'cheapGold ascending order');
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
  assert.ok(Number.isInteger(imp.minorSpeedCount) && imp.minorSpeedCount >= 0);
});

test('net armor math on upgradeable kits has zero double-counting', () => {
  const audit = loadAudit();

  // Live invariant: every breakdown slot has finite, non-negative net armor surv gains,
  // and HP/Mana conversions stay exact (hp = stamina*10, mana = intellect*15).
  for (const p of audit.players) {
    for (const tier of ['cheap', 'bis']) {
      const surv = p.impact[tier].surv;
      assert.ok(Number.isFinite(surv.armor) && surv.armor >= 0, `${p.name} ${tier} armor`);
      assert.equal(surv.hp, surv.stamina * 10, `${p.name} ${tier} hp`);
      assert.equal(surv.mana, surv.intellect * 15, `${p.name} ${tier} mana`);
    }
    for (const s of p.impact.slotBreakdown) {
      assert.ok(Number.isFinite(s.cheap.surv.armor) && s.cheap.surv.armor >= 0, `${p.name} ${s.slot} cheap armor`);
      assert.ok(Number.isFinite(s.bis.surv.armor) && s.bis.surv.armor >= 0, `${p.name} ${s.slot} bis armor`);
    }
  }
  for (const name of ['Jug Oathbrew', 'Tiny Smoke', 'Lodie Thunderbeard']) {
    assert.ok(audit.players.some((p) => p.name === name), `Missing ${name}`);
  }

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

test('tanks get consistent Tank Stamina/HP/Armor/Defense totals', () => {
  const audit = loadAudit();
  const tanks = audit.players.filter((p) => p.impact?.primaryMetric === 'MITIGATION');
  assert.ok(tanks.length >= 1, 'Expected at least one tank in live roster');
  for (const tank of tanks) {
    for (const tier of ['cheap', 'bis']) {
      const surv = tank.impact[tier].surv;
      assert.equal(surv.hp, surv.stamina * 10, `${tank.name} ${tier} hp = stamina*10`);
      assert.equal(surv.mana, surv.intellect * 15, `${tank.name} ${tier} mana = intellect*15`);
      assert.ok(surv.armor >= 0 && surv.defense >= 0 && surv.stamina >= 0, `${tank.name} ${tier} surv non-negative`);
      assert.ok(Number.isFinite(surv.spirit) && Number.isFinite(surv.minorSpeed), `${tank.name} ${tier} surv finite`);
    }
  }
  for (const name of ['Cytokine Stormz', 'Aoe Ceo']) {
    assert.ok(audit.players.some((p) => p.name === name), `Missing ${name}`);
  }
});
