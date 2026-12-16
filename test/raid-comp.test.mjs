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
  it('has the ideal role distribution summing to exactly 20', () => {
    assert.deepEqual(IDEAL_20MAN_COMP.roles, {
      Tank: { min: 2, ideal: 2 },
      Healer: { min: 4, ideal: 5 },
      'Melee DPS': { min: 4, ideal: 5 },
      'Ranged DPS': { min: 7, ideal: 8 },
    });
    const roleSum = Object.values(IDEAL_20MAN_COMP.roles).reduce((sum, r) => sum + r.ideal, 0);
    assert.equal(roleSum, 20);
  });

  it('has ideal class targets summing to exactly 20 with every max >= ideal', () => {
    assert.deepEqual(IDEAL_20MAN_COMP.classes, {
      Mage: { min: 1, ideal: 2, max: 3, specs: ['Arcane', 'Fire', 'Frost'], note: '2 Mages - core ranged caster DPS' },
      Warlock: { min: 1, ideal: 2, max: 3, specs: ['Affliction', 'Demonology', 'Destruction'], note: '2 Warlocks - Curse of the Elements (+10% all magic) & Curse of Recklessness' },
      Priest: { min: 1, ideal: 2, max: 3, specs: ['Shadow', 'Holy', 'Discipline'], note: '2 Priests [1 Shadow, 1 Healer]' },
      Paladin: { min: 1, ideal: 2, max: 3, specs: ['Protection', 'Holy', 'Retribution'], note: '2 Paladins - Kings + Might/Wisdom Blessings [Prot/Holy/Ret]' },
      Shaman: { min: 1, ideal: 2, max: 3, specs: ['Enhancement', 'Restoration', 'Elemental'], note: '2 Shamans - raid-wide Windfury/Grace of Air + Resto Mana Tide' },
      Druid: { min: 2, ideal: 3, max: 4, specs: ['Feral', 'Restoration', 'Balance'], note: '3 Druids [Feral Bear/Cat for 3% raid crit + Resto/flex]' },
      Hunter: { min: 1, ideal: 2, max: 2, specs: ['Marksmanship', 'Survival', 'Beast Mastery'], note: '2 Hunters - ranged DPS (Marksmanship brings raid-wide +90 Ranged AP Trueshot Aura)' },
      Warrior: { min: 2, ideal: 3, max: 3, specs: ['Protection', 'Fury', 'Arms'], note: '3 Warriors [1-2 Prot, 1-2 Fury/Arms]' },
      Rogue: { min: 1, ideal: 2, max: 2, specs: ['Combat', 'Subtlety', 'Assassination'], note: '2 Rogues - interrupts & melee DPS' },
    });
    const classSum = Object.values(IDEAL_20MAN_COMP.classes).reduce((sum, c) => sum + c.ideal, 0);
    assert.equal(classSum, 20);
    for (const [cls, target] of Object.entries(IDEAL_20MAN_COMP.classes)) {
      assert.ok(target.max >= target.ideal, `${cls} max >= ideal`);
    }
    const text = JSON.stringify(IDEAL_20MAN_COMP.classes);
    for (const needle of ['Shadow', 'Feral', 'Enhancement', 'Retribution', 'Protection', 'Fury', 'Marksmanship']) {
      assert.ok(text.includes(needle), needle);
    }
  });
});

