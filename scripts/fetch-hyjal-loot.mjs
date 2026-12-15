import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const HYJAL_DATA_DIR = path.join(ROOT_DIR, 'hyjal-src', 'src', 'data');
const DATA_DIR = path.join(ROOT_DIR, 'data');

const ARMORY_ITEMS_API = 'https://forever-armory-api.jack-taylor1809.workers.dev/api/items';
const WOWHEAD_SEARCH_API = 'https://www.wowhead.com/forever/search/suggestions-template';
const WOWHEAD_TOOLTIP_API = 'https://nether.wowhead.com/tooltip/item';
const WOWHEAD_ITEM_URL = 'https://www.wowhead.com/forever/item=';
const STAGGER_MS = 150;

const QUALITY_NAMES = {
  0: 'POOR',
  1: 'COMMON',
  2: 'UNCOMMON',
  3: 'RARE',
  4: 'EPIC',
  5: 'LEGENDARY',
  6: 'ARTIFACT',
};

const SLOT_MAP = {
  Head: 'HEAD',
  Neck: 'NECK',
  Shoulder: 'SHOULDER',
  Back: 'BACK',
  Chest: 'CHEST',
  Wrist: 'WRIST',
  Hands: 'HANDS',
  Waist: 'WAIST',
  Legs: 'LEGS',
  Feet: 'FEET',
  Finger: 'FINGER',
  Trinket: 'TRINKET',
  'Main Hand': 'MAIN_HAND',
  'One-Hand': 'ONE_HAND',
  'Two-Hand': 'TWO_HAND',
  'Held In Off-hand': 'OFF_HAND',
  Ranged: 'RANGED',
  Thrown: 'RANGED',
  Relic: 'RANGED',
};

const DEFAULT_SUBCLASS_BY_SLOT = {
  BACK: 'Cloak',
  FINGER: 'Ring',
  NECK: 'Neck',
  TRINKET: 'Trinket',
  OFF_HAND: 'Held In Off-hand',
};

const BASE_STAT_PATTERNS = [
  ['stamina', /^[+-]?(\d+)\s+Stamina$/i],
  ['intellect', /^[+-]?(\d+)\s+Intellect$/i],
  ['spirit', /^[+-]?(\d+)\s+Spirit$/i],
  ['strength', /^[+-]?(\d+)\s+Strength$/i],
  ['agility', /^[+-]?(\d+)\s+Agility$/i],
  ['fireRes', /^[+-]?(\d+)\s+Fire Resistance$/i],
  ['natureRes', /^[+-]?(\d+)\s+Nature Resistance$/i],
  ['shadowRes', /^[+-]?(\d+)\s+Shadow Resistance$/i],
  ['frostRes', /^[+-]?(\d+)\s+Frost Resistance$/i],
  ['arcaneRes', /^[+-]?(\d+)\s+Arcane Resistance$/i],
];

const EQUIP_STAT_RULES = [
  {
    re: /^Equip:\s*Increases damage and healing done by magical spells and effects by up to (\d+)\.?$/i,
    apply: (s, m) => {
      const v = Number(m[1]);
      s.spellPower += v;
      s.healingPower += v;
    },
  },
  {
    re: /^Equip:\s*Increases healing done by up to (\d+) and damage done by up to (\d+) for all magical spells and effects\.?$/i,
    apply: (s, m) => {
      s.healingPower += Number(m[1]);
      s.spellPower += Number(m[2]);
    },
  },
  {
    re: /^Equip:\s*Increases healing done by up to (\d+)\.?$/i,
    apply: (s, m) => { s.healingPower += Number(m[1]); },
  },
  {
    re: /^Equip:\s*Increases damage done by (?:all )?magical spells and effects by up to (\d+)\.?$/i,
    apply: (s, m) => { s.spellPower += Number(m[1]); },
  },
  {
    re: /^Equip:\s*\+(\d+)\s+Attack Power\.?$/i,
    apply: (s, m) => { s.attackPower += Number(m[1]); },
  },
  {
    re: /^Equip:\s*Improves your chance to hit with spells by (\d+(?:\.\d+)?)%\.?$/i,
    apply: (s, m) => { s.spellHitPct = round2(s.spellHitPct + Number(m[1])); },
  },
  {
    re: /^Equip:\s*Improves your chance to hit by (\d+(?:\.\d+)?)%\.?$/i,
    apply: (s, m) => { s.hitPct = round2(s.hitPct + Number(m[1])); },
  },
  {
    re: /^Equip:\s*Improves your chance to get a critical strike with spells by (\d+(?:\.\d+)?)%\.?$/i,
    apply: (s, m) => { s.spellCritPct = round2(s.spellCritPct + Number(m[1])); },
  },
  {
    re: /^Equip:\s*Improves your chance to get a critical strike by (\d+(?:\.\d+)?)%\.?$/i,
    apply: (s, m) => { s.critPct = round2(s.critPct + Number(m[1])); },
  },
  {
    re: /^Equip:\s*Increased Defense \+(\d+)\.?$/i,
    apply: (s, m) => { s.defense += Number(m[1]); },
  },
  {
    re: /^(?:Equip:\s*)?Restores \+?(\d+)\s+mana per 5 sec\.?$/i,
    apply: (s, m) => { s.mp5 += Number(m[1]); },
  },
];

