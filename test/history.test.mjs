import test from 'node:test';
import assert from 'node:assert/strict';

import {
  extractAuditSnapshot,
  appendSnapshot,
  computeWindowDelta,
  diffSnapshots,
  buildChangelogPayload,
  MAX_CHANGELOG_EVENTS,
  MAX_MAJOR_EVENTS,
} from '../src/history.mjs';

const BASE_MS = Date.parse('2026-01-01T00:00:00.000Z');
const HOUR_MS = 3600e3;

function at(hours) {
  return new Date(BASE_MS + hours * HOUR_MS).toISOString();
}

function playerSnap(slug, over = {}) {
  return {
    name: slug,
    slug,
    className: 'Mage',
    role: 'CASTER',
    missingQty: 3,
    upgradeQty: 1,
    equippedValidQty: 5,
    missingScore: 40,
    gearscore: 100,
    talentStatus: 'MINOR_DIFF',
    enchants: {},
    ...over,
  };
}

function snapAt(hours, over = {}) {
  return {
    timestamp: at(hours),
    totalPlayers: 2,
    verifiedCount: 2,
    coveredSlots: 10,
    totalSlots: 20,
    coveragePct: 50,
    missingEnchants: 8,
    upgradeableEnchants: 2,
    avgMissingScore: 40,
    cheapDpsLost: 100,
    cheapHpsLost: 50,
    cheapGoldMid: 500,
    bisDpsLost: 160,
    bisHpsLost: 80,
    bisGoldMid: 900,
    hyjalKills: 2,
    barrowKills: 1,
    players: {},
    ...over,
  };
}

function rawPlayer(over = {}) {
  return {
    name: 'Tiny Smoke',
    slug: 'tiny-smoke',
    className: 'Priest',
    role: 'HEALER',
    roleLabel: 'Healer',
    status: 'OK',
    missingQty: 2,
    upgradeQty: 1,
    equippedValidQty: 3,
    missingScore: 30,
    gearscore: 210,
    talentAudit: { status: 'OPTIMAL' },
    slots: [
      { slot: 'NECK', applicable: true, verdict: 'MISSING', currentEnchant: null },
      { slot: 'CHEST', applicable: true, verdict: 'OK', currentEnchant: 'Spell Power +6' },
      { slot: 'BACK', applicable: false, verdict: 'N/A', currentEnchant: 'Armor +70' },
    ],
    ...over,
  };
}

function makeAudit(over = {}) {
  return {
    generatedAt: at(100),
    summary: {
      totalPlayers: 19,
      verifiedCount: 19,
      totalMissingEnchants: 44,
      totalUpgradeableEnchants: 4,
      totalEquippedValid: 115,
      totalApplicableSlots: 163,
      coveragePct: 70.6,
      avgMissingScore: 24.7,
      impact: {
        cheap: { dpsMid: 30.73, hpsMid: 8.79, goldMid: 633 },
        bis: { dpsMid: 49.83, hpsMid: 24.07, goldMid: 1165 },
      },
    },
    progression: { hyjal: { clearedCount: 6 }, barrowDeeps: { clearedCount: 3 } },
    players: [rawPlayer()],
    ...over,
  };
}

// ---------- extractAuditSnapshot ----------

