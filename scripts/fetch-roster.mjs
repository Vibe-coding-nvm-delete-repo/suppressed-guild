import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');

const API_BASE = 'https://forever-armory-api.jack-taylor1809.workers.dev';
const SITE_BASE = 'https://foreverarmoury.com';

const ROSTER = [
  { name: 'Tatertot Surprise', logRoles: ['DPS'], logAvg: 52, bandalar: 85, oldGloor: 20 },
  { name: 'Mekree Theking', logRoles: ['DPS'], logAvg: 39, bandalar: 52, oldGloor: 26 },
  { name: 'Lodie Thunderbeard', logRoles: ['DPS'], logAvg: 35, bandalar: 61, oldGloor: 9 },
  { name: 'Cloud Bane', logRoles: ['DPS'], logAvg: 29, bandalar: 36, oldGloor: 22 },
  { name: 'Gerthy Bahkshawts', logRoles: ['DPS'], logAvg: 23, bandalar: 33, oldGloor: 14 },
  { name: 'Zero Focus', logRoles: ['DPS'], logAvg: 23, bandalar: 38, oldGloor: 8 },
  { name: 'Frendzy Zone', logRoles: ['DPS'], logAvg: 22, bandalar: 5, oldGloor: 39 },
  { name: 'Mana Check', logRoles: ['DPS'], logAvg: 21, bandalar: 39, oldGloor: 4 },
  { name: 'Jug Oathbrew', logRoles: ['DPS'], logAvg: 20, bandalar: 32, oldGloor: 8 },
  { name: 'Aoe Ceo', logRoles: ['DPS', 'Tank'], logAvg: 19, tankAvg: 9, bandalar: 19, oldGloor: 9 },
  { name: 'Budds Lightyear', logRoles: ['DPS'], logAvg: 11, bandalar: 19, oldGloor: 3 },
  { name: 'Tiny Smoke', logRoles: ['DPS'], logAvg: 11, bandalar: 14, oldGloor: 9 },
  { name: 'Carlos Mendez', logRoles: ['DPS'], logAvg: 10, bandalar: 12, oldGloor: 8 },
  { name: 'Brother Grippy', logRoles: ['DPS'], logAvg: 9, bandalar: 16, oldGloor: 3 },
  { name: 'Fällën Lëäf', logRoles: ['DPS'], logAvg: 4, bandalar: 6, oldGloor: 2 },
  { name: 'Cytokine Stormz', logRoles: ['Tank'], logAvg: 41, bandalar: 33, oldGloor: 49 },
  { name: 'Whiteboi Dru', logRoles: ['Healer'], logAvg: 84, bandalar: 80, oldGloor: 89 },
  { name: 'Thickee Mouse', logRoles: ['Healer'], logAvg: 78, bandalar: 82, oldGloor: 74 },
  { name: 'Cornbob Porkbun', logRoles: ['Healer'], logAvg: 50, bandalar: 40, oldGloor: null },
];

const CLASS_TALENT_TREES = {
  Druid: ['Balance', 'Feral Combat', 'Restoration'],
  Hunter: ['Beast Mastery', 'Marksmanship', 'Survival'],
  Mage: ['Arcane', 'Fire', 'Frost'],
  Paladin: ['Holy', 'Protection', 'Retribution'],
  Priest: ['Discipline', 'Holy', 'Shadow Magic'],
  Rogue: ['Assassination', 'Combat', 'Subtlety'],
  Shaman: ['Elemental Combat', 'Enhancement', 'Restoration'],
  Warlock: ['Affliction', 'Demonology', 'Destruction'],
  Warrior: ['Arms', 'Fury', 'Protection'],
};

const CORE_ENCHANTABLE_SLOTS = [
  'HEAD',
  'SHOULDER',
  'BACK',
  'CHEST',
  'WRIST',
  'HANDS',
  'LEGS',
  'FEET',
  'MAIN_HAND',
];

