import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  computeOverallPlayerStats,
  filterFightPlayers,
  computeRaidDpsOpportunity,
  getMirrorComparisons,
} from '../src/raid-analysis.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const analysis = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/raid-analysis.json'), 'utf8'));

function keysDeep(obj, out = []) {
  if (!obj || typeof obj !== 'object') return out;
  for (const [k, v] of Object.entries(obj)) { out.push(k); keysDeep(v, out); }
  return out;
}

const SYNTHETIC = {
  report: { bestWall: { estNeededRaidDps: 100, estRemainingDmg: 5000, durationSec: 50 } },
  fights: [
    { key: 'kathris-w6', bossId: 'kathris', bossName: 'Kathris', durationSec: 100, players: [
      { name: 'Alpha', className: 'Mage', spec: 'Arcane', role: 'DPS', dps: 500, totalDmg: 50000, activePct: 90, parsePct: 40, cpm: 30 },
      { name: 'Beta', className: 'Warrior', spec: 'Protection', role: 'Tank', dps: 200, totalDmg: 20000, activePct: 95, parsePct: null },
    ] },
    { key: 'bandalar', bossId: 'bandalar', bossName: 'Bandalar', durationSec: 300, players: [
      { name: 'Alpha', className: 'Mage', spec: 'Arcane', role: 'DPS', dps: 900, totalDmg: 270000, activePct: 100, parsePct: 80 },
    ] },
  ],
  rotations: [
    { name: 'Alpha', priority: 'HIGH', estGainDps: 60, kathrisDps: 500, bandalarDps: 900 },
    { name: 'Beta', priority: 'LOW', estGainDps: 40, kathrisDps: 200 },
  ],
  wipeAnalyses: [],
};

describe('data integrity', () => {
  it('has report totals for Dec 15 Hyjal', () => {
    assert.equal(analysis.report.date, '2026-12-15');
    assert.equal(analysis.report.kills, 6);
    assert.equal(analysis.report.wipes, 12);
    assert.equal(analysis.report.url, 'https://forever.warcraftlogs.com/reports/yMAc3Bb1kYK64GNT');
    assert.equal(analysis.report.bestWall.wipePct, 3.6);
    assert.equal(analysis.report.bestWall.estRemainingDmg, 73700);
    assert.equal(analysis.report.bestWall.estNeededRaidDps, 264);
  });
  it('has exactly 7 fights with expected keys', () => {
    assert.deepEqual(analysis.fights.map((f) => f.key), [
      'kathris-w6', 'bandalar', 'ancient-of-decay', 'time-lost-battalion', 'sylvestris', 'old-gloomlurker', 'gharalis',
    ]);
  });
  it('has exactly 5 wipe bosses led by Kathris', () => {
    assert.equal(analysis.wipeAnalyses.length, 5);
    assert.deepEqual(analysis.wipeAnalyses.map((w) => w.bossId), [
      'kathris', 'ancient-of-decay', 'time-lost-battalion', 'bandalar', 'old-gloomlurker',
    ]);
    const kathris = analysis.wipeAnalyses[0];
    assert.equal(kathris.wipeCount, 6);
    assert.equal(kathris.lethalAbilities[0].name, 'Malady');
    assert.equal(kathris.lethalAbilities[0].deaths, 86);
    assert.ok(kathris.utilityBreakdown.dispels.length > 0);
    assert.ok(kathris.utilityBreakdown.interrupts.length > 0);
  });
  it('has exactly 14 rotations each with casts, leaks, action and gain', () => {
    assert.equal(analysis.rotations.length, 14);
    for (const r of analysis.rotations) {
      assert.ok(r.topCasts.length > 0, r.name);
      assert.ok(r.leaks.length > 0, r.name);
      assert.ok(r.action, r.name);
      assert.ok(Number.isFinite(r.estGainDps), r.name);
    }
    const tiny = analysis.rotations.find((r) => r.name === 'Tiny Smoke');
    assert.deepEqual(tiny.topCasts[0], { spell: 'Mind Flay', count: 40 });
  });
  it('has 6 overall optimizations and no private officer note fields', () => {
    assert.equal(analysis.overallOptimizations.length, 6);
    const bad = keysDeep(analysis).filter((k) => /officer|private.*note/i.test(k));
    assert.deepEqual(bad, []);
    assert.doesNotMatch(JSON.stringify(analysis), /officerNote|privateNote/i);
  });
  it('every fight player row has name, role and numeric dps', () => {
    for (const fight of analysis.fights) {
      assert.ok(fight.players.length >= 19, fight.key);
      for (const p of fight.players) {
        assert.ok(p.name && p.role && Number.isFinite(p.dps), `${fight.key}:${p.name}`);
      }
    }
  });
});

