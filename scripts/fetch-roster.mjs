import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');

const BASE_URL = 'https://armorywowforever.com';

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

async function fetchJson(url, retries = 1) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'wow-forever-raid-enchants/1.0',
          Accept: 'application/json',
        },
      });
      if (res.status === 429) {
        const retryAfter = Number(res.headers.get('retry-after'));
        const waitMs = Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter * 1000
          : 2000 * (attempt + 1);
        console.warn(`  [429] rate-limited on ${url}, waiting ${waitMs}ms (attempt ${attempt + 1}/${retries + 1})`);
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
      await sleep(1000 * (attempt + 1));
    }
  }
}

function toSlug(name) {
  return encodeURIComponent(name.trim().replace(/\s+/g, '-'));
}

function pickSuggestCandidate(results, targetName) {
  if (!Array.isArray(results) || results.length === 0) return null;
  const norm = (s) => String(s || '').trim().toLowerCase();
  const exact = results.filter((r) => norm(r.name) === norm(targetName));
  const pool = exact.length > 0 ? exact : results;

  const usPvp = pool.find((r) => r.region === 'us' && r.server === 'pvp');
  if (usPvp) return usPvp;
  const usAny = pool.find((r) => r.region === 'us');
  if (usAny) return usAny;
  return pool[0];
}

async function triggerRefresh(player, index) {
  const slug = toSlug(player.name);
  const primaryRefreshUrl = `${BASE_URL}/api/character/forever/us/pvp/${slug}?refresh=1`;
  const primaryRes = await fetchJson(primaryRefreshUrl);

  if (primaryRes.ok && primaryRes.data && primaryRes.data.name) {
    console.log(`[Pass 1 ${index + 1}/${ROSTER.length}] ${player.name} -> triggered (us/pvp, refreshing=${Boolean(primaryRes.data.refreshing)})`);
    return { player, target: { region: primaryRes.data.region || 'us', server: primaryRes.data.server || 'pvp', slug }, blockedStatus: null };
  }

  if (primaryRes.status !== 404) {
    console.log(`[Pass 1 ${index + 1}/${ROSTER.length}] ${player.name} -> skipped (status ${primaryRes.status})`);
    return { player, target: null, blockedStatus: primaryRes.status };
  }

  await sleep(250);
  const suggestUrl = `${BASE_URL}/api/suggest?kind=character&flavor=forever&q=${encodeURIComponent(player.name)}`;
  const suggestRes = await fetchJson(suggestUrl);

  const candidates = [];
  if (suggestRes.ok && Array.isArray(suggestRes.data) && suggestRes.data.length > 0) {
    const best = pickSuggestCandidate(suggestRes.data, player.name);
    if (best) {
      candidates.push({ region: best.region, server: best.server, slug: toSlug(best.name) });
    }
  }

  for (const fallback of [
    { region: 'us', server: 'normal', slug },
    { region: 'eu', server: 'pvp', slug },
    { region: 'eu', server: 'normal', slug },
  ]) {
    if (!candidates.some((c) => c.region === fallback.region && c.server === fallback.server && c.slug === fallback.slug)) {
      candidates.push(fallback);
    }
  }

  for (const cand of candidates) {
    if (cand.region === 'us' && cand.server === 'pvp' && cand.slug === slug) continue;
    await sleep(250);
    const apiUrl = `${BASE_URL}/api/character/forever/${cand.region}/${cand.server}/${cand.slug}?refresh=1`;
    const charRes = await fetchJson(apiUrl);
    if (charRes.ok && charRes.data && charRes.data.name) {
      console.log(`[Pass 1 ${index + 1}/${ROSTER.length}] ${player.name} -> triggered (${cand.region}/${cand.server})`);
      return { player, target: { region: charRes.data.region || cand.region, server: charRes.data.server || cand.server, slug: cand.slug }, blockedStatus: null };
    }
  }

  console.log(`[Pass 1 ${index + 1}/${ROSTER.length}] ${player.name} -> NOT_FOUND`);
  return { player, target: null, blockedStatus: 404 };
}

