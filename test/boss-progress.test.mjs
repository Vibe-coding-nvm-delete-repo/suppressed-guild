import test from 'node:test';
import assert from 'node:assert/strict';

import {
  HYJAL_CRITERIA_MAP,
  HYJAL_BOSS_META,
  HYJAL_WINGS,
  extractPlayerBossKills,
  computeGuildProgression,
} from '../src/boss-progress.mjs';

const ALL_BOSS_IDS = HYJAL_BOSS_META.map((b) => b.id);

function emptyExtract() {
  return extractPlayerBossKills(null);
}

function makePlayer(killedIds = [], barrowClearedCount = 0, killsPerBoss = 2) {
  const bosses = {};
  for (const id of ALL_BOSS_IDS) {
    const killed = killedIds.includes(id);
    bosses[id] = { killed, kills: killed ? killsPerBoss : 0 };
  }
  return {
    hyjal: { clearedCount: killedIds.length, total: 13, bosses },
    barrowDeeps: { clearedCount: barrowClearedCount, total: 8 },
  };
}

function makePlayers(count, killedIds, barrowClearedCount = 0) {
  return Array.from({ length: count }, () => makePlayer(killedIds, barrowClearedCount));
}

function achievementPayload(hyjalChildren, barrowChildren) {
  return {
    achievements: [
      { id: 62034, criteria: { child_criteria: hyjalChildren } },
      { id: 62035, criteria: { child_criteria: barrowChildren } },
    ],
  };
}

