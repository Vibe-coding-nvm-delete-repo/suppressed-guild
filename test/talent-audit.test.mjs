import test from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizeTalentName,
  extractDetailedSpecializations,
  resolveMetaSpecKey,
  auditPlayerTalents,
} from '../src/talent-audit.mjs';

const PRIEST_TREES = ['Discipline', 'Holy', 'Shadow Magic'];

function specGroup(primaryTree) {
  return {
    active: true,
    trees: [{ name: primaryTree, points: 31, talents: [] }],
    primaryTree,
    split: '31/0/0',
    totalPoints: 31,
  };
}

function shadowMeta() {
  return {
    label: 'Shadow Priest',
    url: 'https://example.invalid/shadow-priest',
    rotation: 'Mind Flay on cooldown',
    trees: [
      { name: 'Discipline', talents: [{ name: 'Unbreakable Will', rank: 5 }, { name: 'Improved Power Word: Fortitude', rank: 2 }] },
      { name: 'Shadow Magic', talents: [{ name: 'Improved Mind Blast', rank: 5 }, { name: 'Shadow Power', rank: 5 }, { name: 'Mind Flay', rank: 1 }] },
      { name: 'Holy', talents: [{ name: 'Improved Healing', rank: 3 }] },
    ],
  };
}

function playerWithTrees(className, trees, extra = {}) {
  return { className, ...extra, talents: [{ active: true, trees }] };
}

function shadowPlayer(ranks) {
  const trees = shadowMeta().trees.map((tree) => {
    const talents = tree.talents.map((talent) => ({ name: talent.name, rank: ranks[talent.name] ?? 0 }));
    return { name: tree.name, points: talents.reduce((sum, t) => sum + t.rank, 0), talents };
  });
  const player = playerWithTrees('Priest', trees, { name: 'Test Priest', logRoles: ['DPS'] });
  // Pin the primary tree: dropping Improved Mind Blast to 0 makes Discipline (7)
  // outscore Shadow Magic (6), which would resolve priest:discipline and lose the meta (matchPct 0).
  player.talents[0].primaryTree = 'Shadow Magic';
  return player;
}

const PERFECT = {
  'Unbreakable Will': 5, 'Improved Power Word: Fortitude': 2, 'Improved Mind Blast': 5,
  'Shadow Power': 5, 'Mind Flay': 1, 'Improved Healing': 3,
};

test('normalizeTalentName trims, lowercases, and collapses whitespace', () => {
  assert.equal(normalizeTalentName('  Improved   Mind Blast '), 'improved mind blast');
  assert.equal(normalizeTalentName('Mind\tFlay\n  Rank'), 'mind flay rank');
  assert.equal(normalizeTalentName('ALREADY lower'), 'already lower');
  assert.equal(normalizeTalentName(''), '');
  assert.equal(normalizeTalentName('   '), '');
  assert.equal(normalizeTalentName(null), '');
  assert.equal(normalizeTalentName(undefined), '');
  assert.equal(normalizeTalentName(42), '');
});

test('extractDetailedSpecializations preserves every talent with id, name, rank, description', () => {
  const payload = {
    data: {
      specialization_groups: [
        {
          is_active: true,
          specializations: [
            {
              specialization: { id: 3, name: 'Shadow Magic' },
              spent_points: 11,
              talents: [
                { talent: { id: 200, name: 'Improved Mind Blast' }, rank: 5, description: 'Blast RD' },
                { talent: { id: 201, name: 'Mind Flay' }, talent_rank: 1, description: { display_string: 'Flay RD' } },
                { talent: { id: 202, name: 'Shadow Power' }, rank: 0 },
              ],
            },
            {
              specialization: { id: 1, name: 'Discipline' },
              talents: [{ name: 'Unbreakable Will', rank: 3 }],
            },
          ],
        },
        {
          is_active: false,
          specializations: [
            { specialization: { id: 2, name: 'Holy' }, spent_points: 31, talents: [] },
          ],
        },
      ],
    },
  };

  const groups = extractDetailedSpecializations(payload, 'Priest', PRIEST_TREES);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].active, true);
  assert.equal(groups[1].active, false);

  const active = groups[0];
  assert.deepEqual(active.trees.map((t) => t.name), ['Discipline', 'Holy', 'Shadow Magic']);
  assert.equal(active.primaryTree, 'Shadow Magic');
  assert.equal(active.split, '3/0/11');
  assert.equal(active.totalPoints, 14);

  const shadow = active.trees[2];
  assert.equal(shadow.points, 11);
  assert.equal(shadow.talents.length, 3);
  assert.deepEqual(shadow.talents[0], { id: 200, name: 'Improved Mind Blast', rank: 5, description: 'Blast RD' });
  assert.deepEqual(shadow.talents[1], { id: 201, name: 'Mind Flay', rank: 1, description: 'Flay RD' });
  assert.deepEqual(shadow.talents[2], { id: 202, name: 'Shadow Power', rank: 0, description: null });
});

