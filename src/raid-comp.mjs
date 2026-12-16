import { getActiveTalentInfo } from './scoring-rules.mjs';

export const IDEAL_20MAN_COMP = {
  raidSize: 20,
  roles: {
    Tank: { min: 2, ideal: 2 },
    Healer: { min: 4, ideal: 5 },
    'Melee DPS': { min: 4, ideal: 5 },
    'Ranged DPS': { min: 7, ideal: 8 },
  },
  classes: {
    Mage: { min: 1, ideal: 2, max: 3, specs: ['Arcane', 'Fire', 'Frost'], note: '2 Mages - core ranged caster DPS' },
    Warlock: { min: 1, ideal: 2, max: 3, specs: ['Affliction', 'Demonology', 'Destruction'], note: '2 Warlocks - Curse of the Elements (+10% all magic) & Curse of Recklessness' },
    Priest: { min: 1, ideal: 2, max: 3, specs: ['Shadow', 'Holy', 'Discipline'], note: '2 Priests [1 Shadow, 1 Healer]' },
    Paladin: { min: 1, ideal: 2, max: 3, specs: ['Protection', 'Holy', 'Retribution'], note: '2 Paladins - Kings + Might/Wisdom Blessings [Prot/Holy/Ret]' },
    Shaman: { min: 1, ideal: 2, max: 3, specs: ['Enhancement', 'Restoration', 'Elemental'], note: '2 Shamans - raid-wide Windfury/Grace of Air + Resto Mana Tide' },
    Druid: { min: 2, ideal: 3, max: 4, specs: ['Feral', 'Restoration', 'Balance'], note: '3 Druids [Feral Bear/Cat for 3% raid crit + Resto/flex]' },
    Hunter: { min: 1, ideal: 2, max: 2, specs: ['Marksmanship', 'Survival', 'Beast Mastery'], note: '2 Hunters - ranged DPS (Marksmanship brings raid-wide +90 Ranged AP Trueshot Aura)' },
    Warrior: { min: 2, ideal: 3, max: 3, specs: ['Protection', 'Fury', 'Arms'], note: '3 Warriors [1-2 Prot, 1-2 Fury/Arms]' },
    Rogue: { min: 1, ideal: 2, max: 2, specs: ['Combat', 'Subtlety', 'Assassination'], note: '2 Rogues - interrupts & melee DPS' },
  },
};

function classOf(player) {
  const raw = String(player?.className || player?.class || player?.armory?.className || 'Unknown').trim();
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
}

function specOf(player) {
  const direct = player?.specLabel || player?.spec || player?.specOverride || player?.talentLabel || '';
  if (direct) return String(direct);
  return getActiveTalentInfo(player?.talents ?? player?.armory?.talents ?? null).label || '';
}

const nameOf = (player) => String(player?.name || 'Unknown');

const ROLE_KEY_MAP = {
  TANK: 'Tank',
  HEALER: 'Healer',
  MELEE: 'Melee DPS',
  'MELEE DPS': 'Melee DPS',
  CASTER: 'Ranged DPS',
  'CASTER DPS': 'Ranged DPS',
  'RANGED DPS': 'Ranged DPS',
  HUNTER: 'Ranged DPS',
};

const INFER_ROLE = {
  Hunter: () => 'Ranged DPS',
  Mage: () => 'Ranged DPS',
  Warlock: () => 'Ranged DPS',
  Rogue: () => 'Melee DPS',
  Warrior: (s) => (s.includes('protection') ? 'Tank' : 'Melee DPS'),
  Paladin: (s) => (s.includes('protection') ? 'Tank' : s.includes('holy') ? 'Healer' : 'Melee DPS'),
  Priest: (s) => (s.includes('shadow') ? 'Ranged DPS' : 'Healer'),
  Shaman: (s) => (s.includes('restoration') ? 'Healer' : s.includes('elemental') ? 'Ranged DPS' : 'Melee DPS'),
  Druid: (s) => (s.includes('bear') ? 'Tank' : s.includes('restoration') ? 'Healer' : s.includes('balance') ? 'Ranged DPS' : 'Melee DPS'),
};