test('extractAuditSnapshot maps summary, impact, progression and players', () => {
  const s = extractAuditSnapshot(makeAudit());
  assert.equal(s.timestamp, at(100));
  assert.equal(s.totalPlayers, 19);
  assert.equal(s.verifiedCount, 19);
  assert.equal(s.coveredSlots, 115);
  assert.equal(s.totalSlots, 163);
  assert.equal(s.coveragePct, 70.6);
  assert.equal(s.missingEnchants, 44);
  assert.equal(s.upgradeableEnchants, 4);
  assert.equal(s.avgMissingScore, 24.7);
  assert.equal(s.cheapDpsLost, 30.73);
  assert.equal(s.cheapHpsLost, 8.79);
  assert.equal(s.cheapGoldMid, 633);
  assert.equal(s.bisDpsLost, 49.83);
  assert.equal(s.bisHpsLost, 24.07);
  assert.equal(s.bisGoldMid, 1165);
  assert.equal(s.hyjalKills, 6);
  assert.equal(s.barrowKills, 3);
  const p = s.players['tiny-smoke'];
  assert.equal(p.name, 'Tiny Smoke');
  assert.equal(p.className, 'Priest');
  assert.equal(p.role, 'HEALER');
  assert.equal(p.missingQty, 2);
  assert.equal(p.upgradeQty, 1);
  assert.equal(p.equippedValidQty, 3);
  assert.equal(p.missingScore, 30);
  assert.equal(p.gearscore, 210);
  assert.equal(p.talentStatus, 'OPTIMAL');
  assert.deepEqual(Object.keys(p.enchants).sort(), ['CHEST', 'NECK']);
  assert.deepEqual(p.enchants.NECK, { status: 'MISSING', enchant: null });
  assert.deepEqual(p.enchants.CHEST, { status: 'OK', enchant: 'Spell Power +6' });
});

test('extractAuditSnapshot derives slug when missing and skips nameless players', () => {
  const audit = makeAudit({
    players: [rawPlayer({ slug: undefined, name: 'Gerthy Bahkshawts' }), { status: 'OK' }, null],
  });
  const s = extractAuditSnapshot(audit);
  assert.deepEqual(Object.keys(s.players), ['gerthy-bahkshawts']);
  assert.equal(s.players['gerthy-bahkshawts'].talentStatus, 'OPTIMAL');
});

test('extractAuditSnapshot returns null for hostile input', () => {
  assert.equal(extractAuditSnapshot(null), null);
  assert.equal(extractAuditSnapshot(undefined), null);
  assert.equal(extractAuditSnapshot('audit'), null);
  assert.equal(extractAuditSnapshot(42), null);
  assert.equal(extractAuditSnapshot([]), null);
  assert.equal(extractAuditSnapshot({}), null);
  assert.equal(extractAuditSnapshot({ players: 'nope' }), null);
  assert.equal(extractAuditSnapshot({ players: [], generatedAt: 'not-a-date' }), null);
});

test('extractAuditSnapshot yields null impact fields when impact is missing', () => {
  const audit = makeAudit();
  delete audit.summary.impact;
  const s = extractAuditSnapshot(audit);
  assert.equal(s.cheapDpsLost, null);
  assert.equal(s.cheapHpsLost, null);
  assert.equal(s.cheapGoldMid, null);
  assert.equal(s.bisDpsLost, null);
  assert.equal(s.bisHpsLost, null);
  assert.equal(s.bisGoldMid, null);
  assert.equal(s.coveragePct, 70.6);
});

test('extractAuditSnapshot yields null boss kills without progression', () => {
  const audit = makeAudit();
  delete audit.progression;
  const s = extractAuditSnapshot(audit);
  assert.equal(s.hyjalKills, null);
  assert.equal(s.barrowKills, null);
});

test('extractAuditSnapshot uses options.timestamp only as fallback', () => {
  const noTs = makeAudit();
  delete noTs.generatedAt;
  delete noTs.fetchedAt;
  assert.equal(extractAuditSnapshot(noTs, { timestamp: at(7) }).timestamp, at(7));
  assert.equal(extractAuditSnapshot(makeAudit(), { timestamp: at(7) }).timestamp, at(100));
});

// ---------- appendSnapshot ----------

test('appendSnapshot deduplicates identical signature within 6h', () => {
  const history = [snapAt(0)];
  const out = appendSnapshot(history, snapAt(5));
  assert.equal(out.length, 1);
  assert.equal(history.length, 1);
});

test('appendSnapshot allows identical signature at exactly 6h', () => {
  const out = appendSnapshot([snapAt(0)], snapAt(6));
  assert.equal(out.length, 2);
});