const EXTRA_POTENTIAL_SLOTS = ['OFF_HAND', 'RANGED'];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(url, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'wow-forever-raid-enchants/2.0',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(15000),
      });
      if (res.status === 429) {
        const retryAfter = Number(res.headers.get('retry-after'));
        const waitMs = Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter * 1000
          : 1500 * (attempt + 1);
        if (attempt === retries) {
          return { ok: false, status: 429, error: 'HTTP 429 Too Many Requests', data: null };
        }
        await sleep(waitMs);
        continue;
      }
      if (res.status >= 400 && res.status < 500) {
        return { ok: false, status: res.status, error: `HTTP ${res.status}`, data: null };
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
      const data = await res.json();
      return { ok: true, status: res.status, data };
    } catch (err) {
      if (attempt === retries) {
        return { ok: false, status: 0, error: err.message, data: null };
      }
      await sleep(750 * (attempt + 1));
    }
  }
}

function toSlug(name) {
  return String(name || '').trim().toLowerCase().replace(/\s+/g, '-');
}

function pickCharacterResult(results, targetName) {
  if (!Array.isArray(results) || results.length === 0) return null;
  const norm = (s) => String(s || '').trim().toLowerCase();
  const targetNorm = norm(targetName);
  const targetSlug = toSlug(targetName);
  return (
    results.find((r) => norm(r?.profile?.name_search) === targetNorm || norm(r?.slug) === targetSlug) ||
    results.find((r) => r?.region === 'us') ||
    results[0]
  );
}

function stripEnchantPrefix(displayString) {
  if (typeof displayString !== 'string') return null;
  const cleaned = displayString.trim().replace(/^Enchanted:\s*/i, '').trim();
  return cleaned || null;
}

function normalizeItems(rawResult) {
  const equipped = Array.isArray(rawResult?.equipment?.equipped_items)
    ? rawResult.equipment.equipped_items
    : [];
  const summaryItems = Array.isArray(rawResult?.summary?.items)
    ? rawResult.summary.items
    : [];

  const summaryBySlot = new Map();
  const summaryById = new Map();
  for (const si of summaryItems) {
    if (!si) continue;
    if (si.slot && si.itemLevel != null) summaryBySlot.set(si.slot.toLowerCase(), si);
    if (si.id != null && si.itemLevel != null) summaryById.set(si.id, si);
  }

  return equipped.map((item) => {
    const slot = item?.slot?.type || null;
    const slotName = item?.slot?.name || null;
    const id = item?.item?.id ?? null;
    const summaryMatch =
      (slotName ? summaryBySlot.get(slotName.toLowerCase()) : null) ||
      (id != null ? summaryById.get(id) : null);

    const ilvl = item?.level?.value ?? summaryMatch?.itemLevel ?? null;
    const enchantments = Array.isArray(item?.enchantments) ? item.enchantments : [];
    const permanent = enchantments.find(
      (e) => String(e?.enchantment_slot?.type || '').toUpperCase() === 'PERMANENT'
    );
    const temporaryList = enchantments
      .filter((e) => String(e?.enchantment_slot?.type || '').toUpperCase() !== 'PERMANENT')
      .map((e) => String(e?.display_string || '').trim())
      .filter(Boolean);

    return {
      slot,
      slotName,
      inventoryType: item?.inventory_type?.type ?? null,
      id,
      name: item?.name || 'Unknown Item',
      quality: item?.quality?.type ?? null,
      ilvl,
      icon: summaryMatch?.icon ?? null,
      enchant: permanent ? stripEnchantPrefix(permanent.display_string) : null,
      enchantId: permanent?.enchantment_id ?? null,
      socketBonus: temporaryList.length > 0 ? temporaryList.join(', ') : null,
    };
  });
}

function computeAverageIlvl(rawResult, items) {
  const apiAvg = rawResult?.summary?.avgItemLevel;
  if (typeof apiAvg === 'number' && Number.isFinite(apiAvg)) {
    return Math.round(apiAvg * 10) / 10;
  }
  const combatIlvls = items
    .filter((it) => it.slot !== 'SHIRT' && it.slot !== 'TABARD' && typeof it.ilvl === 'number' && it.ilvl > 0)
    .map((it) => it.ilvl);
  if (combatIlvls.length === 0) return null;
  const mean = combatIlvls.reduce((sum, n) => sum + n, 0) / combatIlvls.length;
  return Math.round(mean * 10) / 10;
}