test('extractDetailedSpecializations orders by canonical trees and appends unknown trees', () => {
  const payload = {
    specialization_groups: [
      {
        is_active: true,
        specializations: [
          { specialization: { name: 'Shadow Magic' }, spent_points: 10, talents: [] },
          { specialization: { name: 'Mystery Tree' }, spent_points: 4, talents: [] },
        ],
      },
    ],
  };
  const groups = extractDetailedSpecializations(payload, 'Priest', PRIEST_TREES);
  assert.deepEqual(groups[0].trees.map((t) => t.name), ['Discipline', 'Holy', 'Shadow Magic', 'Mystery Tree']);
  assert.equal(groups[0].primaryTree, 'Shadow Magic');
  assert.equal(groups[0].split, '0/0/10/4');
  assert.equal(groups[0].totalPoints, 14);
});

test('extractDetailedSpecializations returns null for missing or empty payloads', () => {
  assert.equal(extractDetailedSpecializations(null, 'Priest', PRIEST_TREES), null);
  assert.equal(extractDetailedSpecializations(undefined, 'Priest', PRIEST_TREES), null);
  assert.equal(extractDetailedSpecializations({}, 'Priest', PRIEST_TREES), null);
  assert.equal(extractDetailedSpecializations({ data: null }, 'Priest', PRIEST_TREES), null);
  assert.equal(extractDetailedSpecializations({ specialization_groups: [] }, 'Priest', PRIEST_TREES), null);
  assert.equal(extractDetailedSpecializations({ specialization_groups: 'nope' }, 'Priest', PRIEST_TREES), null);
});

test('resolveMetaSpecKey maps every canonical class and tree to its meta key', () => {
  const cases = [
    ['Priest', 'Shadow Magic', 'priest:shadow'],
    ['Warrior', 'Protection', 'warrior:protection'],
    ['Warrior', 'Fury', 'warrior:fury'],
    ['Warrior', 'Arms', 'warrior:arms'],
    ['Paladin', 'Retribution', 'paladin:retribution'],
    ['Paladin', 'Holy', 'paladin:holy'],
    ['Paladin', 'Protection', 'paladin:protection'],
    ['Shaman', 'Enhancement', 'shaman:enhancement'],
    ['Shaman', 'Elemental Combat', 'shaman:elemental'],
    ['Shaman', 'Restoration', 'shaman:restoration'],
    ['Mage', 'Arcane', 'mage:arcane'],
    ['Mage', 'Fire', 'mage:fire'],
    ['Mage', 'Frost', 'mage:frost'],
    ['Warlock', 'Affliction', 'warlock:affliction'],
    ['Warlock', 'Demonology', 'warlock:demonology'],
    ['Warlock', 'Destruction', 'warlock:destruction'],
    ['Rogue', 'Combat', 'rogue:combat'],
    ['Rogue', 'Assassination', 'rogue:assassination'],
    ['Rogue', 'Subtlety', 'rogue:subtlety'],
    ['Hunter', 'Beast Mastery', 'hunter:beast-mastery'],
    ['Hunter', 'Marksmanship', 'hunter:marksmanship'],
    ['Hunter', 'Survival', 'hunter:survival'],
    ['Druid', 'Restoration', 'druid:restoration'],
    ['Druid', 'Balance', 'druid:balance'],
  ];
  for (const [className, tree, expected] of cases) {
    assert.equal(resolveMetaSpecKey(className, specGroup(tree)), expected, `${className} ${tree}`);
  }
});

test('resolveMetaSpecKey splits Druid Feral by role hint and rejects unknown input', () => {
  assert.equal(resolveMetaSpecKey('Druid', specGroup('Feral Combat')), 'druid:feral-dps');
  assert.equal(resolveMetaSpecKey('Druid', specGroup('Feral Combat'), 'tank'), 'druid:feral-tank');
  assert.equal(resolveMetaSpecKey('Druid', specGroup('Feral Combat'), 'Tank'), 'druid:feral-tank');
  assert.equal(resolveMetaSpecKey('Druid', specGroup('Feral Combat'), 'TANK'), 'druid:feral-tank');
  assert.equal(resolveMetaSpecKey('Druid', specGroup('Feral Combat'), 'DPS'), 'druid:feral-dps');
  assert.equal(resolveMetaSpecKey('PRIEST', specGroup('Shadow Magic')), 'priest:shadow');
  assert.equal(resolveMetaSpecKey('Priest', null), null);
  assert.equal(resolveMetaSpecKey('Priest', {}), null);
  assert.equal(resolveMetaSpecKey(null, specGroup('Fury')), null);
  assert.equal(resolveMetaSpecKey('Gnome', specGroup('Fury')), null);
  const noPrimary = { trees: [{ name: 'Holy', points: 5 }, { name: 'Discipline', points: 31 }] };
  assert.equal(resolveMetaSpecKey('Priest', noPrimary), 'priest:discipline');
});