test('appendSnapshot allows different signature within 6h', () => {
  const out = appendSnapshot([snapAt(0)], snapAt(1, { missingEnchants: 7 }));
  assert.equal(out.length, 2);
});

test('appendSnapshot sorts chronologically without mutating input', () => {
  const history = [snapAt(10), snapAt(0)];
  const out = appendSnapshot(history, snapAt(5, { missingEnchants: 1 }));
  assert.deepEqual(out.map((s) => s.timestamp), [at(0), at(5), at(10)]);
  assert.deepEqual(history.map((s) => s.timestamp), [at(10), at(0)]);
});

test('appendSnapshot caps at maxSnapshots keeping the most recent', () => {
  let history = [];
  for (let h = 0; h < 10; h += 1) {
    history = appendSnapshot(history, snapAt(h * 10, { missingEnchants: h }));
  }
  const capped = appendSnapshot(history, snapAt(100, { missingEnchants: 99 }), { maxSnapshots: 3 });
  assert.equal(capped.length, 3);
  assert.deepEqual(capped.map((s) => s.missingEnchants), [8, 9, 99]);
});

test('appendSnapshot replaces a snapshot at the same timestamp', () => {
  const out = appendSnapshot([snapAt(0, { missingEnchants: 8 })], snapAt(0, { missingEnchants: 3 }));
  assert.equal(out.length, 1);
  assert.equal(out[0].missingEnchants, 3);
});

test('appendSnapshot ignores invalid snapshots and tolerates null history', () => {
  assert.deepEqual(appendSnapshot(null, null), []);
  assert.deepEqual(appendSnapshot(undefined, { timestamp: 'bad' }), []);
  assert.equal(appendSnapshot(null, snapAt(0)).length, 1);
});

// ---------- computeWindowDelta ----------

test('computeWindowDelta cold start with zero snapshots', () => {
  const d = computeWindowDelta([], 24, at(50));
  assert.equal(d.baselineAt, null);
  assert.equal(d.latestAt, null);
  assert.equal(d.isExactWindow, false);
  assert.equal(d.baselineLabel, 'No history yet');
  assert.equal(d.actualSpanHours, null);
  assert.equal(d.coveragePctDelta, null);
  assert.equal(d.dpsRecovered, null);
  assert.deepEqual(d.topImprovers, []);
  assert.deepEqual(d.regressions, []);
});

test('computeWindowDelta cold start with one snapshot', () => {
  const d = computeWindowDelta([snapAt(10)], 24, at(50));
  assert.equal(d.latestAt, at(10));
  assert.equal(d.baselineAt, null);
  assert.equal(d.isExactWindow, false);
  assert.equal(d.missingEnchantsDelta, null);
  assert.deepEqual(d.topImprovers, []);
});

test('computeWindowDelta 24h exact window picks snapshot 24h before latest', () => {
  const baseline = snapAt(0, { coveragePct: 60, missingEnchants: 20, cheapDpsLost: 200, cheapHpsLost: 90, cheapGoldMid: 1000 });
  const latest = snapAt(24, { coveragePct: 66.5, missingEnchants: 14, upgradeableEnchants: 1, avgMissingScore: 33, cheapDpsLost: 120, cheapHpsLost: 60, cheapGoldMid: 700, hyjalKills: 3, barrowKills: 1 });
  const d = computeWindowDelta([latest, baseline], 24, at(24));
  assert.equal(d.isExactWindow, true);
  assert.equal(d.baselineAt, at(0));
  assert.equal(d.baselineLabel, '24h span · vs Jan 1');
  assert.equal(d.actualSpanHours, 24);
  assert.equal(d.coveragePctDelta, 6.5);
  assert.equal(d.missingEnchantsDelta, -6);
  assert.equal(d.upgradeableDelta, -1);
  assert.equal(d.avgMissingScoreDelta, -7);
  assert.equal(d.dpsRecovered, 80);
  assert.equal(d.hpsRecovered, 30);
  assert.equal(d.goldSaved, 300);
  assert.equal(d.hyjalKillsDelta, 1);
  assert.equal(d.barrowKillsDelta, 0);
});