function normalizeSpecializations(specPayload, className) {
  const data = specPayload?.data || specPayload;
  const groups = Array.isArray(data?.specialization_groups) ? data.specialization_groups : [];
  if (groups.length === 0) return null;

  const activeGroup = groups.find((g) => g?.is_active) || groups[0];
  const rawSpecs = Array.isArray(activeGroup?.specializations) ? activeGroup.specializations : [];
  if (rawSpecs.length === 0) return null;

  const pointsByName = new Map();
  for (const s of rawSpecs) {
    const treeName = s?.specialization?.name;
    if (!treeName) continue;
    const pts =
      typeof s?.spent_points === 'number'
        ? s.spent_points
        : (s?.talents || []).reduce((sum, t) => sum + (t?.talent_rank ?? t?.rank ?? 1), 0);
    pointsByName.set(treeName, pts);
  }

  const canonicalTrees = CLASS_TALENT_TREES[className] || [];
  const trees = [];
  const seen = new Set();

  for (const name of canonicalTrees) {
    trees.push({ name, points: pointsByName.get(name) ?? 0 });
    seen.add(name);
  }
  for (const [name, points] of pointsByName.entries()) {
    if (!seen.has(name)) {
      trees.push({ name, points });
    }
  }

  return [{ active: true, trees }];
}

async function fetchPlayerLive(player, index) {
  const queries = [player.name, toSlug(player.name)];
  let picked = null;
  let usedUrl = null;

  for (const q of queries) {
    const apiUrl = `${API_BASE}/api/character?q=${encodeURIComponent(q)}&region=us`;
    const res = await fetchJson(apiUrl);
    if (res.ok && res.data && Array.isArray(res.data.results) && res.data.results.length > 0) {
      picked = pickCharacterResult(res.data.results, player.name);
      usedUrl = apiUrl;
      if (picked) break;
    }
  }

  if (!picked || !picked.profile) {
    console.log(`[${index + 1}/${ROSTER.length}] ${player.name} -> NOT_FOUND`);
    return {
      ...player,
      status: 'NOT_FOUND',
      region: 'us',
      server: 'pvp',
      armoryUrl: null,
      apiUrl: null,
      armoryFetchedAt: null,
      lastLogin: null,
      armory: null,
      talents: null,
    };
  }

  const profile = picked.profile;
  const slug = picked.slug || toSlug(player.name);
  const className = profile.character_class?.name || null;
  const region = picked.region || 'us';
  const server = (profile.ruleset?.name || 'PvP').toLowerCase();

  let talents = null;
  if (picked.specializations && Array.isArray(picked.specializations.specialization_groups)) {
    talents = normalizeSpecializations(picked.specializations, className);
  } else {
    const specUrl = `${API_BASE}/api/section?region=${encodeURIComponent(region)}&slug=${encodeURIComponent(slug)}&section=specializations`;
    const specRes = await fetchJson(specUrl);
    if (specRes.ok && specRes.data) {
      talents = normalizeSpecializations(specRes.data, className);
    }
  }

  const items = normalizeItems(picked);
  const averageIlvl = computeAverageIlvl(picked, items);
  const fetchedAtMs = Date.now();
  const lastLogin = profile.last_login_timestamp ?? null;
  const armoryUrl = `${SITE_BASE}/armoury?q=${encodeURIComponent(slug)}&region=${encodeURIComponent(region)}`;
  const avatar = picked.media?.assets?.find((a) => a?.key === 'avatar')?.value ?? null;

  const armory = {
    blizzardId: profile.id ?? null,
    name: player.name,
    blizzardName: profile.name_search || profile.name || player.name,
    slug,
    level: profile.level ?? 60,
    race: profile.race?.name ?? null,
    raceId: profile.race?.id ?? null,
    className,
    classId: profile.character_class?.id ?? null,
    faction: profile.faction?.type ?? null,
    gender: profile.gender?.type ?? null,
    guild: profile.guild?.name ?? null,
    guildSlug: profile.guild?.slug ?? null,
    lastLogin,
    fetchedAt: fetchedAtMs,
    region,
    server,
    avatar,
    averageIlvl,
    gearscore: null,
    items,
  };

  const enchCount = items.filter((it) => Boolean(it.enchant)).length;
  const loginIso = lastLogin ? new Date(lastLogin).toISOString() : '-';
  console.log(
    `[${index + 1}/${ROSTER.length}] ${player.name} -> FOUND (${className} | ${formatSpec(talents)} | login=${loginIso} | avgIlvl=${averageIlvl} | ench=${enchCount}/${items.length})`
  );

  return {
    ...player,
    status: 'FOUND',
    region,
    server,
    armoryUrl,
    apiUrl: usedUrl,
    armoryFetchedAt: fetchedAtMs,
    lastLogin,
    armory,
    talents,
  };
}

