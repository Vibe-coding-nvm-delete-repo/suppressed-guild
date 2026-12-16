import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  IDEAL_20MAN_COMP,
  RAID_BUFF_DEFINITIONS,
  RECRUITMENT_PRIORITIES,
  GUILD_GUIDELINES,
  computeRaidCompAnalysis,
} from '../src/raid-comp.mjs';

const P = (name, className, specLabel, role) => ({ name, className, specLabel, role });

function buffRoster() {
  return [
    P('WarrTank', 'Warrior', 'Protection', 'TANK'),
    P('WarrDps', 'Warrior', 'Fury', 'MELEE'),
    P('PallyRet', 'Paladin', 'Retribution', 'MELEE'),
    P('PallyHoly', 'Paladin', 'Holy', 'HEALER'),
    P('ShamEnh', 'Shaman', 'Enhancement', 'MELEE'),
    P('ShamResto', 'Shaman', 'Restoration', 'HEALER'),
    P('DruidFeral', 'Druid', 'Feral', 'MELEE'),
    P('DruidResto', 'Druid', 'Restoration', 'HEALER'),
    P('DruidBoom', 'Druid', 'Balance', 'CASTER'),
    P('PriestShadow', 'Priest', 'Shadow', 'CASTER'),
    P('PriestHoly', 'Priest', 'Holy', 'HEALER'),
    P('MageOne', 'Mage', 'Fire', 'CASTER'),
    P('LockOne', 'Warlock', 'Destruction', 'CASTER'),
    P('HunterOne', 'Hunter', 'Marksmanship', 'HUNTER'),
    P('RogueOne', 'Rogue', 'Combat', 'MELEE'),
  ];
}

function twoGroupRoster() {
  const tanks = ['Warrior', 'Paladin', 'Warrior', 'Druid'];
  const healers = ['Priest', 'Shaman', 'Druid', 'Paladin', 'Priest'];
  const dps = ['Mage', 'Warlock', 'Hunter', 'Rogue', 'Warrior', 'Mage', 'Warlock', 'Hunter', 'Shaman', 'Priest', 'Druid', 'Mage'];
  const roster = [];
  tanks.forEach((cls, i) => roster.push(P(`Tank${i}`, cls, 'Protection', 'TANK')));
  healers.forEach((cls, i) => roster.push(P(`Heal${i}`, cls, 'Holy', 'HEALER')));
  dps.forEach((cls, i) => roster.push(P(`Dps${i}`, cls, 'Damage', 'CASTER')));
  return roster;
}

describe('IDEAL_20MAN_COMP', () => {
  it('has the ideal role distribution', () => {
    assert.deepEqual(IDEAL_20MAN_COMP.roles, {
      Tank: { min: 2, ideal: 3 },
      Healer: { min: 4, ideal: 5 },
      'Melee DPS': { min: 4, ideal: 5 },
      'Ranged DPS': { min: 7, ideal: 8 },
    });
  });

  it('has ideal class targets for every class', () => {
    const { classes } = IDEAL_20MAN_COMP;
    for (const cls of ['Mage', 'Warlock', 'Priest', 'Paladin', 'Shaman', 'Druid', 'Hunter', 'Warrior']) {
      assert.equal(classes[cls].ideal, 2, cls);
    }
    assert.equal(classes.Rogue.min, 1);
    assert.equal(classes.Rogue.max, 2);
    const text = JSON.stringify(classes);
    for (const needle of ['Shadow', 'Feral', 'Boomkin', 'Enhancement', 'Retribution', 'Protection', 'Fury']) {
      assert.ok(text.includes(needle), needle);
    }
  });
});

describe('RAID_BUFF_DEFINITIONS', () => {
  it('defines about 16 buffs with valid shape', () => {
    assert.ok(RAID_BUFF_DEFINITIONS.length >= 14);
    assert.ok(RAID_BUFF_DEFINITIONS.length <= 20);
    const ids = new Set();
    for (const def of RAID_BUFF_DEFINITIONS) {
      assert.ok(def.id && def.name && def.providerRule, def.id);
      assert.ok(['Raid Buff', 'Party Aura', 'Boss Debuff'].includes(def.category), def.id);
      assert.ok(['Required', 'High', 'Nice'].includes(def.priority), def.id);
      assert.equal(typeof def.providers, 'function', def.id);
      assert.ok(!ids.has(def.id), def.id);
      ids.add(def.id);
    }
  });

  it('covers every core buff name', () => {
    const text = RAID_BUFF_DEFINITIONS
      .map((d) => `${d.name} ${(d.aliases || []).join(' ')}`)
      .join(' ');
    const needles = [
      'Blessing of Kings', 'Blessing of Might', 'Blessing of Wisdom', 'Blessing of Salvation',
      'Windfury', 'Grace of Air', 'Mana Spring', 'Mark of the Wild', 'Leader of the Pack',
      'Moonkin Aura', 'Power Word: Fortitude', 'Shadow Weaving', 'Vampiric Embrace',
      'Arcane Intellect', 'Curse of Elements', 'Trueshot Aura', 'Battle Shout',
      'Sunder Armor', 'Expose Armor', 'Faerie Fire', 'Bloodlust', 'Sanctity',
    ];
    for (const needle of needles) assert.ok(text.includes(needle), needle);
  });
});