test('computeWindowDelta 24h fallback uses earliest snapshot with honest label', () => {
  const d = computeWindowDelta([snapAt(22), snapAt(24)], 24, at(24));
  assert.equal(d.isExactWindow, false);
  assert.equal(d.baselineAt, at(22));
  assert.equal(d.baselineLabel, 'Since first sync (2h span · Jan 1)');
  assert.equal(d.actualSpanHours, 2);
});

test('computeWindowDelta 7d exact window picks snapshot 168h before latest', () => {
  const baseline = snapAt(0, { coveragePct: 40 });
  const latest = snapAt(168, { coveragePct: 55 });
  const d = computeWindowDelta([baseline, latest], 168, at(168));
  assert.equal(d.isExactWindow, true);
  assert.equal(d.baselineLabel, '7d span · vs Jan 1');
  assert.equal(d.actualSpanHours, 168);
  assert.equal(d.coveragePctDelta, 15);
});

test('computeWindowDelta 7d fallback when history is shorter than 5 days', () => {
  const d = computeWindowDelta([snapAt(4.1), snapAt(27)], 168, at(27));
  assert.equal(d.isExactWindow, false);
  assert.equal(d.baselineLabel, 'Since first sync (23h span · Jan 1)');
  assert.equal(d.actualSpanHours, 22.9);
});

test('computeWindowDelta returns null recovered values when baseline lacks impact', () => {
  const baseline = snapAt(0, { cheapDpsLost: null, cheapHpsLost: null, cheapGoldMid: null });
  const latest = snapAt(24, {});
  const d = computeWindowDelta([baseline, latest], 24, at(24));
  assert.equal(d.dpsRecovered, null);
  assert.equal(d.hpsRecovered, null);
  assert.equal(d.goldSaved, null);
  assert.equal(d.coveragePctDelta, 0);
});

test('computeWindowDelta ranks topImprovers and regressions deterministically', () => {
  const baseline = snapAt(0, {
    players: {
      a: playerSnap('a', { missingQty: 5, upgradeQty: 1, missingScore: 60 }),
      b: playerSnap('b', { missingQty: 4, upgradeQty: 0, missingScore: 50 }),
      c: playerSnap('c', { missingQty: 1, upgradeQty: 0, missingScore: 10 }),
      d: playerSnap('d', { missingQty: 2, upgradeQty: 0, missingScore: 20 }),
    },
  });
  const latest = snapAt(24, {
    players: {
      a: playerSnap('a', { missingQty: 2, upgradeQty: 0, missingScore: 25 }),
      b: playerSnap('b', { missingQty: 1, upgradeQty: 0, missingScore: 40 }),
      c: playerSnap('c', { missingQty: 3, upgradeQty: 0, missingScore: 30 }),
      d: playerSnap('d', { missingQty: 2, upgradeQty: 0, missingScore: 20 }),
    },
  });
  const delta = computeWindowDelta([baseline, latest], 24, at(24));
  assert.deepEqual(delta.topImprovers.map((p) => p.slug), ['a', 'b']);
  assert.equal(delta.topImprovers[0].enchantsFixed, 4);
  assert.equal(delta.topImprovers[0].missingScoreDrop, 35);
  assert.deepEqual(delta.regressions.map((p) => p.slug), ['c']);
  assert.equal(delta.regressions[0].missingEnchantsIncrease, 2);
});

// ---------- diffSnapshots ----------

function diffTitles(events) {
  return events.map((e) => e.title);
}

test('diffSnapshots emits major boss kill events', () => {
  const events = diffSnapshots(snapAt(0), snapAt(1, { hyjalKills: 3, barrowKills: 2 }));
  const boss = events.filter((e) => e.category === 'boss');
  assert.equal(boss.length, 2);
  assert.ok(boss.every((e) => e.severity === 'major'));
  assert.ok(diffTitles(boss).some((t) => t.includes('Hyjal')));
  assert.ok(diffTitles(boss).some((t) => t.includes('Barrow')));
});