test('auditPlayerTalents marks an exact meta match OPTIMAL at 100 percent', () => {
  const result = auditPlayerTalents(shadowPlayer(PERFECT), { 'priest:shadow': shadowMeta() });
  assert.equal(result.specKey, 'priest:shadow');
  assert.equal(result.specLabel, 'Shadow Magic (7/11/3)');
  assert.equal(result.playerSplit, '7/11/3');
  assert.equal(result.playerTotalPoints, 21);
  assert.equal(result.metaSplit, '7/11/3');
  assert.equal(result.metaLabel, 'Shadow Priest');
  assert.equal(result.metaUrl, 'https://example.invalid/shadow-priest');
  assert.equal(result.matchPct, 100);
  assert.equal(result.matchedPoints, 21);
  assert.equal(result.metaTotalPoints, 21);
  assert.deepEqual(result.missingTalents, []);
  assert.deepEqual(result.extraTalents, []);
  assert.equal(result.status, 'OPTIMAL');
  assert.equal(result.rotation, 'Mind Flay on cooldown');
  assert.equal(result.offSpec, null);
});

test('auditPlayerTalents marks small non-critical gaps MINOR_DIFF', () => {
  const ranks = { ...PERFECT, 'Unbreakable Will': 3, 'Improved Power Word: Fortitude': 0 };
  const result = auditPlayerTalents(shadowPlayer(ranks), { 'priest:shadow': shadowMeta() });
  assert.equal(result.matchPct, 81);
  assert.equal(result.matchedPoints, 17);
  assert.equal(result.status, 'MINOR_DIFF');
  assert.equal(result.missingTalents.length, 2);
  assert.equal(result.missingTalents.every((m) => !m.critical), true);
});

test('auditPlayerTalents marks a build under 75 percent RESPEC_RECOMMENDED', () => {
  const ranks = { ...PERFECT, 'Unbreakable Will': 3, 'Improved Power Word: Fortitude': 0, 'Shadow Power': 2 };
  const result = auditPlayerTalents(shadowPlayer(ranks), { 'priest:shadow': shadowMeta() });
  assert.equal(result.matchPct, 66.7);
  assert.equal(result.matchedPoints, 14);
  assert.equal(result.status, 'RESPEC_RECOMMENDED');
});

test('auditPlayerTalents flags 0 ranks in a rank-5 meta talent as critical missing', () => {
  const ranks = { ...PERFECT, 'Improved Mind Blast': 0 };
  const result = auditPlayerTalents(shadowPlayer(ranks), { 'priest:shadow': shadowMeta() });
  assert.equal(result.matchPct, 76.2);
  assert.equal(result.status, 'MINOR_DIFF');
  assert.equal(result.missingTalents.length, 1);
  assert.deepEqual(result.missingTalents[0], {
    name: 'Improved Mind Blast',
    playerRank: 0,
    metaRank: 5,
    gap: 5,
    tree: 'Shadow Magic',
    critical: true,
  });
});

test('auditPlayerTalents flags a missing 1-point primary-tree capstone as critical only', () => {
  const ranks = { ...PERFECT, 'Mind Flay': 0 };
  const result = auditPlayerTalents(shadowPlayer(ranks), { 'priest:shadow': shadowMeta() });
  assert.equal(result.matchPct, 95.2);
  assert.equal(result.status, 'OPTIMAL');
  assert.equal(result.missingTalents[0].name, 'Mind Flay');
  assert.equal(result.missingTalents[0].critical, true);

  const meta = {
    trees: [
      { name: 'Shadow Magic', talents: [{ name: 'Capstone', rank: 1 }, { name: 'Core', rank: 5 }] },
      { name: 'Discipline', talents: [{ name: 'Side One Pointer', rank: 1 }] },
    ],
  };
  const player = playerWithTrees('Priest', [
    { name: 'Shadow Magic', points: 6, talents: [{ name: 'Capstone', rank: 1 }, { name: 'Core', rank: 5 }] },
    { name: 'Discipline', points: 0, talents: [{ name: 'Side One Pointer', rank: 0 }] },
  ]);
  const side = auditPlayerTalents(player, { 'priest:shadow': meta });
  assert.equal(side.missingTalents.length, 1);
  assert.equal(side.missingTalents[0].critical, false);
});