describe('RECRUITMENT_PRIORITIES', () => {
  it('lists high-priority specs and the covered feral slot', () => {
    const specs = RECRUITMENT_PRIORITIES.map((r) => r.spec);
    const high = ['Retribution Paladin', 'Protection Paladin', 'Warlock', 'Shadow Priest', 'Hunter', 'Enhancement Shaman', 'Balance Druid'];
    for (const name of high) assert.ok(specs.includes(name), name);
    for (const entry of RECRUITMENT_PRIORITIES.filter((r) => r.priority === 'High')) {
      assert.equal(entry.status, 'Open', entry.spec);
    }
    const feral = RECRUITMENT_PRIORITIES.find((r) => r.spec === 'Feral Druid');
    assert.ok(feral);
    assert.equal(feral.status, 'Covered');
    assert.equal(feral.priority, 'Closed');
    assert.ok(/2 Mages \+ 2 Warlocks|2 Mages and 2 Warlocks/.test(JSON.stringify(RECRUITMENT_PRIORITIES)));
  });

  it('is 100% positive and recruit-friendly', () => {
    const text = JSON.stringify(RECRUITMENT_PRIORITIES).toLowerCase();
    assert.ok(!text.includes('kick'));
    assert.ok(!text.includes('drama'));
    assert.ok(!text.includes('bench'));
  });
});

