import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const TALENTS_BASE = 'https://talentsforever.com/raids';
const WOWHEAD_TOOLTIP_API = 'https://nether.wowhead.com/tooltip/item';
const WOWHEAD_ITEM_URL = 'https://www.wowhead.com/forever/item=';
const CONCURRENCY = 4;
const STAGGER_MS = 80;

export const ALLOWLIST_LOW_ILVL = new Set([16665]);

export const RAIDS = [
  {
    id: 'hyjal-summit', name: 'Hyjal Summit', size: 20,
    bosses: [
      { id: 'bandalar', order: 1, name: 'Bandalar, Summit Guardian', slug: 'bandalar', wing: 'Gatekeeper' },
      { id: 'old-gloomlurker', order: 2, name: 'Old Gloomlurker', slug: 'old-gloomlurker', wing: 'North: Undergrove' },
      { id: 'gharalis', order: 3, name: 'Gharalis the Abyssal', slug: 'gharalis-the-abyssal', wing: 'North: Undergrove' },
      { id: 'kathris', order: 4, name: 'Kathris the Haunted', slug: 'kathris-the-haunted', wing: 'North: Undergrove' },
      { id: 'ancient-of-decay', order: 5, name: 'Ancient of Decay', slug: 'ancient-of-decay', wing: 'East: Labyrinth' },
      { id: 'time-lost-battalion', order: 6, name: 'Time-Lost Battalion', slug: 'time-lost-battalion', wing: 'East: Labyrinth' },
      { id: 'sylvestris', order: 7, name: 'Sylvestris Dusksong', slug: 'sylvestris-dusksong', wing: 'East: Labyrinth' },
      { id: 'anara', order: 8, name: 'Anara Chillwind', slug: 'anara-chillwind', wing: 'South: Peaks' },
      { id: 'elder-minderel', order: 9, name: 'Elder Minderel', slug: 'elder-minderel', wing: 'South: Peaks' },
      { id: 'tracker-stillwind', order: 10, name: 'Tracker Stillwind', slug: 'tracker-stillwind', wing: 'South: Peaks' },
      { id: 'council-of-thorns', order: 11, name: 'Council of Thorns', slug: 'council-of-thorns', wing: 'Finale' },
      { id: 'nythus', order: 12, name: 'Nythus the Dreambound', slug: 'nythus-the-dreambound', wing: 'Finale' },
      { id: 'the-wild-king', order: 13, name: 'The Wild King (Valdrus Blackthorne)', slug: 'the-wild-king', wing: 'Finale' },
    ],
  },
  {
    id: 'barrow-deeps', name: 'Barrow Deeps', size: 10,
    bosses: [
      { id: 'chillhowl', order: 1, name: 'Chillhowl', slug: 'chillhowl', wing: 'Entrance' },
      { id: 'elder-tangleclaw', order: 2, name: 'Elder Tangleclaw', slug: 'elder-tangleclaw', wing: 'Grove' },
      { id: 'khalith-the-dreadspinner', order: 3, name: 'Khalith the Dreadspinner', slug: 'khalith-the-dreadspinner', wing: 'Webs' },
      { id: 'well-of-sorrow', order: 4, name: 'Well of Sorrow', slug: 'well-of-sorrow', wing: 'Vaults' },
      { id: 'amethrax', order: 5, name: 'Amethrax', slug: 'amethrax', wing: 'Vaults' },
      { id: 'dellynar-songwood', order: 6, name: 'Dellynar Songwood', slug: 'dellynar-songwood', wing: 'Sanctum' },
      { id: 'ravus-and-darlissa', order: 7, name: 'Ravus and Darlissa', slug: 'ravus-and-darlissa', wing: 'Sanctum' },
      { id: 'sonya-darkhallow', order: 8, name: 'Sonya Darkhallow', slug: 'sonya-darkhallow', wing: 'Finale' },
    ],
  },
];

export const CURATED_SUPPLEMENTS = [
  { id: 279028, name: 'Corrupted Pauldrons of the Warden', raidId: 'hyjal-summit', bossId: 'kathris' },
  { id: 279029, name: 'Corrupted Pauldrons of the Sentinel', raidId: 'hyjal-summit', bossId: 'kathris' },
  { id: 278930, name: 'Stillwater Striders', raidId: 'barrow-deeps', bossId: 'well-of-sorrow' },
  { id: 278936, name: 'Mask of the Dreadmother', raidId: 'barrow-deeps', bossId: 'khalith-the-dreadspinner' },
];