describe('RAID_BUFF_DEFINITIONS', () => {
  it('defines 15 buffs with valid shape', () => {
    assert.equal(RAID_BUFF_DEFINITIONS.length, 15);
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
      'Blessing of Kings', 'Blessing of Might', 'Blessing of Wisdom',
      'Windfury', 'Grace of Air', 'Strength of Earth', 'Mana Spring', 'Mana Tide Totem', 'Mark of the Wild', 'Leader of the Pack',
      'Moonkin Aura', '3% Crit Aura', 'Power Word: Fortitude', 'Vampiric Embrace',
      'Arcane Intellect', 'Curse of the Elements', 'Curse of Recklessness', 'Trueshot Aura', 'Battle Shout',
      'Sunder Armor', 'Expose Armor', 'Faerie Fire', 'Sanctity Aura',
    ];
    for (const needle of needles) assert.ok(text.includes(needle), needle);
  });

  it('matches verified WoW Forever mechanics (regression)', () => {
    const byId = Object.fromEntries(RAID_BUFF_DEFINITIONS.map((d) => [d.id, d]));
    const surface = RAID_BUFF_DEFINITIONS.map((d) => `${d.id} ${d.name} ${(d.aliases || []).join(' ')}`).join(' ');
    assert.ok(!surface.includes('Salvation'), 'no Salvation blessing');
    assert.ok(!surface.toLowerCase().includes('bloodlust'), 'no Bloodlust');
    assert.ok(!surface.toLowerCase().includes('heroism'), 'no Heroism');
    assert.ok(!surface.includes('Curse of Shadow'), 'no Curse of Shadow');
    assert.ok(!surface.toLowerCase().includes('improved sanctity'), 'no Improved Sanctity Aura');
    assert.ok(!surface.includes('shadow-weaving-vampiric-embrace'), 'no combined Shadow Weaving debuff id');
    assert.ok(!JSON.stringify(GUILD_GUIDELINES).toLowerCase().includes('gems'), 'no gems in guidelines');
    assert.ok(!JSON.stringify(RAID_BUFF_DEFINITIONS.map((d) => d.providerRule)).toLowerCase().includes('gems'), 'no gems in buff rules');
    const crit = byId['crit-aura'];
    assert.ok(crit);
    assert.equal(crit.name, '3% Crit Aura (Leader of the Pack / Moonkin Aura)');
    assert.equal(crit.category, 'Raid Buff');
    assert.equal(crit.priority, 'Required');
    assert.equal(crit.providerRule, 'Druid - Feral (Leader of the Pack) or Balance (Moonkin Aura)');
    assert.deepEqual(crit.aliases, ['Leader of the Pack', 'Moonkin Aura', '3% Crit Aura']);
    assert.ok(crit.providers(P('F', 'Druid', 'Feral', 'MELEE')), 'Feral covers crit aura');
    assert.ok(crit.providers(P('B', 'Druid', 'Balance', 'CASTER')), 'Balance covers crit aura');
    const noLotp = { ...P('F0', 'Druid', 'Feral', 'MELEE'), talents: [{ name: 'Leader of the Pack', rank: 0 }] };
    assert.ok(!crit.providers(noLotp), 'Feral with 0-rank Leader of the Pack does not cover crit aura');
    const lotp = { ...P('F1', 'Druid', 'Feral', 'MELEE'), detailedTalents: [{ name: 'Leader of the Pack', rank: 1 }] };
    assert.ok(crit.providers(lotp), 'Feral with 1-rank Leader of the Pack covers crit aura');
    const noMoonkin = { ...P('B0', 'Druid', 'Balance', 'CASTER'), talents: [{ name: 'Moonkin Form', rank: 0 }] };
    assert.ok(!crit.providers(noMoonkin), 'Balance with 0-rank Moonkin Form does not cover crit aura');
    const auditZero = { ...P('F2', 'Druid', 'Feral', 'MELEE'), talentAudit: { missingTalents: [{ name: 'Leader of the Pack', playerRank: 0, metaRank: 1 }] } };
    assert.ok(!crit.providers(auditZero), 'talentAudit 0-rank leader does not cover crit aura');
    const manaSpring = byId['mana-spring-totem'];
    const manaTide = byId['mana-tide-totem'];
    assert.ok(manaSpring && manaTide, 'mana spring and mana tide are separate buffs');
    assert.equal(manaSpring.name, 'Mana Spring Totem');
    assert.equal(manaTide.name, 'Mana Tide Totem');
    assert.equal(manaTide.category, 'Party Aura');
    assert.equal(manaTide.priority, 'High');
    assert.ok(manaSpring.providers(P('SE', 'Shaman', 'Enhancement', 'MELEE')), 'any Shaman provides Mana Spring');
    assert.ok(!manaTide.providers(P('SE2', 'Shaman', 'Enhancement', 'MELEE')), 'Enhancement does not provide Mana Tide');
    assert.ok(manaTide.providers(P('SR', 'Shaman', 'Restoration', 'HEALER')), 'Restoration Shaman provides Mana Tide');
    assert.ok(!byId['leader-of-the-pack'] && !byId['moonkin-aura'], 'separate crit ids removed');
    const vampiric = byId['vampiric-embrace'];
    assert.equal(vampiric.category, 'Party Aura');
    assert.equal(vampiric.priority, 'Nice');
    assert.ok(!byId['bloodlust-heroism'], 'Bloodlust raid buff removed');
    assert.ok(!byId['improved-sanctity-aura'], 'Improved Sanctity removed');
    assert.equal(byId['sanctity-aura'].name, 'Sanctity Aura (+10% Holy Dmg) / Retribution Aura');
    assert.deepEqual(byId['sanctity-aura'].aliases, ['Sanctity Aura', 'Retribution Aura']);
    assert.equal(byId['blessing-of-kings'].name, 'Blessing of Kings / Might / Wisdom');
    assert.equal(byId['curse-of-elements'].name, 'Curse of the Elements (All Magic +10%) / Recklessness');
    assert.equal(byId['windfury-totem'].category, 'Raid Buff');
    assert.equal(byId['trueshot-aura'].category, 'Raid Buff');
    assert.equal(byId['trueshot-aura'].priority, 'Nice');
    assert.ok(byId['trueshot-aura'].providers(P('H', 'Hunter', 'Marksmanship', 'HUNTER')));
    assert.ok(!byId['trueshot-aura'].providers(P('H2', 'Hunter', 'Survival', 'HUNTER')));
  });
});