const STOP_WORDS = new Set(['of', 'the', 'and', 'in', 'to', 'a', 'an']);
const SLOT_WORDS = new Set(['legguards', 'leggings', 'gauntlets', 'pauldrons', 'boots', 'ring', 'signet', 'pants', 'grip', 'token', 'shoulders']);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const round2 = (n) => Math.round(n * 100) / 100;
const cleanMarkup = (s) => String(s || '').replace(/\{[a-z-]+:([^}]+)\}/gi, '$1').trim();

async function fetchJson(url, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'suppressed-guild/2.0', Accept: 'application/json' },
        signal: AbortSignal.timeout(15000),
      });
      if (res.status === 429 && attempt < retries) {
        await sleep(1500 * (attempt + 1));
        continue;
      }
      if (!res.ok) return { ok: false, status: res.status, data: null };
      return { ok: true, status: res.status, data: await res.json() };
    } catch (err) {
      if (attempt === retries) return { ok: false, status: 0, error: err.message, data: null };
      await sleep(750 * (attempt + 1));
    }
  }
  return { ok: false, status: 0, data: null };
}

function tokenizeName(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !STOP_WORDS.has(w));
}

function pickBestCandidate(candidates, targetName) {
  if (!Array.isArray(candidates) || candidates.length === 0) return null;
  const targetLower = targetName.trim().toLowerCase();
  const exact = candidates.find((c) => String(c?.name || '').trim().toLowerCase() === targetLower);
  if (exact) return exact;

  const targetTokens = new Set(tokenizeName(targetName));
  let best = candidates[0];
  let bestScore = -1;
  for (const cand of candidates) {
    const candTokens = tokenizeName(cand?.name);
    const hits = candTokens.filter((t) => targetTokens.has(t)).length;
    const score = hits * 10 - Math.abs(candTokens.length - targetTokens.length);
    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }
  return best;
}

async function resolveItemId(name) {
  const armoryUrl = `${ARMORY_ITEMS_API}?q=${encodeURIComponent(name)}`;
  const res1 = await fetchJson(armoryUrl);
  const items1 = res1.ok ? res1.data?.items : null;
  if (Array.isArray(items1) && items1.length > 0) {
    return { picked: pickBestCandidate(items1, name), via: 'armory-api' };
  }

  const whUrl = `${WOWHEAD_SEARCH_API}?q=${encodeURIComponent(name)}`;
  const res2 = await fetchJson(whUrl);
  const items2 = (res2.ok ? res2.data?.results : [])?.filter((r) => r?.type === 3) || [];
  if (items2.length > 0) {
    return { picked: pickBestCandidate(items2, name), via: 'wowhead-search' };
  }

  const coreTokens = tokenizeName(name).filter((t) => !SLOT_WORDS.has(t));
  if (coreTokens.length >= 2) {
    const tailQuery = coreTokens.slice(-2).join(' ');
    const res3 = await fetchJson(`${ARMORY_ITEMS_API}?q=${encodeURIComponent(tailQuery)}`);
    const items3 = (res3.ok ? res3.data?.items : []) || [];
    const matched = items3.find((it) => {
      const itSet = new Set(tokenizeName(it?.name));
      return coreTokens.every((t) => itSet.has(t));
    });
    if (matched) return { picked: matched, via: 'armory-tail-fallback' };
  }

  return { picked: null, via: null };
}