describe('computeOverallPlayerStats', () => {
  it('aggregates all 7 fights, weighted by duration', () => {
    const rows = computeOverallPlayerStats(analysis);
    assert.ok(rows.length >= 19);
    const mekree = rows.find((r) => r.name === 'Mekree Theking');
    assert.equal(mekree.fightsCount, 7);
    assert.equal(mekree.kathrisDps, 623.1);
    assert.equal(mekree.bandalarDps, 910.7);
    assert.equal(mekree.bestFight.key, 'bandalar');
    assert.equal(mekree.worstFight.key, 'ancient-of-decay');
    assert.ok(Math.abs(mekree.dps - mekree.totalDmg / mekree.totalSec) < 1e-9);
  });
  it('sorts DPS then Tank then Healer, dps desc within role', () => {
    const rows = computeOverallPlayerStats(analysis);
    assert.equal(rows[0].name, 'Mekree Theking');
    const roles = rows.map((r) => r.role);
    const firstTank = roles.indexOf('Tank');
    const firstHealer = roles.indexOf('Healer');
    assert.ok(firstTank > 0 && firstHealer > firstTank);
    assert.ok(roles.slice(0, firstTank).every((r) => r === 'DPS'));
    const dpsRows = rows.filter((r) => r.role === 'DPS');
    assert.ok(dpsRows.every((r, i) => i === 0 || dpsRows[i - 1].dps >= r.dps));
  });
  it('links rotation and majority role (Benzodia heals some fights)', () => {
    const rows = computeOverallPlayerStats(analysis);
    const mana = rows.find((r) => r.name === 'Mana Check');
    assert.equal(mana.rotation.estGainDps, 160);
    assert.equal(mana.rotation.priority, 'HIGH');
    assert.equal(rows.find((r) => r.name === 'Benzodia Zepine').role, 'DPS');
  });
  it('averages parse/active ignoring nulls', () => {
    const rows = computeOverallPlayerStats(SYNTHETIC);
    const alpha = rows.find((r) => r.name === 'Alpha');
    assert.equal(alpha.dps, 800);
    assert.equal(alpha.avgActivePct, 95);
    assert.equal(alpha.avgParsePct, 60);
    assert.equal(alpha.bestFight.key, 'bandalar');
    assert.equal(alpha.worstFight.key, 'kathris-w6');
  });
  it('does not mutate the input analysis', () => {
    const before = JSON.stringify(SYNTHETIC);
    computeOverallPlayerStats(SYNTHETIC);
    filterFightPlayers(SYNTHETIC, 'kathris-w6');
    assert.equal(JSON.stringify(SYNTHETIC), before);
  });
});

describe('filterFightPlayers', () => {
  it('defaults to overall', () => {
    const rows = filterFightPlayers(analysis);
    assert.equal(rows[0].name, 'Mekree Theking');
    assert.ok(rows[0].rotation);
  });
  it('filters a specific fight by role', () => {
    const tanks = filterFightPlayers(analysis, 'kathris-w6', 'Tank');
    assert.deepEqual(tanks.map((r) => r.name), ['Aoe Ceo', 'Cytokine Stormz']);
    const healers = filterFightPlayers(analysis, 'bandalar', 'HEALER');
    assert.ok(healers.length >= 3 && healers.every((r) => r.role === 'Healer'));
  });
  it('searches name, class and spec case-insensitively', () => {
    assert.deepEqual(filterFightPlayers(analysis, 'overall', 'ALL', 'mana check').map((r) => r.name), ['Mana Check']);
    assert.deepEqual(filterFightPlayers(analysis, 'kathris-w6', 'ALL', 'arcane').map((r) => r.name).sort(),
      ['Brother Chart', 'Mana Check', 'Tatertot Surprise']);
    assert.equal(filterFightPlayers(analysis, 'kathris-w6', 'ALL', 'no-such-player').length, 0);
  });
  it('attaches rotation to fight rows and null when untracked', () => {
    const rows = filterFightPlayers(SYNTHETIC, 'bandalar');
    assert.equal(rows[0].rotation.name, 'Alpha');
    const beta = filterFightPlayers(SYNTHETIC, 'kathris-w6', 'Tank')[0];
    assert.equal(beta.rotation.name, 'Beta');
    assert.equal(filterFightPlayers(analysis, 'kathris-w6', 'ALL', 'whiteboi')[0].rotation, null);
  });
  it('returns [] for unknown fight keys', () => {
    assert.deepEqual(filterFightPlayers(analysis, 'not-a-fight'), []);
    assert.deepEqual(filterFightPlayers(analysis, ''), filterFightPlayers(analysis, 'overall'));
  });
});