describe('GUILD_GUIDELINES', () => {
  it('is a structured 1-pager with seven in-depth sections', () => {
    assert.equal(GUILD_GUIDELINES.title, 'Guild Expectations & Loot Guidelines (Recruit 1-Pager)');
    assert.ok(GUILD_GUIDELINES.welcome.includes('Suppressed'));
    assert.ok(GUILD_GUIDELINES.welcome.toLowerCase().includes('zero drama'));
    assert.equal(GUILD_GUIDELINES.sections.length, 7);
    assert.deepEqual(
      GUILD_GUIDELINES.sections.map((s) => s.id),
      [
        'raid-prep-enchants',
        'spec-talent-rotation',
        'mechanics-comms-addons',
        'loot-dispute-process',
        'attendance-team-first',
        'week-1-2-mindset',
        'who-to-whisper',
      ],
    );
    const titles = GUILD_GUIDELINES.sections.map((s) => s.title).join(' | ');
    for (const needle of ['Raid Prep', 'Enchants', 'Log Reviews', 'Mechanics', 'Team-First', 'Loot', 'Week 1-2', 'Who to Whisper']) {
      assert.ok(titles.includes(needle), needle);
    }
    for (const section of GUILD_GUIDELINES.sections) {
      assert.ok(section.summary && section.summary.length > 10, section.id);
      assert.ok(section.points.length >= 4 && section.points.length <= 5, `${section.id}: ${section.points.length} points`);
    }
    const prep = GUILD_GUIDELINES.sections[0].points.join(' ');
    for (const needle of ['15 minutes early', '/enchants', 'flask', 'buff food', 'bandages', 'repair gold']) {
      assert.ok(prep.includes(needle), needle);
    }
    const spec = GUILD_GUIDELINES.sections[1].points.join(' ');
    for (const needle of ['/roster', '/raids/analysis', 'Aoe Ceo']) assert.ok(spec.includes(needle), needle);
    const mechs = GUILD_GUIDELINES.sections[2].points.join(' ');
    for (const needle of ['Mechanics always beat parse', 'Kathris Malady', 'Shrouding Bolt']) {
      assert.ok(mechs.includes(needle), needle);
    }
    const loot = GUILD_GUIDELINES.sections.find((s) => s.title.includes('Loot'));
    assert.ok(loot.points.join(' ').toLowerCase().includes('officer'));
    assert.ok(loot.points.join(' ').toLowerCase().includes('after raid'));
    assert.ok(loot.points.join(' ').includes('/loot'));
    const attendance = GUILD_GUIDELINES.sections[4].points.join(' ');
    for (const needle of ['20-man Hyjal', '10-man Barrow Deeps']) assert.ok(attendance.includes(needle), needle);
    const trial = GUILD_GUIDELINES.sections[5].points.join(' ');
    assert.ok(trial.includes('full Raider rank'));
    const whisper = GUILD_GUIDELINES.sections[6].points.join(' ');
    for (const name of ['Aoe Ceo', 'Cytokine Stormz', 'Whiteboi Dru', 'Thickee Mouse', 'Mekree Theking', 'Lodie Thunderbeard', 'Tatertot Surprise', 'Cloud Bane']) {
      assert.ok(whisper.includes(name), name);
    }
  });

  it('lists verified leadership and role mentor contacts without inventing a GM toon', () => {
    assert.equal(GUILD_GUIDELINES.contacts.length, 4);
    const [gm, officer, melee, casters] = GUILD_GUIDELINES.contacts;
    assert.equal(gm.roleTitle, 'Guild Master & Recruiting');
    assert.equal(gm.icon, 'inv_crown_01');
    assert.ok(gm.fallbackText.includes('GM (Discord: mc757)'), gm.fallbackText);
    assert.deepEqual(gm.players, []);
    assert.ok(!GUILD_GUIDELINES.contacts.flatMap((c) => c.players).some((p) => p.name === 'mc757'));
    assert.equal(officer.roleTitle, 'Officer & Raid Analysis');
    assert.deepEqual(
      officer.players.map((p) => [p.name, p.className]),
      [['Aoe Ceo', 'Druid']],
    );
    assert.deepEqual(
      melee.players.map((p) => [p.name, p.className]),
      [['Cytokine Stormz', 'Warrior'], ['Mekree Theking', 'Rogue'], ['Lodie Thunderbeard', 'Shaman']],
    );
    assert.deepEqual(
      casters.players.map((p) => [p.name, p.className]),
      [['Whiteboi Dru', 'Druid'], ['Thickee Mouse', 'Priest'], ['Tatertot Surprise', 'Mage'], ['Cloud Bane', 'Warlock']],
    );
    for (const card of GUILD_GUIDELINES.contacts) {
      assert.ok(card.roleBadge && card.icon && card.fallbackText, card.roleTitle);
      for (const player of card.players) assert.ok(player.name && player.className && player.note, player.name);
    }
  });

  it('lists the five quick-link hub shortcuts', () => {
    assert.deepEqual(
      GUILD_GUIDELINES.quickLinks.map((l) => [l.label, l.route, l.icon]),
      [
        ['Enchants Floor', '/enchants', 'inv_enchant_formulagood_01'],
        ['Roster & Talents', '/roster', 'ability_marksmanship'],
        ['Loot Council', '/loot', 'inv_misc_coin_02'],
        ['Raid Analysis', '/raids/analysis', 'ability_dualwield'],
        ['Hyjal Boss Guide', '/raids/hyjal', 'inv_shield_06'],
      ],
    );
    for (const link of GUILD_GUIDELINES.quickLinks) assert.ok(link.sub, link.label);
  });
});