describe('RECRUITMENT_PRIORITIES', () => {
  it('lists high-priority specs and the covered feral/balance slot', () => {
    const specs = RECRUITMENT_PRIORITIES.map((r) => r.spec);
    assert.equal(RECRUITMENT_PRIORITIES.length, 6);
    assert.equal(RECRUITMENT_PRIORITIES.filter((r) => r.status === 'Open').length, 5);
    assert.equal(RECRUITMENT_PRIORITIES.filter((r) => r.status === 'Covered').length, 1);
    const high = ['Protection Paladin', 'Holy Paladin', 'Warlock', 'Restoration Shaman'];
    for (const name of high) assert.ok(specs.includes(name), name);
    assert.equal(RECRUITMENT_PRIORITIES.find((r) => r.spec === 'Marksmanship Hunter').priority, 'Medium');
    assert.ok(!specs.includes('Retribution Paladin'), 'Retribution Paladin dropped (Melee already 8/5)');
    assert.ok(!specs.includes('Hunter'), 'bare Hunter replaced by Marksmanship Hunter');
    for (const entry of RECRUITMENT_PRIORITIES.filter((r) => r.priority === 'High')) {
      assert.equal(entry.status, 'Open', entry.spec);
    }
    for (const removed of ['Shadow Priest', 'Enhancement Shaman', 'Balance Druid', 'Feral Druid']) {
      assert.ok(!specs.includes(removed), removed);
    }
    const druid = RECRUITMENT_PRIORITIES.find((r) => r.spec === 'Feral / Balance Druid');
    assert.ok(druid);
    assert.equal(druid.status, 'Covered');
    assert.equal(druid.priority, 'Closed');
    assert.ok(druid.note.includes('Leader of the Pack'), druid.note);
    const text = JSON.stringify(RECRUITMENT_PRIORITIES);
    assert.ok(text.includes('Curse of the Elements (+10% all magic)'), text);
    assert.ok(text.includes('Mana Tide Totem'), text);
    assert.ok(druid.note.includes('(5/3)'), druid.note);
    assert.ok(text.includes('Curse of Recklessness'), text);
    assert.ok(text.includes('Trueshot Aura'), text);
    assert.ok(text.includes('2nd Paladin Blessing'), text);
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
    assert.ok(loot.points.join(' ').includes('Whisper an officer or the GM (Discord: mc757) after raid for a calm, private review of any drop'));
    assert.ok(!loot.points.some((p) => /Aoe Ceo.*officer/i.test(p)), 'loot-dispute text must not label Aoe Ceo as an officer');
    assert.ok(!loot.points.join(' ').includes('Aoe Ceo (Officer)'));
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
    const [gm, analyst, melee, casters] = GUILD_GUIDELINES.contacts;
    assert.equal(gm.roleTitle, 'Guild Master & Recruiting');
    assert.equal(gm.icon, 'inv_crown_01');
    assert.ok(gm.fallbackText.includes('GM (Discord: mc757)'), gm.fallbackText);
    assert.deepEqual(gm.players, []);
    assert.ok(!GUILD_GUIDELINES.contacts.flatMap((c) => c.players).some((p) => p.name === 'mc757'));
    assert.equal(analyst.roleTitle, 'Raid Analysis & Logs');
    assert.equal(analyst.roleBadge, 'Analyst');
    assert.deepEqual(
      analyst.players.map((p) => [p.name, p.className]),
      [['Aoe Ceo', 'Druid']],
    );
    assert.equal(analyst.players[0].note, 'Raid Analyst & Logs - logs, spec and rotation help, raid comp and 10-man splits');
    assert.ok(!analyst.players[0].note.toLowerCase().includes('officer'), 'Aoe Ceo contact note must not label Aoe Ceo as an officer');
    assert.ok(!analyst.roleTitle.toLowerCase().includes('officer'));
    assert.notEqual(analyst.roleBadge, 'Officer');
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
    assert.deepEqual(byId['crit-aura'].providers.sort(), ['DruidBoom', 'DruidFeral']);
    assert.equal(byId['crit-aura'].status, 'COVERED');
    assert.deepEqual(byId['vampiric-embrace'].providers, ['PriestShadow']);
    assert.deepEqual(byId['sanctity-aura'].providers, ['PallyRet']);
    assert.deepEqual(byId['trueshot-aura'].providers, ['HunterOne']);
    assert.deepEqual(byId['curse-of-elements'].providers, ['LockOne']);
    assert.equal(result.buffCoverage.coveragePct, 100);
    assert.ok(result.buffCoverage.coveredCount >= 15);
    assert.deepEqual(byId['mana-spring-totem'].providers.sort(), ['ShamEnh', 'ShamResto']);
    assert.deepEqual(byId['mana-tide-totem'].providers, ['ShamResto']);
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
    assert.equal(result.classBreakdown.Warrior.status, 'BELOW_TARGET');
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