test('diffSnapshots emits major coverage milestone and batch jump events', () => {
  const crossed = diffSnapshots(snapAt(0, { coveragePct: 59.9 }), snapAt(1, { coveragePct: 60 }));
  assert.ok(crossed.some((e) => e.title.includes('reached 60%')));
  const jumped = diffSnapshots(snapAt(0, { coveragePct: 50 }), snapAt(1, { coveragePct: 53.5 }));
  assert.ok(jumped.some((e) => e.severity === 'major' && e.category === 'milestone'));
  const batch = diffSnapshots(snapAt(0, { missingEnchants: 10 }), snapAt(1, { missingEnchants: 5 }));
  assert.ok(batch.some((e) => e.title.includes('fixed 5 enchants in one sync')));
});

test('diffSnapshots emits major player 100% and >=2 fixed events without slot minors', () => {
  const prev = snapAt(0, { players: { a: playerSnap('a', { missingQty: 2, upgradeQty: 0 }) } });
  const next = snapAt(1, { players: { a: playerSnap('a', { missingQty: 0, upgradeQty: 0 }) } });
  const events = diffSnapshots(prev, next);
  assert.ok(events.some((e) => e.title.includes('100% enchanted')));
  assert.ok(events.some((e) => e.title.includes('fixed 2 enchants')));
  assert.equal(events.filter((e) => e.severity === 'minor').length, 0);
});

test('diffSnapshots emits major roster join and leave events', () => {
  const prev = snapAt(0, { players: { a: playerSnap('a'), b: playerSnap('b') } });
  const next = snapAt(1, { players: { a: playerSnap('a'), c: playerSnap('c') } });
  const events = diffSnapshots(prev, next).filter((e) => e.category === 'roster');
  assert.equal(events.length, 2);
  assert.ok(events.some((e) => e.title.includes('c joined')));
  assert.ok(events.some((e) => e.title.includes('b left')));
  assert.equal(events.find((e) => e.playerSlug === 'c').route, '/c');
});

test('diffSnapshots emits GS major at +20, minor at +5, and nothing below', () => {
  const prev = snapAt(0, { players: { a: playerSnap('a', { gearscore: 100 }) } });
  const big = diffSnapshots(prev, snapAt(1, { players: { a: playerSnap('a', { gearscore: 120 }) } }));
  assert.ok(big.some((e) => e.category === 'gear' && e.severity === 'major' && e.delta === 20));
  const small = diffSnapshots(prev, snapAt(1, { players: { a: playerSnap('a', { gearscore: 105 }) } }));
  assert.ok(small.some((e) => e.category === 'gear' && e.severity === 'minor'));
  const tiny = diffSnapshots(prev, snapAt(1, { players: { a: playerSnap('a', { gearscore: 104 }) } }));
  assert.equal(tiny.filter((e) => e.category === 'gear').length, 0);
});

test('diffSnapshots emits major talent OPTIMAL upgrade', () => {
  const prev = snapAt(0, { players: { a: playerSnap('a', { talentStatus: 'MINOR_DIFF' }) } });
  const next = snapAt(1, { players: { a: playerSnap('a', { talentStatus: 'OPTIMAL' }) } });
  const events = diffSnapshots(prev, next);
  assert.ok(events.some((e) => e.category === 'talent' && e.severity === 'major'));
});