test('auditPlayerTalents deduplicates meta talents by normalized name keeping highest rank', () => {
  const meta = {
    trees: [{ name: 'Shadow Magic', talents: [{ name: 'Mind Flay', rank: 1 }, { name: 'Core', rank: 5 }] }],
    talents: [{ name: '  mind   FLAY ', rank: 1 }, { name: 'Core', rank: 3 }],
  };
  const player = playerWithTrees('Priest', [
    { name: 'Shadow Magic', points: 6, talents: [{ name: 'Mind Flay', rank: 1 }, { name: 'Core', rank: 5 }] },
  ]);
  const result = auditPlayerTalents(player, { 'priest:shadow': meta });
  assert.equal(result.metaTotalPoints, 6);
  assert.equal(result.matchPct, 100);
  assert.equal(result.status, 'OPTIMAL');
  assert.deepEqual(result.missingTalents, []);
});

test('auditPlayerTalents sorts missing talents by critical, then gap, then name', () => {
  const meta = {
    trees: [
      { name: 'Fury', talents: [{ name: 'Zulu Capstone', rank: 1 }, { name: 'Alpha Big', rank: 5 }] },
      { name: 'Arms', talents: [{ name: 'Mid Talent', rank: 3 }, { name: 'Small Talent', rank: 2 }] },
    ],
  };
  const player = playerWithTrees('Warrior', [
    { name: 'Fury', points: 6, talents: [] },
    { name: 'Arms', points: 5, talents: [] },
  ]);
  const result = auditPlayerTalents(player, { 'warrior:fury': meta });
  assert.deepEqual(
    result.missingTalents.map((m) => m.name),
    ['Alpha Big', 'Mid Talent', 'Zulu Capstone', 'Small Talent'],
  );
  assert.deepEqual(
    result.missingTalents.map((m) => m.critical),
    [true, true, true, false],
  );
});

test('auditPlayerTalents matches names case-insensitively and reports extra talents', () => {
  const ranks = { ...PERFECT };
  const player = shadowPlayer(ranks);
  player.talents[0].trees[1].talents[0] = { name: '  improved   MIND blast ', rank: 5 };
  player.talents[0].trees[0].talents.push({ name: 'Random Extra', rank: 3 });
  const result = auditPlayerTalents(player, { 'priest:shadow': shadowMeta() });
  assert.equal(result.matchPct, 100);
  assert.deepEqual(result.extraTalents, [
    { name: 'Random Extra', playerRank: 3, metaRank: 0, tree: 'Discipline' },
  ]);
});

test('auditPlayerTalents returns UNVERIFIED when the meta build is missing', () => {
  const result = auditPlayerTalents(shadowPlayer(PERFECT), {});
  assert.equal(result.specKey, 'priest:shadow');
  assert.equal(result.status, 'UNVERIFIED');
  assert.equal(result.metaTotalPoints, 0);
  assert.equal(result.matchedPoints, 0);
  assert.equal(result.matchPct, 0);
  assert.equal(result.metaLabel, null);
  assert.equal(result.metaUrl, null);
  assert.equal(result.rotation, null);
});

test('auditPlayerTalents returns UNVERIFIED with full missing list when player talents are absent', () => {
  const player = { name: 'Ghost', className: 'Priest', primaryTree: 'Shadow Magic', talents: null };
  const result = auditPlayerTalents(player, { 'priest:shadow': shadowMeta() });
  assert.equal(result.specKey, 'priest:shadow');
  assert.equal(result.status, 'UNVERIFIED');
  assert.equal(result.matchPct, 0);
  assert.equal(result.metaTotalPoints, 21);
  assert.equal(result.missingTalents.length, 6);
  assert.equal(result.missingTalents.every((m) => m.playerRank === 0), true);
});

test('auditPlayerTalents exposes the inactive off-spec group', () => {
  const player = shadowPlayer(PERFECT);
  player.talents.push({
    active: false,
    primaryTree: 'Discipline',
    split: '31/11/9',
    totalPoints: 51,
    trees: [{ name: 'Discipline', points: 31, talents: [] }, { name: 'Holy', points: 11, talents: [] }, { name: 'Shadow Magic', points: 9, talents: [] }],
  });
  const result = auditPlayerTalents(player, { 'priest:shadow': shadowMeta() });
  assert.deepEqual(result.offSpec, { primaryTree: 'Discipline', split: '31/11/9' });
});

test('auditPlayerTalents resolves Druid Feral Tank from log roles', () => {
  const player = playerWithTrees(
    'Druid',
    [{ name: 'Feral Combat', points: 31, talents: [{ name: 'Feline Swiftness', rank: 3 }] }],
    { logRoles: ['Tank'] },
  );
  const meta = { trees: [{ name: 'Feral Combat', talents: [{ name: 'Feline Swiftness', rank: 3 }] }] };
  const result = auditPlayerTalents(player, { 'druid:feral-tank': meta });
  assert.equal(result.specKey, 'druid:feral-tank');
  assert.equal(result.status, 'OPTIMAL');
  assert.equal(result.rotation, null);
});