describe('computeRaidDpsOpportunity', () => {
  it('sums rotation gains to +1400 vs 264 needed on Kathris', () => {
    const opp = computeRaidDpsOpportunity(analysis);
    assert.equal(opp.totalEstGainDps, 1400);
    assert.equal(opp.highPriorityCount, 5);
    assert.equal(opp.neededRaidDps, 264);
    assert.equal(opp.estRemainingDmg, 73700);
    assert.ok(Math.abs(opp.kathrisRaidDps - 7066.2) < 0.05);
    assert.ok(Math.abs(opp.headroomMultiple - 1400 / 264) < 1e-9);
  });
  it('derives needed dps from remaining damage when the preset is absent', () => {
    const opp = computeRaidDpsOpportunity({ ...SYNTHETIC, report: { bestWall: { estRemainingDmg: 5000, durationSec: 50 } } });
    assert.equal(opp.totalEstGainDps, 100);
    assert.equal(opp.neededRaidDps, 100);
    assert.equal(opp.headroomMultiple, 1);
  });
});

describe('getMirrorComparisons', () => {
  it('returns the 3 same-spec Kathris mirror pairs with gaps', () => {
    const mirrors = getMirrorComparisons(analysis);
    assert.equal(mirrors.length, 3);
    assert.deepEqual(mirrors.map((m) => [m.leaderName, m.trailerName]), [
      ['Tatertot Surprise', 'Mana Check'],
      ['Lodie Thunderbeard', 'Jug Oathbrew'],
      ['Mekree Theking', 'Möjo Sodope'],
    ]);
    assert.ok(Math.abs(mirrors[0].gapDps - 181.3) < 0.05);
    assert.ok(Math.abs(mirrors[1].gapDps - 178.1) < 0.05);
    assert.ok(Math.abs(mirrors[2].gapDps - 90.9) < 0.05);
    assert.equal(mirrors[0].leaderDps, 541.3);
    assert.equal(mirrors[0].trailer.rotation.estGainDps, 160);
  });
});

describe('null and hostile inputs', () => {
  it('returns empty arrays for nullish and non-object analysis', () => {
    for (const bad of [null, undefined, 42, 'nope']) {
      assert.deepEqual(computeOverallPlayerStats(bad), []);
      assert.deepEqual(filterFightPlayers(bad), []);
      assert.deepEqual(getMirrorComparisons(bad), []);
    }
  });
  it('returns zeroed opportunity for nullish analysis', () => {
    assert.deepEqual(computeRaidDpsOpportunity(null), {
      totalEstGainDps: 0, highPriorityCount: 0, neededRaidDps: 0,
      estRemainingDmg: 0, kathrisRaidDps: 0, headroomMultiple: null,
    });
  });
  it('tolerates missing arrays and malformed rows', () => {
    assert.deepEqual(computeOverallPlayerStats({}), []);
    assert.deepEqual(computeOverallPlayerStats({ fights: 'x' }), []);
    assert.deepEqual(filterFightPlayers({ fights: [{ key: 'a', players: [null, {}, { name: 'Ok', dps: 'x' }] }] }, 'a').map((r) => r.name), ['Ok']);
    assert.equal(getMirrorComparisons({}).length, 3);
    assert.equal(getMirrorComparisons({})[0].gapDps, null);
  });
  it('tolerates hostile filter arguments', () => {
    assert.equal(filterFightPlayers(analysis, null, null, null).length, filterFightPlayers(analysis).length);
    assert.equal(filterFightPlayers(analysis, 7, {}, []).length, filterFightPlayers(analysis).length);
  });
});