function roleOf(player) {
  const key = String(player?.role || player?.roleLabel || '').trim().toUpperCase();
  if (ROLE_KEY_MAP[key]) return ROLE_KEY_MAP[key];
  const infer = INFER_ROLE[classOf(player)];
  return infer ? infer(specOf(player).toLowerCase()) : null;
}

const isClass = (cls) => (player) => classOf(player) === cls;
const isClassSpec = (cls, needle) => (player) => classOf(player) === cls && specOf(player).toLowerCase().includes(needle);
const isWarriorOrRogue = (player) => classOf(player) === 'Warrior' || classOf(player) === 'Rogue';
const isSanctityProvider = (player) => classOf(player) === 'Paladin' && specOf(player).toLowerCase().includes('ret');

const CRIT_TALENT_NAMES = new Set(['leader of the pack', 'moonkin form', 'moonkin aura']);

function talentRankOf(entry) {
  const raw = entry?.rank ?? entry?.playerRank;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

function talentEntriesOf(source) {
  if (Array.isArray(source)) {
    const groups = source.filter((e) => e && Array.isArray(e.trees));
    if (groups.length > 0) {
      const active = groups.filter((g) => g.active);
      const chosen = active.length > 0 ? active : groups;
      return chosen.flatMap((g) => g.trees.flatMap((t) => talentEntriesOf(t?.talents || t)));
    }
    return source.flatMap((e) => talentEntriesOf(e));
  }
  if (!source || typeof source !== 'object') return [];
  const rank = talentRankOf(source);
  if (typeof source.name === 'string' && rank !== null) return [{ name: source.name, rank }];
  const fromValues = Object.values(source).flatMap((v) => talentEntriesOf(v));
  if (fromValues.length > 0) return fromValues;
  return Object.entries(source)
    .filter(([, v]) => Number.isFinite(Number(v)))
    .map(([name, v]) => ({ name, rank: Number(v) }));
}

function critTalentRank(player) {
  const p = player || {};
  const audit = p.talentAudit || {};
  const armory = p.armory || {};
  const sources = [p.detailedTalents, p.talents, armory.talents, audit.missingTalents, audit.extraTalents];
  let found = false;
  let best = 0;
  for (const source of sources) {
    if (!source) continue;
    for (const entry of talentEntriesOf(source)) {
      if (!CRIT_TALENT_NAMES.has(String(entry.name || '').trim().toLowerCase())) continue;
      found = true;
      if (entry.rank > best) best = entry.rank;
    }
  }
  return found ? best : null;
}

function isCritAuraProvider(player) {
  if (!isClass('Druid')(player)) return false;
  const rank = critTalentRank(player);
  if (rank !== null) return rank > 0;
  return isClassSpec('Druid', 'feral')(player) || isClassSpec('Druid', 'balance')(player);
}

function defineBuff(id, name, category, priority, providerRule, providers, aliases = []) {
  return { id, name, category, priority, providerRule, providers, aliases };
}

export const RAID_BUFF_DEFINITIONS = [
  defineBuff('blessing-of-kings', 'Blessing of Kings / Might / Wisdom', 'Raid Buff', 'Required', 'Paladin - any spec', isClass('Paladin'), ['Blessing of Kings', 'Blessing of Might', 'Blessing of Wisdom']),
  defineBuff('windfury-totem', 'Windfury / Grace of Air / Strength of Earth Totems', 'Raid Buff', 'Required', 'Shaman - any spec (raid-wide 30 yd; stacks with Grace of Air)', isClass('Shaman'), ['Windfury Totem', 'Grace of Air Totem', 'Strength of Earth Totem', 'Windfury / Grace of Air / Strength of Earth Totems']),
  defineBuff('mana-spring-totem', 'Mana Spring Totem', 'Party Aura', 'High', 'Shaman - any spec', isClass('Shaman'), ['Mana Spring Totem']),
  defineBuff('mana-tide-totem', 'Mana Tide Totem', 'Party Aura', 'High', 'Shaman - Restoration spec only', isClassSpec('Shaman', 'restoration'), ['Mana Tide Totem']),
  defineBuff('mark-of-the-wild', 'Mark of the Wild', 'Raid Buff', 'Required', 'Druid - any spec', isClass('Druid')),
  defineBuff('crit-aura', '3% Crit Aura (Leader of the Pack / Moonkin Aura)', 'Raid Buff', 'Required', 'Druid - Feral (Leader of the Pack) or Balance (Moonkin Aura)', isCritAuraProvider, ['Leader of the Pack', 'Moonkin Aura', '3% Crit Aura']),
  defineBuff('power-word-fortitude-spirit', 'Power Word: Fortitude & Spirit', 'Raid Buff', 'Required', 'Priest - any spec', isClass('Priest'), ['Power Word: Fortitude', 'Power Word: Spirit']),
  defineBuff('vampiric-embrace', 'Vampiric Embrace (Party Shadow Healing)', 'Party Aura', 'Nice', 'Priest - Shadow spec (10% party heal; Shadow Weaving is self-only)', isClassSpec('Priest', 'shadow'), ['Vampiric Embrace']),
  defineBuff('arcane-intellect', 'Arcane Intellect', 'Raid Buff', 'Required', 'Mage - any spec', isClass('Mage')),
  defineBuff('curse-of-elements', 'Curse of the Elements (All Magic +10%) / Recklessness', 'Boss Debuff', 'Required', 'Warlock - any spec', isClass('Warlock'), ['Curse of the Elements', 'Curse of Elements', 'Curse of Recklessness']),
  defineBuff('trueshot-aura', 'Trueshot Aura (+90 Ranged AP)', 'Raid Buff', 'Nice', 'Hunter - Marksmanship spec (raid-wide 45 yd, Ranged AP only)', isClassSpec('Hunter', 'marksmanship'), ['Trueshot Aura']),
  defineBuff('battle-shout', 'Battle Shout', 'Raid Buff', 'Required', 'Warrior - any spec', isClass('Warrior')),
  defineBuff('sunder-armor-expose-armor', 'Sunder Armor / Expose Armor', 'Boss Debuff', 'Required', 'Warrior - Protection/Fury/Arms, or Rogue (Expose Armor)', isWarriorOrRogue, ['Sunder Armor', 'Expose Armor']),
  defineBuff('faerie-fire', 'Faerie Fire', 'Boss Debuff', 'High', 'Druid - any spec, Feral preferred', isClass('Druid')),
  defineBuff('sanctity-aura', 'Sanctity Aura (+10% Holy Dmg) / Retribution Aura', 'Party Aura', 'Nice', 'Paladin - Retribution spec (party 30 yd)', isSanctityProvider, ['Sanctity Aura', 'Retribution Aura']),
];

export const RECRUITMENT_PRIORITIES = [
  { spec: 'Protection Paladin', className: 'Paladin', priority: 'High', status: 'Open', note: '3rd tank for 20-man / 4th tank for 2x 10-man splits plus 2nd Paladin Blessing (Kings/Might/Wisdom)' },
  { spec: 'Holy Paladin', className: 'Paladin', priority: 'High', status: 'Open', note: '4th/5th healer for 20-man & 2x 10-man splits plus 2nd Paladin Blessing (Prot or Holy fills our 2nd Paladin slot)' },
  { spec: 'Warlock', className: 'Warlock', priority: 'High', status: 'Open', note: '2nd Warlock so we run both Curse of the Elements (+10% all magic) and Curse of Recklessness together' },
  { spec: 'Restoration Shaman', className: 'Shaman', priority: 'High', status: 'Open', note: '4th/5th healer plus Mana Tide Totem (currently missing; both current Shamans are Enhancement)' },
  { spec: 'Marksmanship Hunter', className: 'Hunter', priority: 'Medium', status: 'Open', note: 'Ranged DPS plus fills our missing raid-wide +90 Ranged AP Trueshot Aura' },
  { spec: 'Feral / Balance Druid', className: 'Druid', priority: 'Closed', status: 'Covered', note: '3% raid-wide crit aura (Leader of the Pack) and Druid slots are covered (5/3) - friendly Druids are always welcome to chat' },
];

export const GUILD_GUIDELINES = {
  title: 'Guild Expectations & Loot Guidelines (Recruit 1-Pager)',
  welcome: 'Welcome to Suppressed! We are a team-first progression guild built on zero drama, clear prep, and transparent tools that help everyone improve together. Whether you are trialing or a seasoned raider, this 1-pager shows exactly how we prep, communicate, handle loot, and support each other - whisper any mentor below and we will help you settle in.',
  contacts: [
    {
      roleTitle: 'Guild Master & Recruiting',
      roleBadge: 'GM',
      icon: 'inv_crown_01',
      players: [],
      fallbackText: 'GM (Discord: mc757) - whisper in Discord for invites & roster questions',
    },
    {
      roleTitle: 'Officer & Raid Analysis',
      roleBadge: 'Officer',
      icon: 'ability_druid_catform',
      players: [
        { name: 'Aoe Ceo', className: 'Druid', note: 'Officer / Raid Analyst & Logs - logs, spec and rotation help, raid comp and 10-man splits' },
      ],
      fallbackText: 'Whisper Aoe Ceo in-game or Discord for log reviews and raid planning help',
    },
    {
      roleTitle: 'Tank & Melee Mentors',
      roleBadge: 'Mentors',
      icon: 'inv_shield_06',
      players: [
        { name: 'Cytokine Stormz', className: 'Warrior', note: 'Main Tank - tank positioning, threat and taunt timing' },
        { name: 'Mekree Theking', className: 'Rogue', note: 'Melee & Kicks - interrupts, positioning and melee uptime' },
        { name: 'Lodie Thunderbeard', className: 'Shaman', note: 'Enhancement & Melee - totems, melee rotation and utility' },
      ],
      fallbackText: 'Whisper a tank or melee mentor before raid if a fight mechanic is unclear',
    },
    {
      roleTitle: 'Healer & Caster Mentors',
      roleBadge: 'Mentors',
      icon: 'spell_holy_flashheal',
      players: [
        { name: 'Whiteboi Dru', className: 'Druid', note: 'Healing Core - healing assignments and mana planning' },
        { name: 'Thickee Mouse', className: 'Priest', note: 'Healing Core - healing assignments and encounter coverage' },
        { name: 'Tatertot Surprise', className: 'Mage', note: 'Ranged Caster - caster rotation, mana and positioning tips' },
        { name: 'Cloud Bane', className: 'Warlock', note: 'Affliction & Curses - curses, dots and caster utility' },
      ],
      fallbackText: 'Whisper a healer or caster mentor for assignments and rotation help',
    },
  ],
  quickLinks: [
    { label: 'Enchants Floor', route: '/enchants', icon: 'inv_enchant_formulagood_01', sub: 'Best enchants per slot' },
    { label: 'Roster & Talents', route: '/roster', icon: 'ability_marksmanship', sub: 'Specs and talent builds' },
    { label: 'Loot Council', route: '/loot', icon: 'inv_misc_coin_02', sub: 'Transparent loot scoring' },
    { label: 'Raid Analysis', route: '/raids/analysis', icon: 'ability_dualwield', sub: 'Per-fight tips and logs' },
    { label: 'Hyjal Boss Guide', route: '/raids/hyjal', icon: 'inv_shield_06', sub: 'Boss mechanics and prep' },
  ],
  sections: [
    {
      id: 'raid-prep-enchants',
      title: 'Raid Prep, Enchants & Consumables',
      summary: 'Arrive ready so the first pull starts on time, fully buffed, and strong.',
      points: [
        'Arrive 15 minutes early with your best available gear fitted and ready before raid time',
        'Enchant your core slots using the Enchants Floor at /enchants and double-check your enchants before the pull',
        'Bring the flask or elixir for your spec, plus your own buff food, health and mana potions, and bandages',
        'Carry repair gold so a quick town trip never stalls the raid, and run a fast self gear-check before invites',
        'Not sure what to buy first? Whisper Aoe Ceo any time for friendly, budget-aware enchant help',
      ],
    },
    {
      id: 'spec-talent-rotation',
      title: 'Specs, Talents & Log Reviews',
      summary: 'Play a practiced PvE spec, review your logs, and ask early - help is friendly and private.',
      points: [
        'Play a practiced PvE raid spec checked on /roster so your talents match the job you are filling',
        'Review per-fight tips on /raids/analysis before raid night to know your priorities on each boss',
        'Whisper Aoe Ceo or your role mentor anytime for friendly 1-on-1 help with specs, rotations, and log reviews',
        'Let the raid lead know early if a fight needs a helpful off-spec swap instead of forcing a poor fit',
        'Bring log questions after raid with the fight and pull noted - a short review beats guessing all week',
      ],
    },
    {
      id: 'mechanics-comms-addons',
      title: 'Mechanics, Voice & Addons',
      summary: 'Mechanics always beat parse chasing - clean execution is how the whole raid progresses.',
      points: [
        'Mechanics always beat parse chasing: a clean mechanic saves the whole raid and builds real progress',
        'Keep Discord voice clear during pulls, listen for callouts, and step out of danger quickly',
        'Bring boss timers and a threat meter, and follow dispel and interrupt calls like Kathris Malady and Shrouding Bolt',
        'If a mechanic is unclear, ask a mentor before the pull or whisper Cytokine Stormz, Mekree Theking, or your healer mentor',
        'Keep chat encouraging and focused; we win together and learn together, one clean pull at a time',
      ],
    },
    {
      id: 'loot-dispute-process',
      title: 'Loot Council & Respectful Dispute Process',
      summary: 'Transparent scoring, upgrades where they help most, and calm answers after raid - never mid-pull drama.',
      points: [
        'Loot uses transparent point scoring on /loot, so every raider can see how drops are decided',
        'Upgrades go where they help the raid clear bosses fastest, which lifts the whole team over time',
        'Zero mid-raid loot drama: keep focus on the pull, and we resolve loot questions calmly after raid',
        'Whisper Aoe Ceo (Officer) or the GM (Discord: mc757) after raid for a calm, private review of any drop',
        'Share your upgrade needs honestly before raid so the council can plan fairly for trials and raiders alike',
      ],
    },
    {
      id: 'attendance-team-first',
      title: 'Attendance, Splits & Team-First Culture',
      summary: 'Post absences early so coverage is set, and flex off-specs or alts to keep both raid formats running.',
      points: [
        'Post absences early in Discord so tanks and healers are covered before raid night, not at invite time',
        'Flexible off-specs and alts help us run both the 20-man Hyjal raid and 2x 10-man Barrow Deeps groups smoothly',
        'Show up ready, help newer teammates learn fights, and celebrate milestones together as a team',
        'If you will be late, message the raid lead early so groups and buff coverage can be adjusted calmly',
        'Team-first means sharing consumable tips, voice callouts, and prep notes freely with the whole raid',
      ],
    },
    {
      id: 'week-1-2-mindset',
      title: 'Trial Period & Week 1-2 Progression Mindset',
      summary: 'Weeks 1-2 are for learning mechanics and building synergy - steady prep and attitude earn Raider rank.',
      points: [
        'Weeks 1-2 are for learning mechanics and building synergy while everyone finds our rhythm together',
        'We look for steady prep, good attitude, and showing up ready - attitude matters as much as gear',
        'Trials earn full Raider rank through consistency: prepared, punctual, and coachable raiding week after week',
        'Patience and good humor go a long way while everyone learns the fights; questions are always welcome',
        'Celebrate every milestone together - steady, team-first progress is the goal from the very first pull',
      ],
    },
    {
      id: 'who-to-whisper',
      title: 'Who to Whisper & Helpful Contacts',
      summary: 'A concise guide to the right mentor for every question - friendly 1-on-1 help, any week.',
      points: [
        'Whisper Aoe Ceo for logs, enchants, rotations, raid comp, and 10-man split questions',
        'Whisper Cytokine Stormz for tank positioning, threat, and taunt timing help',
        'Whisper Whiteboi Dru or Thickee Mouse for healing assignments and encounter coverage',
        'Whisper Mekree Theking or Lodie Thunderbeard for melee positioning, kicks, and rotation tips',
        'Whisper Tatertot Surprise or Cloud Bane for caster rotations, curses, and positioning tips',
      ],
    },
  ],
};

function statusFor(count, ideal) {
  if (count === ideal) return 'AT_TARGET';
  return count < ideal ? 'BELOW_TARGET' : 'ABOVE_TARGET';
}

function buildRoleBreakdown(players) {
  const breakdown = {};
  for (const role of Object.keys(IDEAL_20MAN_COMP.roles)) {
    breakdown[role] = { ...IDEAL_20MAN_COMP.roles[role], count: 0, status: 'BELOW_TARGET', players: [] };
  }
  for (const player of players) {
    const role = roleOf(player);
    if (!role || !breakdown[role]) continue;
    breakdown[role].count += 1;
    breakdown[role].players.push(nameOf(player));
  }
  for (const entry of Object.values(breakdown)) entry.status = statusFor(entry.count, entry.ideal);
  return breakdown;
}

function buildClassBreakdown(players) {
  const breakdown = {};
  for (const [cls, target] of Object.entries(IDEAL_20MAN_COMP.classes)) {
    breakdown[cls] = { ...target, count: 0, status: 'BELOW_TARGET', players: [] };
  }
  for (const player of players) {
    const cls = classOf(player);
    if (!breakdown[cls]) breakdown[cls] = { min: 0, ideal: 0, max: null, count: 0, status: 'BELOW_TARGET', players: [] };
    breakdown[cls].count += 1;
    breakdown[cls].players.push(nameOf(player));
  }
  for (const entry of Object.values(breakdown)) entry.status = statusFor(entry.count, entry.ideal);
  return breakdown;
}

function buildBuffCoverage(players) {
  const items = RAID_BUFF_DEFINITIONS.map((def) => {
    const providers = players.filter(def.providers).map(nameOf);
    const status = providers.length === 0 ? 'MISSING' : providers.length === 1 ? 'THIN' : 'COVERED';
    return { ...def, status, providers };
  });
  const coveredCount = items.filter((item) => item.status !== 'MISSING').length;
  const thinCount = items.filter((item) => item.status === 'THIN').length;
  const fullCount = items.filter((item) => item.status === 'COVERED').length;
  const coveragePct = items.length ? Math.round((coveredCount / items.length) * 1000) / 10 : 0;
  return { coveredCount, fullCount, thinCount, missingCount: items.length - coveredCount, totalCount: items.length, coveragePct, items };
}

function buildTenManSplit(roleBreakdown) {
  const tanks = roleBreakdown.Tank.count;
  const healers = roleBreakdown.Healer.count;
  const dps = roleBreakdown['Melee DPS'].count + roleBreakdown['Ranged DPS'].count;
  const totalRaiders = tanks + healers + dps;
  const neededRaiders = 20;
  const shortfalls = [];
  if (totalRaiders < neededRaiders) shortfalls.push(`Headcount (${totalRaiders}/${neededRaiders})`);
  if (tanks < 4) shortfalls.push(`Tanks (${tanks}/4)`);
  if (healers < 4) shortfalls.push(`Healers (${healers}/4)`);
  if (dps < 12) shortfalls.push(`DPS (${dps}/12)`);
  const readyForTwoGroups = totalRaiders >= 20 && tanks >= 4 && healers >= 4 && dps >= 12;
  const bottleneck = shortfalls.length ? shortfalls.join(' · ') : 'None';
  return { tanks, healers, dps, totalRaiders, neededRaiders, readyForTwoGroups, shortfalls, bottleneck };
}

export function computeRaidCompAnalysis(auditedPlayers) {
  const players = Array.isArray(auditedPlayers) ? auditedPlayers.filter(Boolean) : [];
  const roleBreakdown = buildRoleBreakdown(players);
  return {
    totalPlayers: players.length,
    roleBreakdown,
    classBreakdown: buildClassBreakdown(players),
    buffCoverage: buildBuffCoverage(players),
    tenManSplit: buildTenManSplit(roleBreakdown),
    recruitment: RECRUITMENT_PRIORITIES,
    guidelines: GUILD_GUIDELINES,
  };
}