function toMs(val) {
  if (val === null || val === undefined || val === '') return 0;
  const ms = new Date(val).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

async function fetchFreshPlayer(entry, index, refreshStartMs) {
  const { player, target } = entry;
  if (!target) {
    console.log(`[Pass 2 ${index + 1}/${ROSTER.length}] ${player.name} -> NOT_FOUND (status ${entry.blockedStatus})`);
    return {
      ...player,
      status: 'NOT_FOUND',
      region: null,
      server: null,
      armoryUrl: null,
      apiUrl: null,
      armoryFetchedAt: null,
      lastLogin: null,
      armory: null,
      talents: null,
    };
  }

  const apiUrl = `${BASE_URL}/api/character/forever/${target.region}/${target.server}/${target.slug}`;
  const armoryUrl = `${BASE_URL}/c/forever/${target.region}/${target.server}/${target.slug}`;

  let lastData = null;
  for (let attempt = 0; attempt <= 3; attempt++) {
    const res = await fetchJson(apiUrl);
    if (res.ok && res.data && res.data.name) {
      lastData = res.data;
      const fetchedMs = toMs(res.data.fetchedAt);
      const isVerifyGated = res.data.verify === true && !res.data.refreshing;
      const isFresh = !res.data.refreshing && fetchedMs >= refreshStartMs;
      if (isFresh || isVerifyGated || attempt === 3) {
        const stateLabel = isFresh ? 'fresh' : isVerifyGated ? 'cached-verify' : 'stale';
        console.log(
          `[Pass 2 ${index + 1}/${ROSTER.length}] ${player.name} -> FOUND (${target.region}/${target.server}, ${stateLabel}, attempt=${attempt + 1})`
        );
        return {
          ...player,
          status: 'FOUND',
          region: res.data.region || target.region,
          server: res.data.server || target.server,
          armoryUrl,
          apiUrl,
          armoryFetchedAt: res.data.fetchedAt ?? null,
          lastLogin: res.data.lastLogin ?? null,
          armory: res.data,
          talents: res.data.talents ?? null,
        };
      }
      console.log(`  [Pass 2] ${player.name} still refreshing/stale (refreshing=${Boolean(res.data.refreshing)}), waiting 4s (retry ${attempt + 1}/3)...`);
      await sleep(4000);
      continue;
    }

    if (attempt === 3) break;
    await sleep(4000);
  }

  if (lastData) {
    return {
      ...player,
      status: 'FOUND',
      region: lastData.region || target.region,
      server: lastData.server || target.server,
      armoryUrl,
      apiUrl,
      armoryFetchedAt: lastData.fetchedAt ?? null,
      lastLogin: lastData.lastLogin ?? null,
      armory: lastData,
      talents: lastData.talents ?? null,
    };
  }

  console.log(`[Pass 2 ${index + 1}/${ROSTER.length}] ${player.name} -> FAILED`);
  return {
    ...player,
    status: 'NOT_FOUND',
    region: null,
    server: null,
    armoryUrl: null,
    apiUrl: null,
    armoryFetchedAt: null,
    lastLogin: null,
    armory: null,
    talents: null,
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

async function runWithConcurrency(items, limit, fn, delayMs = 250) {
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
    lines.push(`- **Equipped Items**: ${items.length} (Avg iLvl: ${p.armory.averageIlvl ?? 'N/A'}, GS: ${p.armory.gearscore ?? 'N/A'})`);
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

function formatIsoShort(val) {
  const ms = toMs(val);
  return ms ? new Date(ms).toISOString() : '-';
}

async function main() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const refreshStartMs = Date.now() - 60_000;

  console.log('=== PASS 1: Triggering ?refresh=1 Battle.net sync ===');
  const pass1Targets = await runWithConcurrency(ROSTER, 1, triggerRefresh, 250);

  console.log('Waiting 6000ms for background Battle.net syncs to complete...');
  await sleep(6000);

  console.log('=== PASS 2: Fetching fresh armory snapshots ===');
  const players = await runWithConcurrency(
    pass1Targets,
    1,
    (entry, idx) => fetchFreshPlayer(entry, idx, refreshStartMs),
    250
  );
  const resolvedCount = players.filter((p) => p.status === 'FOUND').length;

  const payload = {
    fetchedAt: new Date().toISOString(),
    source: BASE_URL,
    totalPlayers: ROSTER.length,
    resolvedCount,
    players,
  };

  const rawPath = path.join(DATA_DIR, 'roster-raw.json');
  const summaryPath = path.join(DATA_DIR, 'roster-summary.md');

  await fs.writeFile(rawPath, JSON.stringify(payload, null, 2), 'utf8');
  await fs.writeFile(summaryPath, buildSummaryMarkdown(payload), 'utf8');

  const uniqueEnchants = new Set();
  for (const p of players) {
    for (const item of p.armory?.items || []) {
      if (item.enchant) uniqueEnchants.add(item.enchant);
    }
  }
  const notFound = players.filter((p) => p.status !== 'FOUND').map((p) => p.name);

  console.log(`RESOLVED: ${resolvedCount}/${ROSTER.length}`);
  console.log(`NOT_FOUND: ${notFound.length ? notFound.join(', ') : 'None'}`);
  console.log('');
  console.log('Name | armoryFetchedAt | lastLogin | Guild | Avg iLvl | GS | Enchants | Fresh?');
  console.log('-----|-----------------|-----------|-------|----------|----|----------|-------');
  for (const p of players) {
    if (p.status !== 'FOUND') {
      console.log(`${p.name} | - | - | ${p.guild || 'VERIFY'} | - | - | 0 | VERIFY`);
      continue;
    }
    const items = p.armory?.items || [];
    const enchantedCount = items.filter((it) => Boolean(it?.enchant)).length;
    const isFresh = !p.armory?.refreshing && toMs(p.armoryFetchedAt) >= refreshStartMs;
    const freshCol = isFresh ? 'YES' : p.armory?.verify ? 'CACHED(verify)' : 'STALE';
    console.log(
      `${p.name} | ${formatIsoShort(p.armoryFetchedAt)} | ${formatIsoShort(p.lastLogin)} | ${p.armory?.guild || 'None'} | ${p.armory?.averageIlvl ?? '-'} | ${p.armory?.gearscore ?? '-'} | ${enchantedCount}/${items.length} | ${freshCol}`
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