function emptyStats() {
  return {
    stamina: 0,
    intellect: 0,
    spirit: 0,
    strength: 0,
    agility: 0,
    spellPower: 0,
    healingPower: 0,
    attackPower: 0,
    hitPct: 0,
    spellHitPct: 0,
    critPct: 0,
    spellCritPct: 0,
    defense: 0,
    mp5: 0,
    fireRes: 0,
    natureRes: 0,
    shadowRes: 0,
    frostRes: 0,
    arcaneRes: 0,
  };
}

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function htmlToLines(html) {
  const broken = String(html || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<br\s*\/?>|<\/tr>|<\/div>|<\/td>|<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  return decodeHtmlEntities(broken)
    .split(/\n+/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

function normalizeSlotAndSubclass(html) {
  const m = String(html || '').match(
    /<table[^>]*><tr><td>([^<]+)<\/td>(?:<th>.*?<span[^>]*>([^<]*)<\/span>.*?<\/th>)?<\/tr><\/table>/i
  );
  if (!m) return { slot: null, itemSubclass: null };
  const rawSlot = m[1].trim();
  const rawSub = (m[2] || '').trim();
  const slot = rawSlot === 'Off Hand' ? (rawSub === 'Shield' ? 'SHIELD' : 'OFF_HAND') : SLOT_MAP[rawSlot] || null;
  const itemSubclass = rawSub || DEFAULT_SUBCLASS_BY_SLOT[slot] || null;
  return { slot, itemSubclass };
}

function parseClasses(html) {
  const m = String(html || '').match(/<div class="wowhead-tooltip-item-classes">Classes:\s*([\s\S]*?)<\/div>/i);
  if (!m) return null;
  const text = m[1].replace(/<[^>]+>/g, '').trim();
  const list = text.split(',').map((c) => c.trim()).filter(Boolean);
  return list.length > 0 ? list : null;
}

function applyAllResist(stats, amount) {
  stats.fireRes += amount;
  stats.natureRes += amount;
  stats.shadowRes += amount;
  stats.frostRes += amount;
  stats.arcaneRes += amount;
}

function parseStatLines(lines) {
  const stats = emptyStats();
  const equipEffects = [];

  for (const line of lines) {
    const allRes = line.match(/^[+-]?(\d+)\s+All Resistances$/i);
    if (allRes) {
      applyAllResist(stats, Number(allRes[1]));
      continue;
    }
    const baseMatch = BASE_STAT_PATTERNS.find(([, re]) => re.test(line));
    if (baseMatch) {
      stats[baseMatch[0]] += Number(line.match(baseMatch[1])[1]);
      continue;
    }
    if (/^(Equip:|Use:|Chance on hit:|Restores\s)/i.test(line)) {
      equipEffects.push(line);
      for (const rule of EQUIP_STAT_RULES) {
        const m = line.match(rule.re);
        if (m) rule.apply(stats, m);
      }
    }
  }
  return { stats, equipEffects };
}

function parseTooltipItem(tooltipJson, meta) {
  const html = tooltipJson?.tooltip || '';
  const ilvlM = html.match(/<!--ilvl-->(\d+)/);
  const armorM = html.match(/<!--amr-->(\d+)\s+Armor/i);
  const speedM = html.match(/Speed\s*<!--spd-->(\d+(?:\.\d+)?)/i);
  const dpsM = html.match(/<!--dps-->\((\d+(?:\.\d+)?)\s+damage per second\)/i);
  const { slot, itemSubclass } = normalizeSlotAndSubclass(html);
  const { stats, equipEffects } = parseStatLines(htmlToLines(html));
  const qualityCode = tooltipJson?.quality;

  return {
    id: meta.id,
    name: tooltipJson?.name || meta.name,
    sourceName: meta.sourceName,
    bossId: meta.bossId,
    bossName: meta.bossName,
    wing: meta.wing,
    badge: meta.badge,
    quality: QUALITY_NAMES[qualityCode] || meta.fallbackQuality || null,
    ilvl: ilvlM ? Number(ilvlM[1]) : null,
    icon: tooltipJson?.icon || meta.icon || null,
    slot,
    itemSubclass,
    weaponDps: dpsM ? Number(dpsM[1]) : null,
    weaponSpeed: speedM ? Number(speedM[1]) : null,
    armor: armorM ? Number(armorM[1]) : 0,
    classes: parseClasses(html),
    ...stats,
    equipEffects,
    wowheadUrl: `${WOWHEAD_ITEM_URL}${meta.id}`,
  };
}

async function loadBosses() {
  const entries = await fs.readdir(HYJAL_DATA_DIR);
  const files = entries.filter((f) => f.endsWith('.js') && f !== 'index.js').sort();
  const bosses = [];
  for (const file of files) {
    const mod = await import(pathToFileURL(path.join(HYJAL_DATA_DIR, file)).href);
    const boss = Object.values(mod)[0];
    if (boss?.id) bosses.push(boss);
  }
  return bosses.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
}

function extractPrepRecord(boss) {
  return {
    id: boss.id,
    order: boss.order ?? null,
    name: boss.name,
    wing: boss.wing || null,
    subtitle: boss.subtitle || null,
    wipeRule: boss.wipeRule || null,
    pullRules: (boss.pullRules || []).map(cleanMarkup),
    raidPrep: {
      bullets: (boss.prepLoot?.prep || []).map(cleanMarkup),
      classTags: Array.isArray(boss.prepLoot?.prepClassTags) ? boss.prepLoot.prepClassTags : [],
    },
  };
}

function extractLootMentions(bosses) {
  const mentions = [];
  const seen = new Set();
  for (const boss of bosses) {
    for (const row of boss.prepLoot?.loot || []) {
      for (const m of String(row.text || '').matchAll(/\{epic:([^}]+)\}/g)) {
        const name = m[1].trim();
        if (!name || seen.has(name.toLowerCase())) continue;
        seen.add(name.toLowerCase());
        mentions.push({
          sourceName: name,
          bossId: boss.id,
          bossName: boss.name,
          wing: boss.wing || null,
          badge: row.badge || null,
        });
      }
    }
  }
  return mentions;
}

async function fetchOneDrop(mention, idx, total) {
  const { picked, via } = await resolveItemId(mention.sourceName);
  if (!picked?.id) {
    console.log(`[${idx + 1}/${total}] UNRESOLVED: ${mention.sourceName} (${mention.bossId})`);
    return { ok: false, mention, reason: 'No matching item ID in armory-api or wowhead-search' };
  }

  await sleep(STAGGER_MS);
  const tipRes = await fetchJson(`${WOWHEAD_TOOLTIP_API}/${picked.id}?dataEnv=16`);
  if (!tipRes.ok || !tipRes.data?.tooltip) {
    console.log(`[${idx + 1}/${total}] TOOLTIP_FAIL: ${mention.sourceName} (id=${picked.id})`);
    return { ok: false, mention, reason: `Wowhead tooltip HTTP ${tipRes.status}` };
  }

  const parsed = parseTooltipItem(tipRes.data, {
    id: picked.id,
    name: picked.name,
    fallbackQuality: picked.quality || null,
    ...mention,
  });
  console.log(
    `[${idx + 1}/${total}] OK (${via}): ${parsed.name} [#${parsed.id}] | ${parsed.slot || 'TOKEN'} | ilvl=${parsed.ilvl ?? '-'}`
  );
  return { ok: true, item: parsed };
}

async function atomicWrite(targetPath, content) {
  const tmpPath = `${targetPath}.tmp-${process.pid}`;
  await fs.writeFile(tmpPath, content, 'utf8');
  await fs.rename(tmpPath, targetPath);
}

async function main() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const bosses = await loadBosses();
  const prepPayload = {
    extractedAt: new Date().toISOString(),
    totalBosses: bosses.length,
    bosses: bosses.map(extractPrepRecord),
  };
  await atomicWrite(path.join(DATA_DIR, 'hyjal-prep.json'), JSON.stringify(prepPayload, null, 2));

  const mentions = extractLootMentions(bosses);
  console.log(`=== Fetching live WoW Forever stats for ${mentions.length} Hyjal drops across ${bosses.length} bosses ===`);
  const items = [];
  const unresolved = [];

  for (let i = 0; i < mentions.length; i += 1) {
    const res = await fetchOneDrop(mentions[i], i, mentions.length);
    if (res.ok) items.push(res.item);
    else unresolved.push({ ...res.mention, reason: res.reason });
    if (i + 1 < mentions.length) await sleep(STAGGER_MS);
  }

  const lootPayload = {
    fetchedAt: new Date().toISOString(),
    source: `${WOWHEAD_TOOLTIP_API}/<id>?dataEnv=16`,
    armoryApi: ARMORY_ITEMS_API,
    totalBosses: bosses.length,
    totalMentions: mentions.length,
    resolvedCount: items.length,
    unresolvedCount: unresolved.length,
    unresolved,
    items,
  };
  await atomicWrite(path.join(DATA_DIR, 'hyjal-loot-raw.json'), JSON.stringify(lootPayload, null, 2));
  console.log(`\nDONE: ${items.length}/${mentions.length} resolved, ${unresolved.length} unresolved | hyjal-prep.json: ${bosses.length} bosses`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
