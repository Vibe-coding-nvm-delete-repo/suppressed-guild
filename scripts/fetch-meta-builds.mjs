import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = 'https://talentsforever.com';
const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_PATH = path.join(ROOT_DIR, 'public', 'data', 'meta-builds.json');
const CLASSES = ['warrior', 'paladin', 'hunter', 'rogue', 'priest', 'shaman', 'mage', 'warlock', 'druid'];
const CLASS_TREES = {
  warrior: ['Arms', 'Fury', 'Protection'], paladin: ['Holy', 'Protection', 'Retribution'], hunter: ['Beast Mastery', 'Marksmanship', 'Survival'],
  rogue: ['Assassination', 'Combat', 'Subtlety'], priest: ['Discipline', 'Holy', 'Shadow Magic'], shaman: ['Elemental Combat', 'Enhancement', 'Restoration'],
  mage: ['Arcane', 'Fire', 'Frost'], warlock: ['Affliction', 'Demonology', 'Destruction'], druid: ['Balance', 'Feral Combat', 'Restoration'],
};
const EXPECTED_KEYS = {
  warrior: ['warrior:arms', 'warrior:fury', 'warrior:protection'],
  paladin: ['paladin:holy', 'paladin:protection', 'paladin:retribution'],
  hunter: ['hunter:beast-mastery', 'hunter:marksmanship', 'hunter:survival'],
  rogue: ['rogue:assassination', 'rogue:combat', 'rogue:subtlety'],
  priest: ['priest:discipline', 'priest:holy', 'priest:shadow'],
  shaman: ['shaman:elemental', 'shaman:enhancement', 'shaman:restoration'],
  mage: ['mage:arcane', 'mage:fire', 'mage:frost'],
  warlock: ['warlock:affliction', 'warlock:demonology', 'warlock:destruction'],
  druid: ['druid:balance', 'druid:feral-dps', 'druid:feral-tank', 'druid:restoration'],
};
const SLUG_ALIASES = {
  beastmastery: 'beast-mastery', bm: 'beast-mastery', mm: 'marksmanship', surv: 'survival',
  shadowmagic: 'shadow', disc: 'discipline', resto: 'restoration', prot: 'protection',
  ret: 'retribution', enh: 'enhancement', ele: 'elemental', elementalcombat: 'elemental',
  boomkin: 'balance', affli: 'affliction', demo: 'demonology', destro: 'destruction',
  assa: 'assassination', sub: 'subtlety', guardian: 'feral',
};
const TREE_VARIANTS = {
  'Shadow Magic': ['Shadow Magic', 'Shadow'],
  'Elemental Combat': ['Elemental Combat', 'Elemental'],
  'Feral Combat': ['Feral Combat', 'Feral'],
};
const PRIMARY_TREE_OVERRIDES = {
  'priest:shadow': 'Shadow Magic', 'shaman:elemental': 'Elemental Combat',
  'druid:feral-tank': 'Feral Combat', 'druid:feral-dps': 'Feral Combat',
};
const R = (opener, priority, cooldowns, notes) => ({ opener, priority, cooldowns, notes });
const ROTATIONS = {
  'warrior:arms': R(['Battle Shout', 'Charge', 'Mortal Strike'], ['Mortal Strike on cooldown', 'Overpower when it procs', 'Whirlwind', 'Heroic Strike when rage is high'], ['Recklessness', 'Sweeping Strikes'], 'Keep Battle Shout up and use Overpower immediately when it procs.'),
  'warrior:fury': R(['Battle Shout', 'Charge', 'Bloodthirst'], ['Bloodthirst on cooldown', 'Whirlwind on cooldown', 'Heroic Strike when rage is high'], ['Death Wish', 'Recklessness'], 'Bloodthirst first, then Whirlwind; bank rage for cooldowns.'),
  'warrior:protection': R(['Charge', 'Shield Slam', 'Revenge'], ['Shield Slam on cooldown', 'Revenge when it procs', 'Sunder Armor to stack', 'Concussion Blow'], ['Shield Wall', 'Last Stand'], 'Tank rotation: Shield Slam leads for threat, keep Sunder stacks up.'),
  'paladin:holy': R(['Seal of Wisdom', 'Judge', 'Blessing of Kings'], ['Holy Light on the tank', 'Flash of Light for fast damage', 'Cleanse harmful effects'], ['Divine Favor', 'Lay on Hands'], 'Healer: judge for mana, keep the tank healed, cleanse debuffs.'),
  'paladin:protection': R(['Consecration', 'Seal of Righteousness', 'Judge'], ['Consecration on cooldown', 'Holy Shield', 'Judge Seal of Righteousness on cooldown', 'Exorcism'], ['Divine Protection', 'Holy Shield'], 'Build threat with Consecration and judged Righteousness seals.'),
  'paladin:retribution': R(['Seal of Command', 'Judge', 'Crusader Strike'], ['Crusader Strike on cooldown', 'Judge Seal of Command on cooldown', 'Consecration'], ['Avenging Wrath'], 'Judge Command for burst, reapply the seal, Crusader Strike is top priority.'),
  'hunter:beast-mastery': R(["Hunter's Mark", 'Kill Command', 'Bestial Wrath'], ['Kill Command on cooldown', 'Steady Shot to fill', 'Arcane Shot when mana allows'], ['Bestial Wrath', 'Intimidation'], 'Keep your pet on the target and use Kill Command whenever it is ready.'),
  'hunter:marksmanship': R(["Hunter's Mark", 'Aimed Shot'], ['Aimed Shot on cooldown', 'Multi-Shot on cooldown', 'Arcane Shot', 'Steady Shot to fill'], ['Rapid Fire'], 'Aimed Shot is the priority shot; Steady Shot fills the gaps.'),
  'hunter:survival': R(["Hunter's Mark", 'Serpent Sting'], ['Arcane Shot on cooldown', 'Steady Shot to fill', 'Mongoose Bite in melee range'], ['Wyvern Sting'], 'Keep Serpent Sting up and weave melee abilities when the target is close.'),
  'rogue:combat': R(['Sinister Strike', 'Slice and Dice'], ['Sinister Strike to build combo points', 'Slice and Dice upkeep', 'Eviscerate at 5 combo points', 'Expose Armor if assigned'], ['Adrenaline Rush', 'Blade Flurry'], 'Maintain Slice and Dice and spend combo points at five.'),
  'rogue:assassination': R(['Cheap Shot', 'Mutilate'], ['Mutilate on cooldown', 'Slice and Dice upkeep', 'Envenom or Eviscerate at 5 combo points'], ['Cold Blood'], 'Mutilate is the builder; refresh Slice and Dice before spending points.'),
  'rogue:subtlety': R(['Cheap Shot', 'Hemorrhage'], ['Hemorrhage on cooldown', 'Backstab from behind', 'Slice and Dice upkeep', 'Eviscerate at 5 combo points'], ['Preparation', 'Premeditation'], 'Stay behind the target for Backstab and keep Hemorrhage applied.'),
  'priest:discipline': R(['Prayer of Mending on the pull', 'Power Word: Fortitude'], ['Prayer of Mending', 'Greater Heal on the tank', 'Prayer of Healing on raid damage', 'Power Infusion for a caster'], ['Power Infusion'], 'Healer: Prayer of Mending first, then Greater Heal on the tank.'),
  'priest:holy': R(['Prayer of Mending', 'Greater Heal on the tank'], ['Prayer of Mending on cooldown', 'Greater Heal on the tank', 'Prayer of Healing on raid damage', 'Flash Heal for fast damage'], ['Guardian Spirit', 'Divine Hymn'], 'Healer: raid heals with Prayer of Mending and Prayer of Healing.'),
  'priest:shadow': R(['Shadowform', 'Shadow Word: Pain', 'Mind Blast'], ['Shadow Word: Pain upkeep', 'Mind Blast on cooldown', 'Mind Flay as filler', 'Shadow Word: Death if mana allows'], ['Shadowfiend'], 'Stay in Shadowform, keep Pain up, cast Mind Blast before channelling Mind Flay.'),
  'shaman:elemental': R(['Flame Shock', 'Lightning Bolt'], ['Flame Shock upkeep', 'Lightning Bolt as the main nuke', 'Chain Lightning on multiple targets'], ["Nature's Swiftness", 'Elemental Mastery'], 'Keep Flame Shock up and spam Lightning Bolt.'),
  'shaman:enhancement': R(['Flame Shock', 'Stormstrike'], ['Stormstrike on cooldown', 'Earth Shock', 'Lightning Shield upkeep', 'Chain Lightning with spare mana'], ['Shamanistic Rage', 'Bloodlust'], 'Keep Windfury on the weapon and Stormstrike as top priority.'),
  'shaman:restoration': R(['Earth Shield on the tank', 'Chain Heal'], ['Chain Heal on raid damage', 'Greater Healing Wave on the tank', 'Lesser Healing Wave for fast damage', 'Cleanse debuffs'], ['Mana Tide Totem', "Nature's Swiftness"], 'Healer: Chain Heal the raid, Greater Healing Wave the tank.'),
  'mage:arcane': R(['Arcane Missiles', 'Arcane Blast'], ['Arcane Blast to build stacks', 'Arcane Missiles with the Arcane Blast buff', 'Arcane Explosion on multiple targets'], ['Presence of Mind', 'Arcane Power'], 'Build Arcane Blast stacks, then spend mana-efficient Arcane Missiles.'),
  'mage:fire': R(['Fireball', 'Scorch'], ['Scorch to stack the crit debuff', 'Fireball as the main nuke', 'Pyroblast when it procs instantly'], ['Combustion', 'Presence of Mind'], 'Scorch to stack first, then Fireball spam.'),
  'mage:frost': R(['Frostbolt'], ['Frostbolt as the main nuke', 'Ice Lance when it procs', 'Freeze effects with the water elemental'], ['Cold Snap', 'Ice Block'], 'Frostbolt filler throughout, Ice Lance only on procs.'),
  'warlock:affliction': R(['Curse of Agony', 'Corruption', 'Immolate'], ['Curse of Agony upkeep', 'Corruption upkeep', 'Immolate upkeep', 'Shadow Bolt as filler'], ['Death Coil'], 'Apply every damage-over-time spell first, then Shadow Bolt.'),
  'warlock:demonology': R(['Immolate', 'Corruption', 'Shadow Bolt'], ['Immolate upkeep', 'Corruption upkeep', 'Shadow Bolt as filler', 'Demonic Empowerment for your demon'], ['Demonic Empowerment'], 'Keep dots ticking, Shadow Bolt as filler, empower your demon.'),
  'warlock:destruction': R(['Immolate', 'Conflagrate'], ['Immolate upkeep', 'Conflagrate on cooldown', 'Incinerate or Shadow Bolt as filler', 'Chaos Bolt'], ['Conflagrate'], 'Immolate and Conflagrate first, then filler nukes.'),
  'druid:balance': R(['Moonfire', 'Wrath'], ['Moonfire upkeep', 'Insect Swarm upkeep', 'Starfire or Wrath as the main nuke'], ['Starfall', 'Force of Nature'], 'Keep Moonfire and Insect Swarm up, nuke with Wrath and Starfire.'),
  'druid:feral-dps': R(['Prowl opener', 'Rip setup'], ['Mangle upkeep', 'Shred from behind', 'Rip at 5 combo points', 'Ferocious Bite with excess energy'], ["Tiger's Fury", 'Berserk'], 'Cat form: Mangle upkeep, Rip at five combo points.'),
  'druid:feral-tank': R(['Feral Charge', 'Maul', 'Swipe'], ['Maul on cooldown', 'Mangle upkeep', 'Swipe for multiple targets'], ['Barkskin', 'Survival Instincts', 'Challenging Roar'], 'Bear form: Maul leads for threat, Swipe for groups.'),
  'druid:restoration': R(['Lifebloom on the tank', 'Rejuvenation'], ['Lifebloom on the tank', 'Rejuvenation on the raid', 'Swiftmend on stacked heal-over-time spells', 'Healing Touch for tank spikes'], ['Tranquility', "Nature's Swiftness"], 'Healer: Lifebloom the tank first, then heal-over-time the raid.'),
};
const GENERIC_ROTATION = R(['Main builder on cooldown'], ['Primary spender at full resources', 'Keep your main buff or debuff up'], [], 'Follow your class raid course rotation for this spec.');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchText(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'suppressed-guild-meta/1.0', Accept: 'text/html' },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