const QUALITY_NAMES = { 0: 'POOR', 1: 'COMMON', 2: 'UNCOMMON', 3: 'RARE', 4: 'EPIC', 5: 'LEGENDARY', 6: 'ARTIFACT' };
const SLOT_MAP = {
  Head: 'HEAD', Neck: 'NECK', Shoulder: 'SHOULDER', Back: 'BACK', Chest: 'CHEST', Wrist: 'WRIST',
  Hands: 'HANDS', Waist: 'WAIST', Legs: 'LEGS', Feet: 'FEET', Finger: 'FINGER', Trinket: 'TRINKET',
  'Main Hand': 'MAIN_HAND', 'One-Hand': 'ONE_HAND', 'Two-Hand': 'TWO_HAND',
  'Held In Off-hand': 'OFF_HAND', Ranged: 'RANGED', Thrown: 'RANGED', Relic: 'RANGED',
};
const DEFAULT_SUBCLASS_BY_SLOT = { BACK: 'Cloak', FINGER: 'Ring', NECK: 'Neck', TRINKET: 'Trinket', OFF_HAND: 'Held In Off-hand' };
const BASE_STAT_PATTERNS = [
  ['stamina', /^[+-]?(\d+)\s+Stamina$/i], ['intellect', /^[+-]?(\d+)\s+Intellect$/i],
  ['spirit', /^[+-]?(\d+)\s+Spirit$/i], ['strength', /^[+-]?(\d+)\s+Strength$/i],
  ['agility', /^[+-]?(\d+)\s+Agility$/i], ['fireRes', /^[+-]?(\d+)\s+Fire Resistance$/i],
  ['natureRes', /^[+-]?(\d+)\s+Nature Resistance$/i], ['shadowRes', /^[+-]?(\d+)\s+Shadow Resistance$/i],
  ['frostRes', /^[+-]?(\d+)\s+Frost Resistance$/i], ['arcaneRes', /^[+-]?(\d+)\s+Arcane Resistance$/i],
];
const EQUIP_STAT_RULES = [
  { re: /^Equip:\s*Increases damage and healing done by magical spells and effects by up to (\d+)\.?$/i, apply: (s, m) => { const v = Number(m[1]); s.spellPower += v; s.healingPower += v; } },
  { re: /^Equip:\s*Increases healing done by up to (\d+) and damage done by up to (\d+) for all magical spells and effects\.?$/i, apply: (s, m) => { s.healingPower += Number(m[1]); s.spellPower += Number(m[2]); } },
  { re: /^Equip:\s*Increases healing done by up to (\d+)\.?$/i, apply: (s, m) => { s.healingPower += Number(m[1]); } },
  { re: /^Equip:\s*Increases damage done by (?:all )?magical spells and effects by up to (\d+)\.?$/i, apply: (s, m) => { s.spellPower += Number(m[1]); } },
  { re: /^Equip:\s*\+(\d+)\s+Attack Power\.?$/i, apply: (s, m) => { s.attackPower += Number(m[1]); } },
  { re: /^Equip:\s*Improves your chance to hit with spells by (\d+(?:\.\d+)?)%\.?$/i, apply: (s, m) => { s.spellHitPct = round2(s.spellHitPct + Number(m[1])); } },
  { re: /^Equip:\s*Improves your chance to hit by (\d+(?:\.\d+)?)%\.?$/i, apply: (s, m) => { s.hitPct = round2(s.hitPct + Number(m[1])); } },
  { re: /^Equip:\s*Improves your chance to get a critical strike with spells by (\d+(?:\.\d+)?)%\.?$/i, apply: (s, m) => { s.spellCritPct = round2(s.spellCritPct + Number(m[1])); } },
  { re: /^Equip:\s*Improves your chance to get a critical strike by (\d+(?:\.\d+)?)%\.?$/i, apply: (s, m) => { s.critPct = round2(s.critPct + Number(m[1])); } },
  { re: /^Equip:\s*Increased Defense \+(\d+)\.?$/i, apply: (s, m) => { s.defense += Number(m[1]); } },
  { re: /^(?:Equip:\s*)?Restores \+?(\d+)\s+mana per 5 sec\.?$/i, apply: (s, m) => { s.mp5 += Number(m[1]); } },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const round2 = (n) => Math.round(n * 100) / 100;

function emptyStats() {
  return {
    stamina: 0, intellect: 0, spirit: 0, strength: 0, agility: 0, spellPower: 0, healingPower: 0,
    attackPower: 0, hitPct: 0, spellHitPct: 0, critPct: 0, spellCritPct: 0, defense: 0, mp5: 0,
    fireRes: 0, natureRes: 0, shadowRes: 0, frostRes: 0, arcaneRes: 0,
  };
}

function decodeHtmlEntities(str) {
  return str.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');
}

function htmlToLines(html) {
  const broken = String(html || '').replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<br\s*\/?>|<\/tr>|<\/div>|<\/td>|<\/p>/gi, '\n').replace(/<[^>]+>/g, '');
  return decodeHtmlEntities(broken).split(/\n+/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

function normalizeSlotAndSubclass(html) {
  const m = String(html || '').match(/<table[^>]*><tr><td>([^<]+)<\/td>(?:<th>.*?<span[^>]*>([^<]*)<\/span>.*?<\/th>)?<\/tr><\/table>/i);
  if (!m) return { slot: null, itemSubclass: null };
  const rawSlot = m[1].trim();
  const rawSub = (m[2] || '').trim();
  const slot = rawSlot === 'Off Hand' ? (rawSub === 'Shield' ? 'SHIELD' : 'OFF_HAND') : SLOT_MAP[rawSlot] || null;
  return { slot, itemSubclass: rawSub || DEFAULT_SUBCLASS_BY_SLOT[slot] || null };
}

function parseClasses(html) {
  const m = String(html || '').match(/<div class="wowhead-tooltip-item-classes">Classes:\s*([\s\S]*?)<\/div>/i);
  if (!m) return null;
  const list = m[1].replace(/<[^>]+>/g, '').trim().split(',').map((c) => c.trim()).filter(Boolean);
  return list.length > 0 ? list : null;
}

function applyAllResist(stats, amount) {
  stats.fireRes += amount; stats.natureRes += amount; stats.shadowRes += amount;
  stats.frostRes += amount; stats.arcaneRes += amount;
}

function parseStatLines(lines) {
  const stats = emptyStats();
  const equipEffects = [];
  for (const line of lines) {
    const allRes = line.match(/^[+-]?(\d+)\s+All Resistances$/i);
    if (allRes) { applyAllResist(stats, Number(allRes[1])); continue; }
    const baseMatch = BASE_STAT_PATTERNS.find(([, re]) => re.test(line));
    if (baseMatch) { stats[baseMatch[0]] += Number(line.match(baseMatch[1])[1]); continue; }
    if (/^(Equip:|Use:|Chance on hit:|Restores\s)/i.test(line)) {
      equipEffects.push(line);
      for (const rule of EQUIP_STAT_RULES) { const mm = line.match(rule.re); if (mm) rule.apply(stats, mm); }
    }
  }
  return { stats, equipEffects };
}

function capturedNumber(match, fallback = null) {
  return match ? Number(match[1]) : fallback;
}

function parseTooltipNumbers(html) {
  return {
    ilvl: capturedNumber(html.match(/<!--ilvl-->(\d+)/)),
    armor: capturedNumber(html.match(/<!--amr-->(\d+)\s+Armor/i), 0),
    weaponSpeed: capturedNumber(html.match(/Speed\s*<!--spd-->(\d+(?:\.\d+)?)/i)),
    weaponDps: capturedNumber(html.match(/<!--dps-->\((\d+(?:\.\d+)?)\s+damage per second\)/i)),
  };
}

function tooltipQuality(tooltipJson, meta) {
  return QUALITY_NAMES[tooltipJson?.quality] || meta.fallbackQuality || meta.quality || null;
}

function tooltipDisplayName(tooltipJson, meta) {
  return tooltipJson?.name || meta.name;
}

function tooltipIcon(tooltipJson, meta) {
  return tooltipJson?.icon || meta.icon || null;
}

export function parseTooltipItem(tooltipJson, meta) {
  const html = tooltipJson?.tooltip || '';
  const numbers = parseTooltipNumbers(html);
  const { slot, itemSubclass } = normalizeSlotAndSubclass(html);
  const { stats, equipEffects } = parseStatLines(htmlToLines(html));
  return {
    id: meta.id, name: tooltipDisplayName(tooltipJson, meta), sourceName: meta.name || null,
    raidId: meta.raidId, bossId: meta.bossId, bossName: meta.bossName, wing: meta.wing,
    bossOrder: meta.bossOrder ?? null, isBest: Boolean(meta.isBest), badge: meta.badge || null,
    quality: tooltipQuality(tooltipJson, meta),
    ilvl: numbers.ilvl, icon: tooltipIcon(tooltipJson, meta),
    slot, itemSubclass, weaponDps: numbers.weaponDps,
    weaponSpeed: numbers.weaponSpeed, armor: numbers.armor,
    classes: parseClasses(html), ...stats, equipEffects,
    wowheadUrl: `${WOWHEAD_ITEM_URL}${meta.id}`,
  };
}

export function badgeFor(ilvl, quality, fallback = null) {
  if (ilvl !== null && ilvl !== undefined && ilvl >= 75) return `ilvl ${ilvl} CHASE`;
  if (ilvl !== null && ilvl !== undefined) return `ilvl ${ilvl} ${quality || ''}`.trim();
  return quality || fallback;
}

function isLowIlvlNoise(item) {
  return item.ilvl !== null && item.ilvl < 65 && !ALLOWLIST_LOW_ILVL.has(Number(item.id));
}

async function fetchJson(url, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'suppressed-guild/2.0', Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
      if (res.status === 429 && attempt < retries) { await sleep(1500 * (attempt + 1)); continue; }
      if (!res.ok) return { ok: false, status: res.status, data: null };
      return { ok: true, status: res.status, data: await res.json() };
    } catch (err) {
      if (attempt === retries) return { ok: false, status: 0, error: err.message, data: null };
      await sleep(750 * (attempt + 1));
    }
  }
  return { ok: false, status: 0, data: null };
}