test('HYJAL_CRITERIA_MAP maps all 13 child criteria explicitly', () => {
  assert.deepEqual(HYJAL_CRITERIA_MAP, {
    230812: 'bandalar',
    230813: 'ancient-of-decay',
    230814: 'time-lost-battalion',
    230815: 'sylvestris',
    230816: 'old-gloomlurker',
    230817: 'gharalis',
    230818: 'kathris',
    230819: 'anara',
    230820: 'elder-minderel',
    230821: 'tracker-stillwind',
    230822: 'council-of-thorns',
    230823: 'nythus',
    230824: 'the-wild-king',
  });
  assert.equal(Object.keys(HYJAL_CRITERIA_MAP).length, 13);
});
test('HYJAL_WINGS and HYJAL_BOSS_META describe 13 bosses in progression order', () => {
  assert.deepEqual(HYJAL_WINGS, [
    'Gatekeeper',
    'North: Undergrove',
    'East: Labyrinth',
    'South: Peaks',
    'Finale',
  ]);
  assert.equal(HYJAL_BOSS_META.length, 13);
  assert.deepEqual(HYJAL_BOSS_META.map((b) => b.order), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  assert.deepEqual(HYJAL_BOSS_META.map((b) => b.id), [
    'bandalar', 'old-gloomlurker', 'gharalis', 'kathris', 'ancient-of-decay',
    'time-lost-battalion', 'sylvestris', 'anara', 'elder-minderel',
    'tracker-stillwind', 'council-of-thorns', 'nythus', 'the-wild-king',
  ]);
  assert.deepEqual(HYJAL_BOSS_META.map((b) => b.wing), [
    'Gatekeeper',
    'North: Undergrove', 'North: Undergrove', 'North: Undergrove',
    'East: Labyrinth', 'East: Labyrinth', 'East: Labyrinth',
    'South: Peaks', 'South: Peaks', 'South: Peaks',
    'Finale', 'Finale', 'Finale',
  ]);
  for (const boss of HYJAL_BOSS_META) {
    assert.equal(HYJAL_CRITERIA_MAP[boss.criteriaId], boss.id, boss.id);
    assert.ok(boss.name.length > 0, boss.id);
    assert.ok(boss.shortName.length > 0, boss.id);
  }
  assert.equal(HYJAL_BOSS_META[0].name, 'Bandalar, Summit Guardian');
  assert.equal(HYJAL_BOSS_META[12].shortName, 'Wild King');
});
test('extractPlayerBossKills fails closed on null and malformed payloads', () => {
  const malformed = [
    null, undefined, 42, 'nope', {}, [],
    { achievements: 'x' },
    { achievements: [null, 42, { id: 'x' }, { criteria: { child_criteria: 'x' } }] },
    { achievements: [{ id: 62034, criteria: { child_criteria: [null, { id: 'bandalar' }, { foo: 1 }] } }] },
  ];
  for (const payload of malformed) {
    const result = extractPlayerBossKills(payload);
    assert.equal(result.hyjal.clearedCount, 0);
    assert.equal(result.hyjal.total, 13);
    assert.equal(Object.keys(result.hyjal.bosses).length, 13);
    assert.equal(result.hyjal.bosses.bandalar.killed, false);
    assert.equal(result.hyjal.bosses.bandalar.kills, 0);
    assert.equal(result.barrowDeeps.clearedCount, 0);
    assert.equal(result.barrowDeeps.total, 8);
  }
});
test('extractPlayerBossKills reads hyjal child criteria quantities and flags', () => {
  const payload = achievementPayload([
    { id: 230812, quantity: 3 },
    { id: 230812, quantity: 1 },
    { id: 230816, quantity: 1, max_quantity: 1 },
    { id: 230813, quantity: 0, max_quantity: 1 },
    { id: 230818, is_completed: true },
    { id: 999999, quantity: 9 },
  ], [
    { id: 1, quantity: 1 },
    { id: 2, quantity: 1 },
    { id: 2, quantity: 1 },
    { id: 3, quantity: 0 },
  ]);
  const result = extractPlayerBossKills(payload);
  assert.equal(result.hyjal.bosses.bandalar.killed, true);
  assert.equal(result.hyjal.bosses.bandalar.kills, 3);
  assert.equal(result.hyjal.bosses['old-gloomlurker'].killed, true);
  assert.equal(result.hyjal.bosses['ancient-of-decay'].killed, false);
  assert.equal(result.hyjal.bosses.kathris.killed, true);
  assert.equal(result.hyjal.bosses.kathris.kills, 1);
  assert.equal(result.hyjal.bosses.gharalis.killed, false);
  assert.equal(result.hyjal.clearedCount, 3);
  assert.equal(result.barrowDeeps.clearedCount, 2);
  assert.equal(result.barrowDeeps.total, 8);
});
test('extractPlayerBossKills accepts alternate payload shapes', () => {
  const asMap = extractPlayerBossKills({
    achievements: {
      a: { id: 62034, child_criteria: [{ id: 230812, quantity: 2 }] },
      b: { id: 62035, criteria: [{ id: 7, quantity: 1 }] },
    },
  });
  assert.equal(asMap.hyjal.bosses.bandalar.killed, true);
  assert.equal(asMap.hyjal.clearedCount, 1);
  assert.equal(asMap.barrowDeeps.clearedCount, 1);

  const asArray = extractPlayerBossKills([{ id: 62034, criteria: { child_criteria: [{ id: 230817, value: 1 }] } }]);
  assert.equal(asArray.hyjal.bosses.gharalis.killed, true);
  assert.equal(asArray.barrowDeeps.clearedCount, 0);
});
test('extractPlayerBossKills uses completed achievement and parent quantity fallbacks', () => {
  const completed = extractPlayerBossKills({
    achievements: [
      { id: 62034, completed_timestamp: 1700000000000 },
      { id: 62035, completed_timestamp: 1700000000000 },
    ],
  });
  assert.equal(completed.hyjal.clearedCount, 13);
  assert.equal(completed.barrowDeeps.clearedCount, 8);

  const partial = extractPlayerBossKills({
    achievements: [{ id: 62035, criteria: { quantity: 3 } }],
  });
  assert.equal(partial.barrowDeeps.clearedCount, 3);
  assert.equal(partial.hyjal.clearedCount, 0);
});
test('computeGuildProgression fails closed with no players', () => {
  for (const players of [[], null, undefined, [null, 42, {}]]) {
    const result = computeGuildProgression(players);
    assert.equal(result.hyjal.clearedCount, 0);
    assert.equal(result.hyjal.total, 13);
    assert.equal(result.hyjal.clearedPct, 0);
    assert.deepEqual(result.hyjal.clearedBossIds, []);
    assert.equal(result.hyjal.nextBossId, 'bandalar');
    assert.equal(result.hyjal.nextBossName, 'Bandalar, Summit Guardian');
    assert.equal(result.hyjal.bosses.bandalar.status, 'next');
    assert.equal(result.hyjal.bosses.bandalar.raiderCount, 0);
    assert.equal(result.hyjal.bosses.bandalar.cleared, false);
    assert.equal(result.barrowDeeps.clearedCount, 0);
    assert.equal(result.barrowDeeps.raiderCount, 0);
  }
});
test('computeGuildProgression assigns next, projected, soon and upcoming in order', () => {
  const result = computeGuildProgression(makePlayers(10, ['bandalar', 'old-gloomlurker'], 2));
  assert.equal(result.hyjal.minRaiders, 10);
  assert.equal(result.hyjal.clearedCount, 2);
  assert.equal(result.hyjal.clearedPct, 15);
  assert.deepEqual(result.hyjal.clearedBossIds, ['bandalar', 'old-gloomlurker']);
  assert.equal(result.hyjal.nextBossId, 'gharalis');
  assert.equal(result.hyjal.nextBossName, 'Gharalis the Abyssal');
  assert.equal(result.hyjal.bosses.bandalar.status, 'cleared');
  assert.equal(result.hyjal.bosses.bandalar.killTime, '3:05');
  assert.equal(result.hyjal.bosses['old-gloomlurker'].killTime, '3:27');
  assert.equal(result.hyjal.bosses.gharalis.status, 'next');
  assert.equal(result.hyjal.bosses.gharalis.killTime, null);
  assert.equal(result.hyjal.bosses.kathris.status, 'projected');
  assert.equal(result.hyjal.bosses['ancient-of-decay'].status, 'projected');
  assert.equal(result.hyjal.bosses['time-lost-battalion'].status, 'soon');
  assert.equal(result.hyjal.bosses.sylvestris.status, 'soon');
  assert.equal(result.hyjal.bosses.anara.status, 'soon');
  assert.equal(result.hyjal.bosses['elder-minderel'].status, 'upcoming');
  assert.equal(result.hyjal.bosses['the-wild-king'].status, 'upcoming');
  assert.equal(result.hyjal.bosses.bandalar.raiderCount, 10);
  assert.equal(result.hyjal.bosses.bandalar.maxKills, 2);
  assert.equal(result.barrowDeeps.clearedCount, 2);
  assert.equal(result.barrowDeeps.raiderCount, 10);
});
test('computeGuildProgression builds wing summaries and legend', () => {
  const result = computeGuildProgression(makePlayers(10, ['bandalar', 'old-gloomlurker']));
  const wings = result.hyjal.wings;
  assert.equal(wings.length, 5);
  assert.deepEqual(wings.map((w) => w.key), HYJAL_WINGS);
  assert.equal(wings[0].label, 'Gatekeeper');
  assert.equal(wings[0].cleared, 1);
  assert.equal(wings[0].total, 1);
  assert.equal(wings[0].ratio, '1/1');
  assert.equal(wings[0].clearedPct, 100);
  assert.equal(wings[0].pillClass, 'is-cleared');
  assert.equal(wings[1].label, 'Undergrove');
  assert.equal(wings[1].cleared, 1);
  assert.equal(wings[1].ratio, '1/3');
  assert.equal(wings[1].pillClass, 'is-next');
  assert.equal(wings[1].projCount, 2);
  assert.equal(wings[2].cleared, 0);
  assert.equal(wings[2].projCount, 1);
  assert.equal(typeof wings[2].window, 'string');
  assert.ok(wings[2].window.length > 0);
  assert.equal(wings[0].window, 'Cleared');
  assert.equal(wings[1].window, 'Next Target');
  assert.equal(wings[2].window, 'Next Reset Goal');
  assert.equal(wings[3].window, 'Upcoming');
  assert.equal(wings[4].window, 'Finale');
  for (const wing of wings) assert.ok(!wing.window.includes('Wk'), wing.window);
  for (const item of result.hyjal.legend) assert.ok(!item.label.includes('Wk'), item.label);
  assert.equal(result.hyjal.legend.length, 5);
  assert.equal(result.hyjal.legend[0].label, 'Cleared (2)');
  assert.equal(result.hyjal.legend[1].label, 'Next Target (1)');
  assert.equal(result.hyjal.legend[4].label, 'Remaining (5)');
});
test('computeGuildProgression respects minRaiders threshold', () => {
  const four = makePlayers(4, ['bandalar']);
  const blocked = computeGuildProgression(four);
  assert.equal(blocked.hyjal.minRaiders, 10);
  assert.equal(blocked.hyjal.bosses.bandalar.cleared, false);
  assert.equal(blocked.hyjal.bosses.bandalar.raiderCount, 4);
  assert.equal(blocked.hyjal.nextBossId, 'bandalar');

  const fivePug = computeGuildProgression(makePlayers(5, ['bandalar']));
  assert.equal(fivePug.hyjal.bosses.bandalar.cleared, false);
  assert.equal(fivePug.hyjal.bosses.bandalar.raiderCount, 5);
  assert.equal(fivePug.hyjal.nextBossId, 'bandalar');

  const nine = computeGuildProgression(makePlayers(9, ['bandalar']));
  assert.equal(nine.hyjal.bosses.bandalar.cleared, false);

  const ten = computeGuildProgression(makePlayers(10, ['bandalar']));
  assert.equal(ten.hyjal.bosses.bandalar.cleared, true);
  assert.equal(ten.hyjal.bosses.bandalar.raiderCount, 10);
  assert.equal(ten.hyjal.nextBossId, 'old-gloomlurker');

  const allowed = computeGuildProgression(four, { minRaiders: 4 });
  assert.equal(allowed.hyjal.bosses.bandalar.cleared, true);
  assert.equal(allowed.hyjal.nextBossId, 'old-gloomlurker');

  const none = computeGuildProgression(four, { minRaiders: 0 });
  assert.equal(none.hyjal.bosses.gharalis.cleared, false);
});
test('computeGuildProgression finds kathris next when North is 2/3 and East is done', () => {
  const cleared = ['bandalar', 'old-gloomlurker', 'gharalis', 'ancient-of-decay', 'time-lost-battalion', 'sylvestris'];
  const result = computeGuildProgression(makePlayers(10, cleared));
  assert.equal(result.hyjal.clearedCount, 6);
  assert.equal(result.hyjal.nextBossId, 'kathris');
  assert.equal(result.hyjal.bosses.kathris.status, 'next');
  assert.equal(result.hyjal.bosses.anara.status, 'projected');
  assert.equal(result.hyjal.bosses['elder-minderel'].status, 'projected');
  assert.equal(result.hyjal.bosses['tracker-stillwind'].status, 'soon');
  assert.equal(result.hyjal.bosses['council-of-thorns'].status, 'soon');
  assert.equal(result.hyjal.bosses.nythus.status, 'soon');
  assert.equal(result.hyjal.bosses['the-wild-king'].status, 'upcoming');
  assert.equal(result.hyjal.wings[1].ratio, '2/3');
  assert.equal(result.hyjal.wings[2].pillClass, 'is-cleared');
});
test('computeGuildProgression handles a full clear', () => {
  const result = computeGuildProgression(makePlayers(10, ALL_BOSS_IDS, 8));
  assert.equal(result.hyjal.clearedCount, 13);
  assert.equal(result.hyjal.clearedPct, 100);
  assert.equal(result.hyjal.nextBossId, null);
  assert.equal(result.hyjal.nextBossName, null);
  assert.ok(Object.values(result.hyjal.bosses).every((b) => b.status === 'cleared'));
  assert.ok(result.hyjal.wings.every((w) => w.pillClass === 'is-cleared'));
  assert.equal(result.hyjal.wings.every((w) => w.cleared === w.total), true);
  assert.equal(result.hyjal.legend[0].label, 'Cleared (13)');
  assert.equal(result.barrowDeeps.clearedCount, 8);
});
test('computeGuildProgression aggregates barrowDeeps by raider threshold', () => {
  const players = [5, 5, 4, 3, 1].map((n) => makePlayer([], n));
  const atFive = computeGuildProgression(players);
  assert.equal(atFive.barrowDeeps.barrowDeepsMinRaiders, 5);
  assert.equal(atFive.barrowDeeps.clearedCount, 1);
  assert.equal(atFive.barrowDeeps.total, 8);
  assert.equal(atFive.barrowDeeps.raiderCount, 5);

  const atThree = computeGuildProgression(players, { barrowDeepsMinRaiders: 3 });
  assert.equal(atThree.barrowDeeps.barrowDeepsMinRaiders, 3);
  assert.equal(atThree.barrowDeeps.clearedCount, 4);

  const fourPug = [4, 4, 4, 4].map((n) => makePlayer(['bandalar'], n));
  const pugResult = computeGuildProgression(fourPug);
  assert.equal(pugResult.hyjal.bosses.bandalar.cleared, false);
  assert.equal(pugResult.barrowDeeps.clearedCount, 0);
  const fivePlayers = [4, 4, 4, 4, 4].map((n) => makePlayer(['bandalar'], n));
  const fiveResult = computeGuildProgression(fivePlayers);
  assert.equal(fiveResult.hyjal.bosses.bandalar.cleared, false);
  assert.equal(fiveResult.barrowDeeps.clearedCount, 4);
});
test('computeGuildProgression accepts raw achievement payloads as players', () => {
  const payload = achievementPayload([{ id: 230812, quantity: 1 }], [{ id: 1, quantity: 1 }]);
  const players = Array.from({ length: 10 }, () => payload);
  const result = computeGuildProgression(players);
  assert.equal(result.hyjal.bosses.bandalar.cleared, true);
  assert.equal(result.hyjal.bosses.bandalar.raiderCount, 10);
  assert.equal(result.barrowDeeps.clearedCount, 1);

  const custom = computeGuildProgression(players, { loggedKillTimes: { bandalar: '1:00' } });
  assert.equal(custom.hyjal.bosses.bandalar.killTime, '1:00');
  assert.equal(custom.hyjal.bosses['old-gloomlurker'].killTime, null);
});
test('empty extract shape matches the documented player shape', () => {
  const result = emptyExtract();
  assert.deepEqual(Object.keys(result).sort(), ['barrowDeeps', 'hyjal']);
  assert.equal(result.hyjal.bosses['the-wild-king'].killed, false);
});