function decodeEntities(text) {
  return text.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&apos;', "'").trim();
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function titleWords(text) {
  return text.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function specPartForSlug(slug) {
  const lower = slug.toLowerCase();
  return SLUG_ALIASES[lower] || lower;
}

function keysForSlug(cls, slug) {
  const part = specPartForSlug(slug);
  if (cls === 'druid' && part === 'feral') return ['druid:feral-tank', 'druid:feral-dps'];
  const key = `${cls}:${part}`;
  return EXPECTED_KEYS[cls].includes(key) ? [key] : [];
}

function specSlugsFromClassPage(html, cls) {
  const seen = new Set();
  const slugs = [];
  const re = new RegExp(`href="/${cls}/builds/([a-z0-9-]+)"`, 'g');
  for (const match of html.matchAll(re)) {
    const slug = match[1];
    if (keysForSlug(cls, slug).length > 0 && !seen.has(slug)) {
      seen.add(slug);
      slugs.push(slug);
    }
  }
  return slugs;
}

function firstCalculatorUrl(html, cls) {
  const re = new RegExp(`href="/${cls}/60/([A-Za-z0-9-]+)"`);
  const match = html.match(re);
  return match ? `${BASE}/${cls}/60/${match[1]}` : null;
}

function headingPositions(html, trees) {
  const found = [];
  for (const tree of trees) {
    for (const variant of TREE_VARIANTS[tree] || [tree]) {
      const re = new RegExp(`<h[23][^>]*>(?:<[^>]*>)*\\s*${escapeRegExp(variant)}\\b`, 'gi');
      for (const match of html.matchAll(re)) found.push({ index: match.index, tree });
    }
  }
  return found.sort((a, b) => a.index - b.index);
}

function treeBefore(headings, index) {
  let current = null;
  for (const heading of headings) {
    if (heading.index < index) current = heading.tree;
  }
  return current;
}

function normalizeTalentName(name) {
  return String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function dedupeTalents(talents) {
  const byKey = new Map();
  for (const talent of talents) {
    const key = normalizeTalentName(talent.name);
    if (!key) continue;
    const existing = byKey.get(key);
    if (!existing || talent.rank > existing.rank) byKey.set(key, talent);
  }
  return [...byKey.values()];
}

function parseCalculatorTalents(html, trees) {
  const headings = headingPositions(html, trees);
  const talents = [];
  const re = /aria-label="([^"]+),\s*rank\s+(\d+)\s+of\s+(\d+)"/g;
  for (const match of html.matchAll(re)) {
    const rank = Number(match[2]);
    if (rank > 0) talents.push({ name: decodeEntities(match[1]), rank, maxRank: Number(match[3]), tree: treeBefore(headings, match.index) });
  }
  return dedupeTalents(talents);
}

function groupTalents(talents, trees, primaryTree) {
  return trees.map((name) => {
    const inTree = talents.filter((t) => t.tree === name || (t.tree === null && name === primaryTree));
    return {
      name,
      points: inTree.reduce((sum, t) => sum + t.rank, 0),
      talents: inTree.map(({ name: talentName, rank, maxRank }) => ({ name: talentName, rank, maxRank })),
    };
  });
}

function primaryTreeForKey(key) {
  if (PRIMARY_TREE_OVERRIDES[key]) return PRIMARY_TREE_OVERRIDES[key];
  return titleWords(key.split(':')[1]);
}

function rotationFor(key, cls) {
  return { ...(ROTATIONS[key] || GENERIC_ROTATION), courseUrl: `${BASE}/${cls}/raid/course/rotation` };
}

function buildEntry(cls, key, url, rawTalents) {
  const talents = dedupeTalents(rawTalents);
  const trees = groupTalents(talents, CLASS_TREES[cls], primaryTreeForKey(key));
  return {
    label: `${titleWords(key.split(':')[1])} ${titleWords(cls)}`,
    url,
    className: cls,
    spec: key.split(':')[1],
    split: trees.map((tree) => tree.points).join('/'),
    totalPoints: talents.reduce((sum, t) => sum + t.rank, 0),
    trees,
    talents: talents.map(({ name, rank, maxRank }) => ({ name, rank, maxRank })),
    rotation: rotationFor(key, cls),
  };
}

async function fetchClassBuilds(cls, cache) {
  const classHtml = await fetchText(`${BASE}/${cls}/builds`);
  const entries = {};
  for (const slug of specSlugsFromClassPage(classHtml, cls)) {
    try {
      const specHtml = await fetchText(`${BASE}/${cls}/builds/${slug}`);
      const calcUrl = firstCalculatorUrl(specHtml, cls);
      if (!calcUrl) continue;
      if (!cache.has(calcUrl)) cache.set(calcUrl, parseCalculatorTalents(await fetchText(calcUrl), CLASS_TREES[cls]));
      const talents = cache.get(calcUrl);
      for (const key of keysForSlug(cls, slug)) entries[key] = buildEntry(cls, key, calcUrl, talents);
      await sleep(150);
    } catch (err) {
      console.warn(`WARN ${cls}/${slug}: ${err.message}`);
    }
  }
  return entries;
}

async function atomicWriteJson(targetPath, data) {
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  const tmpPath = `${targetPath}.tmp-${process.pid}`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpPath, targetPath);
}

function orderedBuilds(builds) {
  const ordered = {};
  for (const cls of CLASSES) {
    for (const key of EXPECTED_KEYS[cls]) {
      if (builds[key]) ordered[key] = builds[key];
    }
  }
  return ordered;
}

async function main() {
  const cache = new Map();
  const builds = {};
  for (const cls of CLASSES) {
    try {
      Object.assign(builds, await fetchClassBuilds(cls, cache));
    } catch (err) {
      console.warn(`WARN ${cls}: ${err.message}`);
    }
  }
  const ordered = orderedBuilds(builds);
  const missing = CLASSES.flatMap((cls) => EXPECTED_KEYS[cls]).filter((key) => !ordered[key]);
  await atomicWriteJson(OUT_PATH, { generatedAt: new Date().toISOString(), source: BASE, builds: ordered });
  console.log(`Wrote ${Object.keys(ordered).length} meta builds to public/data/meta-builds.json`);
  if (missing.length > 0) console.warn(`MISSING (${missing.length}): ${missing.join(', ')}`);
  if (Object.keys(ordered).length === 0) throw new Error('No meta builds fetched');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