async function fetchText(url, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'suppressed-guild/2.0', Accept: 'text/html' }, signal: AbortSignal.timeout(15000) });
      if (res.status === 429 && attempt < retries) { await sleep(1500 * (attempt + 1)); continue; }
      if (!res.ok) return { ok: false, status: res.status, text: null };
      return { ok: true, status: res.status, text: await res.text() };
    } catch (err) {
      if (attempt === retries) return { ok: false, status: 0, error: err.message, text: null };
      await sleep(750 * (attempt + 1));
    }
  }
  return { ok: false, status: 0, text: null };
}

function stripTags(html) {
  return decodeHtmlEntities(String(html || '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
}

function entryFromMatch(match, raid, boss) {
  const block = match[2];
  const nameM = block.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i);
  const iconM = block.match(/\/assets\/icons\/([^"'\s]+?)\./);
  const openTag = match[0].slice(0, match[0].indexOf('>') + 1);
  return {
    id: Number(match[1]), name: nameM ? stripTags(nameM[1]) : '', icon: iconM ? iconM[1] : null,
    isBest: openTag.includes('bdbest'), raidId: raid.id, bossId: boss.id, bossName: boss.name,
    wing: boss.wing, bossOrder: boss.order,
  };
}

export function parseBossPage(html, raid, boss) {
  const entries = [];
  const re = /<li[^>]*\bdata-t="(\d+)"[^>]*>([\s\S]*?)<\/li>/gi;
  let match = re.exec(String(html || ''));
  while (match !== null) { entries.push(entryFromMatch(match, raid, boss)); match = re.exec(String(html || '')); }
  return entries.filter((e) => e.name);
}

function bossLookup() {
  const map = new Map();
  for (const raid of RAIDS) for (const boss of raid.bosses) map.set(`${raid.id}/${boss.id}`, { raid, boss });
  return map;
}

function supplementMention(sup, lookup) {
  const found = lookup.get(`${sup.raidId}/${sup.bossId}`);
  if (!found) return null;
  return {
    id: sup.id, name: sup.name, icon: null, isBest: false, raidId: sup.raidId, bossId: sup.bossId,
    bossName: found.boss.name, wing: found.boss.wing, bossOrder: found.boss.order,
  };
}

function dedupeMentions(mentions) {
  const seen = new Set();
  const unique = [];
  for (const mention of mentions) {
    const key = Number(mention.id);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(mention);
  }
  return { unique, seen };
}

async function collectMentions() {
  const mentions = [];
  const unresolved = [];
  for (const raid of RAIDS) {
    for (const boss of raid.bosses) {
      const url = `${TALENTS_BASE}/${raid.id}/${boss.slug}`;
      const res = await fetchText(url);
      if (!res.ok || !res.text) {
        unresolved.push({ id: null, name: null, raidId: raid.id, bossId: boss.id, bossName: boss.name, wing: boss.wing, reason: `TalentsForever page HTTP ${res.status}` });
      } else {
        mentions.push(...parseBossPage(res.text, raid, boss));
      }
      await sleep(STAGGER_MS);
    }
  }
  const { unique, seen } = dedupeMentions(mentions);
  const lookup = bossLookup();
  for (const sup of CURATED_SUPPLEMENTS) {
    if (seen.has(Number(sup.id))) continue;
    const mention = supplementMention(sup, lookup);
    if (mention) unique.push(mention);
  }
  return { mentions: unique, unresolved };
}

async function processMention(mention, out) {
  const res = await fetchJson(`${WOWHEAD_TOOLTIP_API}/${mention.id}?dataEnv=16`);
  if (!res.ok || !res.data?.tooltip) {
    out.unresolved.push({ ...mention, reason: `Wowhead tooltip HTTP ${res.status}` });
    return;
  }
  const item = parseTooltipItem(res.data, { ...mention, fallbackQuality: null });
  item.badge = badgeFor(item.ilvl, item.quality, mention.badge || null);
  if (isLowIlvlNoise(item)) {
    out.excludedNoise.push({ ...item, reason: `Excluded low-ilvl noise (ilvl ${item.ilvl} < 65)` });
    return;
  }
  out.items.push(item);
}

async function fetchTooltips(mentions, pageUnresolved) {
  const out = { items: [], excludedNoise: [], unresolved: [...pageUnresolved] };
  let cursor = 0;
  async function worker() {
    while (cursor < mentions.length) {
      const mention = mentions[cursor];
      cursor += 1;
      await sleep(STAGGER_MS);
      await processMention(mention, out);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  return out;
}

async function atomicWrite(targetPath, content) {
  const tmpPath = `${targetPath}.tmp-${process.pid}`;
  await fs.writeFile(tmpPath, content, 'utf8');
  await fs.rename(tmpPath, targetPath);
}

function flatBosses() {
  return RAIDS.flatMap((raid) => raid.bosses.map((boss) => ({ ...boss, raidId: raid.id })));
}

function hyjalPayload(fetchedAt, source, all, hyjalBosses) {
  const items = all.items.filter((i) => i.raidId === 'hyjal-summit');
  const unresolved = all.unresolved.filter((i) => i.raidId === 'hyjal-summit');
  const excludedNoise = all.excludedNoise.filter((i) => i.raidId === 'hyjal-summit');
  return {
    fetchedAt, source, totalBosses: hyjalBosses.length, bosses: hyjalBosses,
    totalMentions: items.length + unresolved.length + excludedNoise.length,
    resolvedCount: items.length, unresolvedCount: unresolved.length,
    unresolved, excludedNoise, items,
  };
}

async function main() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const { mentions, unresolved: pageUnresolved } = await collectMentions();
  console.log(`=== Fetching Wowhead Forever tooltips for ${mentions.length} drops across ${RAIDS.length} raids ===`);
  const all = await fetchTooltips(mentions, pageUnresolved);
  const fetchedAt = new Date().toISOString();
  const source = `${TALENTS_BASE}/<raidId>/<bossSlug> + ${WOWHEAD_TOOLTIP_API}/<id>?dataEnv=16`;
  const payload = {
    fetchedAt, source, raids: RAIDS, bosses: flatBosses(), totalDrops: all.items.length,
    excludedNoise: all.excludedNoise, unresolved: all.unresolved, items: all.items,
  };
  await atomicWrite(path.join(DATA_DIR, 'raid-loot-raw.json'), JSON.stringify(payload, null, 2));
  const hyjalBosses = flatBosses().filter((b) => b.raidId === 'hyjal-summit');
  await atomicWrite(path.join(DATA_DIR, 'hyjal-loot-raw.json'), JSON.stringify(hyjalPayload(fetchedAt, source, all, hyjalBosses), null, 2));
  console.log(`DONE: ${all.items.length} drops, ${all.excludedNoise.length} excluded noise, ${all.unresolved.length} unresolved`);
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  main().catch((err) => { console.error(err); process.exit(1); });
}