test('diffSnapshots emits minor single-slot fix, upgrade and removal events', () => {
  const prev = snapAt(0, {
    players: {
      a: playerSnap('a', {
        enchants: {
          NECK: { status: 'MISSING', enchant: null },
          CHEST: { status: 'UPGRADEABLE', enchant: 'Spell Power +4' },
          BACK: { status: 'OK', enchant: 'Armor +70' },
        },
      }),
    },
  });
  const next = snapAt(1, {
    players: {
      a: playerSnap('a', {
        missingQty: 3,
        upgradeQty: 0,
        enchants: {
          NECK: { status: 'OK', enchant: 'Spell Power +6' },
          CHEST: { status: 'OK', enchant: 'Spell Power +6' },
          BACK: { status: 'MISSING', enchant: null },
        },
      }),
    },
  });
  const minors = diffSnapshots(prev, next).filter((e) => e.severity === 'minor');
  assert.equal(minors.length, 3);
  assert.ok(minors.some((e) => e.title.includes('NECK') && e.detail.includes('Spell Power +6')));
  assert.ok(minors.some((e) => e.title.includes('CHEST') && e.title.includes('upgraded')));
  assert.ok(minors.some((e) => e.title.includes('BACK') && e.title.includes('removed')));
});

test('diffSnapshots is deterministic and tolerates hostile input', () => {
  const prev = snapAt(0, { players: { a: playerSnap('a') } });
  const next = snapAt(1, { players: { a: playerSnap('a', { gearscore: 130 }) } });
  assert.deepEqual(diffSnapshots(prev, next), diffSnapshots(prev, next));
  assert.deepEqual(diffSnapshots(null, next), []);
  assert.deepEqual(diffSnapshots(prev, null), []);
  assert.deepEqual(diffSnapshots(undefined, undefined), []);
});

// ---------- buildChangelogPayload ----------

test('buildChangelogPayload is deterministic for a fixed nowIso', () => {
  const snaps = [
    snapAt(0, { coveragePct: 50, players: { a: playerSnap('a') } }),
    snapAt(24, { coveragePct: 61, players: { a: playerSnap('a', { gearscore: 125 }) } }),
  ];
  const one = buildChangelogPayload(snaps, at(24));
  const two = buildChangelogPayload(snaps, at(24));
  assert.deepEqual(one, two);
  assert.equal(JSON.stringify(one), JSON.stringify(two));
  assert.equal(one.snapshotCount, 2);
  assert.equal(one.earliestAt, at(0));
  assert.equal(one.latestAt, at(24));
  assert.equal(one.generatedAt, at(24));
  assert.equal(one.dayOverDay.coveragePctDelta, 11);
  assert.ok(one.events.length > 0);
  assert.ok(one.majorEvents.every((e) => e.severity === 'major'));
  assert.equal(one.events[0].timestamp, at(24));
});

test('buildChangelogPayload orders newest events first', () => {
  const snaps = [snapAt(0), snapAt(1, { hyjalKills: 3 }), snapAt(2, { hyjalKills: 4 })];
  const payload = buildChangelogPayload(snaps, at(2));
  const stamps = payload.events.map((e) => e.timestamp);
  assert.deepEqual(stamps, [...stamps].sort().reverse());
});

test('buildChangelogPayload handles empty and hostile history', () => {
  const payload = buildChangelogPayload([], at(3));
  assert.equal(payload.snapshotCount, 0);
  assert.equal(payload.earliestAt, null);
  assert.equal(payload.latestAt, null);
  assert.deepEqual(payload.events, []);
  assert.deepEqual(payload.majorEvents, []);
  assert.equal(buildChangelogPayload(null, at(3)).snapshotCount, 0);
});

test('buildChangelogPayload caps events at MAX_CHANGELOG_EVENTS and majors at MAX_MAJOR_EVENTS', () => {
  assert.equal(MAX_CHANGELOG_EVENTS, 250);
  assert.equal(MAX_MAJOR_EVENTS, 80);
  const snaps = [];
  for (let i = 0; i < 300; i += 1) snaps.push(snapAt(i, { hyjalKills: i }));
  const payload = buildChangelogPayload(snaps, at(299));
  assert.equal(payload.totalEventCount, 299);
  assert.equal(payload.totalMajorCount, 299);
  assert.equal(payload.events.length, MAX_CHANGELOG_EVENTS);
  assert.equal(payload.majorEvents.length, MAX_MAJOR_EVENTS);
  assert.equal(payload.events[0].timestamp, at(299));
});