function formatSpec(talents) {
  if (!Array.isArray(talents) || talents.length === 0) return 'Unknown';
  const active = talents.find((t) => t.active) || talents[0];
  if (!active || !Array.isArray(active.trees) || active.trees.length === 0) return 'Unknown';

  const trees = active.trees;
  const pts = trees.map((t) => t.points ?? 0).join('/');
  const primary = [...trees].sort((a, b) => (b.points ?? 0) - (a.points ?? 0))[0];
  if (!primary || (primary.points ?? 0) === 0) return `Unspent (${pts})`;
  return `${primary.name} (${pts})`;
}

async function runWithConcurrency(items, limit, fn, delayMs = 150) {
  const results = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const current = idx++;
      results[current] = await fn(items[current], current);
      if (idx < items.length) await sleep(delayMs);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

function buildSummaryMarkdown(payload) {
  const lines = [];
  const found = payload.players.filter((p) => p.status === 'FOUND');
  const notFound = payload.players.filter((p) => p.status !== 'FOUND');

  const uniqueEnchants = new Set();
  for (const p of found) {
    for (const item of p.armory?.items || []) {
      if (item.enchant) uniqueEnchants.add(item.enchant);
    }
  }

  lines.push('# WoW Forever Raid Roster & Enchants Summary');
  lines.push('');
  lines.push(`- **Fetched At**: ${payload.fetchedAt}`);
  lines.push(`- **Source**: ${payload.source}`);
  lines.push(`- **Resolved**: ${found.length}/${payload.totalPlayers}`);
  lines.push(`- **Not Found**: ${notFound.length === 0 ? 'None' : notFound.map((p) => p.name).join(', ')}`);
  lines.push(`- **Unique Enchants Seen (${uniqueEnchants.size})**: ${[...uniqueEnchants].sort().join(' | ') || 'None'}`);
  lines.push('');
  lines.push('## Roster Overview');
  lines.push('');
  lines.push('| # | Name | Class | Spec / Talents | Guild | Server | Items | Missing Core Enchants |');
  lines.push('|---|------|-------|----------------|-------|--------|-------|-----------------------|');

  payload.players.forEach((p, i) => {
    if (p.status !== 'FOUND') {
      lines.push(`| ${i + 1} | ${p.name} | NOT_FOUND | - | - | - | 0 | - |`);
      return;
    }
    const items = p.armory.items || [];
    const itemMap = new Map(items.map((it) => [it.slot, it]));
    const missingCore = CORE_ENCHANTABLE_SLOTS.filter((slot) => {
      const it = itemMap.get(slot);
      return it && !it.enchant;
    });
    const serverLabel = `${p.region}/${p.server}`;
    lines.push(
      `| ${i + 1} | [${p.armory.name}](${p.armoryUrl}) | ${p.armory.className || 'Unknown'} | ${formatSpec(p.talents)} | ${p.armory.guild || 'None'} | ${serverLabel} | ${items.length} | ${missingCore.length ? missingCore.join(', ') : 'None'} |`
    );
  });

  lines.push('');
  lines.push('## Per-Player Enchant Details');
  lines.push('');

  payload.players.forEach((p, i) => {
    lines.push(`### ${i + 1}. ${p.name}`);
    if (p.status !== 'FOUND') {
      lines.push('- **Status**: NOT_FOUND');
      lines.push('');
      return;
    }
    const items = p.armory.items || [];
    const itemMap = new Map(items.map((it) => [it.slot, it]));
    const enchanted = items.filter((it) => it.enchant);
    const emptyCore = CORE_ENCHANTABLE_SLOTS.filter((slot) => {
      const it = itemMap.get(slot);
      return it && !it.enchant;
    });
    const emptyExtra = EXTRA_POTENTIAL_SLOTS.filter((slot) => {
      const it = itemMap.get(slot);
      return it && !it.enchant;
    });

    lines.push(`- **Class / Spec**: ${p.armory.className} — ${formatSpec(p.talents)}`);
    lines.push(`- **Guild**: ${p.armory.guild || 'None'} (${p.region}/${p.server})`);
    lines.push(`- **Equipped Items**: ${items.length} (Avg iLvl: ${p.armory.averageIlvl ?? 'N/A'})`);
    lines.push(`- **Log Roles**: ${p.logRoles.join('/')} (Avg: ${p.logAvg})`);
    lines.push(
      `- **Current Enchants (${enchanted.length})**: ${
        enchanted.length
          ? enchanted.map((it) => `${it.slot}: \`${it.enchant}\``).join(', ')
          : 'None'
      }`
    );
    lines.push(`- **Empty Core Enchantable Slots**: ${emptyCore.length ? emptyCore.join(', ') : 'None'}`);
    if (emptyExtra.length) {
      lines.push(`- **Empty Off-Hand/Ranged Equipped Slots**: ${emptyExtra.map((s) => `${s} (${itemMap.get(s).name})`).join(', ')}`);
    }
    lines.push('');
  });

  return lines.join('\n');
}

function toIso(val) {
  if (val === null || val === undefined || val === '') return '-';
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? '-' : d.toISOString();
}

async function atomicWrite(targetPath, content) {
  const tmpPath = `${targetPath}.tmp-${process.pid}`;
  await fs.writeFile(tmpPath, content, 'utf8');
  await fs.rename(tmpPath, targetPath);
}

async function main() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  console.log(`=== Fetching live Blizzard API profiles for ${ROSTER.length} raiders via foreverarmoury.com ===`);

  const players = await runWithConcurrency(ROSTER, 3, fetchPlayerLive, 150);
  const resolvedCount = players.filter((p) => p.status === 'FOUND').length;

  const payload = {
    fetchedAt: new Date().toISOString(),
    source: SITE_BASE,
    apiBase: API_BASE,
    totalPlayers: ROSTER.length,
    resolvedCount,
    players,
  };

  const rawPath = path.join(DATA_DIR, 'roster-raw.json');
  const summaryPath = path.join(DATA_DIR, 'roster-summary.md');

  await atomicWrite(rawPath, JSON.stringify(payload, null, 2));
  await atomicWrite(summaryPath, buildSummaryMarkdown(payload));

  const uniqueEnchants = new Set();
  for (const p of players) {
    for (const item of p.armory?.items || []) {
      if (item.enchant) uniqueEnchants.add(item.enchant);
    }
  }
  const notFound = players.filter((p) => p.status !== 'FOUND').map((p) => p.name);

  console.log('');
  console.log(`RESOLVED: ${resolvedCount}/${ROSTER.length}`);
  console.log(`NOT_FOUND: ${notFound.length ? notFound.join(', ') : 'None'}`);
  console.log('');
  console.log('Name | lastLogin | Guild | Avg iLvl | Enchants');
  console.log('-----|-----------|-------|----------|---------');
  for (const p of players) {
    if (p.status !== 'FOUND') {
      console.log(`${p.name} | - | - | - | NOT_FOUND`);
      continue;
    }
    const items = p.armory?.items || [];
    const enchantedCount = items.filter((it) => Boolean(it?.enchant)).length;
    console.log(
      `${p.name} | ${toIso(p.lastLogin)} | ${p.armory?.guild || 'None'} | ${p.armory?.averageIlvl ?? '-'} | ${enchantedCount}/${items.length}`
    );
  }
  console.log('');
  console.log(`UNIQUE_ENCHANTS (${uniqueEnchants.size}):`);
  for (const e of [...uniqueEnchants].sort()) {
    console.log(`  - ${e}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