describe('computeRaidCompAnalysis', () => {
  it('handles empty and non-array input', () => {
    for (const input of [[], null, undefined]) {
      const result = computeRaidCompAnalysis(input);
      assert.equal(result.roleBreakdown.Tank.count, 0);
      assert.equal(result.buffCoverage.coveredCount, 0);
      assert.equal(result.buffCoverage.totalCount, RAID_BUFF_DEFINITIONS.length);
      assert.equal(result.buffCoverage.coveragePct, 0);
      assert.ok(result.buffCoverage.items.every((item) => item.status === 'MISSING'));
      assert.equal(result.tenManSplit.readyForTwoGroups, false);
      assert.deepEqual(result.tenManSplit.shortfalls, ['Headcount (0/20)', 'Tanks (0/4)', 'Healers (0/4)', 'DPS (0/12)']);
      assert.equal(result.tenManSplit.bottleneck, 'Headcount (0/20) · Tanks (0/4) · Healers (0/4) · DPS (0/12)');
      assert.equal(result.recruitment, RECRUITMENT_PRIORITIES);
      assert.equal(result.guidelines, GUILD_GUIDELINES);
    }
  });

  it('computes buff coverage with covered, thin and provider names', () => {
    const result = computeRaidCompAnalysis(buffRoster());
    const byId = Object.fromEntries(result.buffCoverage.items.map((item) => [item.id, item]));
    assert.deepEqual(byId['blessing-of-kings'].providers.sort(), ['PallyHoly', 'PallyRet']);
    assert.equal(byId['blessing-of-kings'].status, 'COVERED');
    assert.equal(byId['leader-of-the-pack'].status, 'THIN');
    assert.deepEqual(byId['leader-of-the-pack'].providers, ['DruidFeral']);
    assert.equal(byId['moonkin-aura'].status, 'THIN');
    assert.deepEqual(byId['curse-of-elements'].providers, ['LockOne']);
    assert.equal(result.buffCoverage.coveragePct, 100);
    assert.ok(result.buffCoverage.coveredCount >= 14);
    assert.equal(result.buffCoverage.fullCount + result.buffCoverage.thinCount, result.buffCoverage.coveredCount);
    assert.ok(result.buffCoverage.thinCount > 0);
    assert.ok(result.buffCoverage.fullCount > 0);
  });

  it('breaks down roles and classes against ideal targets', () => {
    const result = computeRaidCompAnalysis(buffRoster());
    assert.equal(result.roleBreakdown.Tank.count, 1);
    assert.equal(result.roleBreakdown.Tank.status, 'BELOW_TARGET');
    assert.equal(result.roleBreakdown.Healer.count, 4);
    assert.equal(result.roleBreakdown['Ranged DPS'].count, 5);
    assert.equal(result.classBreakdown.Warrior.count, 2);
    assert.equal(result.classBreakdown.Warrior.status, 'AT_TARGET');
    assert.equal(result.classBreakdown.Mage.status, 'BELOW_TARGET');
    assert.equal(result.classBreakdown.Rogue.count, 1);
  });

  it('infers roles from class and spec when role is absent', () => {
    const result = computeRaidCompAnalysis([
      { name: 'Bear', className: 'Druid', specLabel: 'Feral Bear' },
      { name: 'Shadowy', className: 'Priest', specLabel: 'Shadow' },
      { name: 'Enhy', className: 'Shaman', specLabel: 'Enhancement' },
    ]);
    assert.equal(result.roleBreakdown.Tank.count, 1);
    assert.equal(result.roleBreakdown['Ranged DPS'].count, 1);
    assert.equal(result.roleBreakdown['Melee DPS'].count, 1);
  });

  it('detects readiness for two 10-man groups', () => {
    const ready = computeRaidCompAnalysis(twoGroupRoster());
    assert.equal(ready.tenManSplit.tanks, 4);
    assert.equal(ready.tenManSplit.healers, 5);
    assert.equal(ready.tenManSplit.dps, 12);
    assert.equal(ready.tenManSplit.totalRaiders, 21);
    assert.equal(ready.tenManSplit.neededRaiders, 20);
    assert.deepEqual(ready.tenManSplit.shortfalls, []);
    assert.equal(ready.tenManSplit.readyForTwoGroups, true);
    assert.equal(ready.tenManSplit.bottleneck, 'None');

    const thin = computeRaidCompAnalysis(buffRoster());
    assert.equal(thin.tenManSplit.readyForTwoGroups, false);
    assert.ok(thin.tenManSplit.shortfalls.length > 0);
    assert.equal(thin.tenManSplit.bottleneck, thin.tenManSplit.shortfalls.join(' · '));
    assert.ok(thin.tenManSplit.shortfalls.some((s) => s.startsWith('Headcount')));
    assert.ok(thin.tenManSplit.shortfalls.some((s) => s.startsWith('Tanks')));
  });

  it('fails the 19-raider headcount shortfall even with enough tanks and healers', () => {
    const roster = [];
    for (let i = 0; i < 4; i += 1) roster.push(P(`Tank${i}`, 'Warrior', 'Protection', 'TANK'));
    for (let i = 0; i < 4; i += 1) roster.push(P(`Heal${i}`, 'Priest', 'Holy', 'HEALER'));
    for (let i = 0; i < 11; i += 1) roster.push(P(`Dps${i}`, 'Mage', 'Fire', 'CASTER'));
    const result = computeRaidCompAnalysis(roster);
    assert.equal(result.tenManSplit.totalRaiders, 19);
    assert.equal(result.tenManSplit.neededRaiders, 20);
    assert.equal(result.tenManSplit.tanks, 4);
    assert.equal(result.tenManSplit.healers, 4);
    assert.equal(result.tenManSplit.dps, 11);
    assert.equal(result.tenManSplit.readyForTwoGroups, false);
    assert.ok(result.tenManSplit.shortfalls.includes('Headcount (19/20)'));
    assert.ok(result.tenManSplit.shortfalls.includes('DPS (11/12)'));
    assert.ok(!result.tenManSplit.shortfalls.some((s) => s.startsWith('Tanks')));
    assert.ok(!result.tenManSplit.shortfalls.some((s) => s.startsWith('Healers')));
    assert.equal(result.tenManSplit.bottleneck, result.tenManSplit.shortfalls.join(' · '));
  });
});
