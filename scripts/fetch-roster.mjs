import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  API_BASE,
  SITE_BASE,
  ROSTER,
  CLASS_TALENT_TREES,
  CORE_ENCHANTABLE_SLOTS,
  EXTRA_POTENTIAL_SLOTS,
} from './roster-manifest.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJsonOnce(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'suppressed-guild/2.0', Accept: 'application/json' },
    signal: AbortSignal.timeout(15000),
  });
  if (res.status === 429) {
    const retryAfter = Number(res.headers.get('retry-after'));
    return { retry429: true, retryAfter };
  }
  if (res.status >= 400 && res.status < 500) {
    return { done: true, result: { ok: false, status: res.status, error: `HTTP ${res.status}`, data: null } };
  }
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return { done: true, result: { ok: true, status: res.status, data: await res.json() } };
}

async function fetchJson(url, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const outcome = await fetchJsonOnce(url);
      if (outcome.done) return outcome.result;
      if (attempt === retries) return { ok: false, status: 429, error: 'HTTP 429 Too Many Requests', data: null };
      const waitMs = Number.isFinite(outcome.retryAfter) && outcome.retryAfter > 0
        ? outcome.retryAfter * 1000
        : 1500 * (attempt + 1);
      await sleep(waitMs);
    } catch (err) {
      if (attempt === retries) return { ok: false, status: 0, error: err.message, data: null };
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

function indexSummaryItems(summaryItems) {
  const bySlot = new Map();
  const byId = new Map();
  for (const si of summaryItems) {
    if (!si || si.itemLevel == null) continue;
    if (si.slot) bySlot.set(si.slot.toLowerCase(), si);
    if (si.id != null) byId.set(si.id, si);
  }
  return { bySlot, byId };
}

function extractItemEnchants(item) {
  const enchantments = Array.isArray(item?.enchantments) ? item.enchantments : [];
  const slotUpper = (e) => String(e?.enchantment_slot?.type || '').toUpperCase();
  const permanent = enchantments.find((e) => slotUpper(e) === 'PERMANENT');
  const temporaryList = enchantments
    .filter((e) => slotUpper(e) !== 'PERMANENT')
    .map((e) => String(e?.display_string || '').trim())
    .filter(Boolean);
  return {
    enchant: permanent ? stripEnchantPrefix(permanent.display_string) : null,
    enchantId: permanent?.enchantment_id ?? null,
    socketBonus: temporaryList.length > 0 ? temporaryList.join(', ') : null,
  };
}

function extractSummaryMatch(item, bySlot, byId) {
  const slotName = item?.slot?.name || null;
  const id = item?.item?.id ?? null;
  if (slotName && bySlot.has(slotName.toLowerCase())) return bySlot.get(slotName.toLowerCase());
  if (id != null && byId.has(id)) return byId.get(id);
  return null;
}

function mapStatEntry(s) {
  return {
    type: orNull(s?.type?.type),
    name: orNull(s?.type?.name),
    value: orNull(s?.value),
    display: orNull(s?.display?.display_string),
  };
}

function extractItemStats(item) {
  const rawSpeed = item?.weapon?.attack_speed?.value;
  const stats = Array.isArray(item?.stats) ? item.stats.map(mapStatEntry) : [];
  const spells = Array.isArray(item?.spells)
    ? item.spells.map((sp) => ({ description: orNull(sp?.description) }))
    : [];
  return {
    armor: item?.armor?.value ?? 0,
    itemClass: orNull(item?.item_class?.name),
    itemSubclass: orNull(item?.item_subclass?.name),
    weaponDps: orNull(item?.weapon?.dps?.value),
    weaponSpeed: rawSpeed ? rawSpeed / 1000 : null,
    stats,
    spells,
  };
}

function normalizeSingleItem(item, bySlot, byId) {
  const summaryMatch = extractSummaryMatch(item, bySlot, byId);
  const { enchant, enchantId, socketBonus } = extractItemEnchants(item);
  return {
    slot: item?.slot?.type || null,
    slotName: item?.slot?.name || null,
    inventoryType: item?.inventory_type?.type ?? null,
    id: item?.item?.id ?? null,
    name: item?.name || 'Unknown Item',
    quality: item?.quality?.type ?? null,
    ilvl: item?.level?.value ?? summaryMatch?.itemLevel ?? null,
    icon: summaryMatch?.icon ?? null,
    enchant,
    enchantId,
    socketBonus,
    ...extractItemStats(item),
  };
}

function normalizeItems(rawResult) {
  const equipped = Array.isArray(rawResult?.equipment?.equipped_items) ? rawResult.equipment.equipped_items : [];
  const summaryItems = Array.isArray(rawResult?.summary?.items) ? rawResult.summary.items : [];
  const { bySlot, byId } = indexSummaryItems(summaryItems);
  return equipped.map((item) => normalizeSingleItem(item, bySlot, byId));
}

function computeAverageIlvl(rawResult, items) {
  const apiAvg = rawResult?.summary?.avgItemLevel;
  if (typeof apiAvg === 'number' && Number.isFinite(apiAvg)) return Math.round(apiAvg * 10) / 10;
  const combatIlvls = items
    .filter((it) => it.slot !== 'SHIRT' && it.slot !== 'TABARD' && typeof it.ilvl === 'number' && it.ilvl > 0)
    .map((it) => it.ilvl);
  if (combatIlvls.length === 0) return null;
  return Math.round((combatIlvls.reduce((sum, n) => sum + n, 0) / combatIlvls.length) * 10) / 10;
}

function getTreePoints(s) {
  if (typeof s?.spent_points === 'number') return s.spent_points;
  return (s?.talents || []).reduce((sum, t) => sum + (t?.talent_rank ?? t?.rank ?? 1), 0);
}

function collectPointsByTree(rawSpecs) {
  const pointsByName = new Map();
  for (const s of rawSpecs) {
    if (s?.specialization?.name) pointsByName.set(s.specialization.name, getTreePoints(s));
  }
  return pointsByName;
}

function normalizeSpecializations(specPayload, className) {
  const data = specPayload?.data || specPayload;
  const groups = data?.specialization_groups;
  if (!Array.isArray(groups) || groups.length === 0) return null;
  const activeGroup = groups.find((g) => g?.is_active) || groups[0];
  const rawSpecs = activeGroup?.specializations;
  if (!Array.isArray(rawSpecs) || rawSpecs.length === 0) return null;

  const pointsByName = collectPointsByTree(rawSpecs);
  const canonicalTrees = CLASS_TALENT_TREES[className] || [];
  const trees = canonicalTrees.map((name) => ({ name, points: pointsByName.get(name) ?? 0 }));
  const seen = new Set(canonicalTrees);
  for (const [name, points] of pointsByName.entries()) {
    if (!seen.has(name)) trees.push({ name, points });
  }
  return [{ active: true, trees }];
}

function formatSpec(talents) {
  const active = Array.isArray(talents) ? talents.find((t) => t.active) || talents[0] : null;
  const trees = active?.trees;
  if (!Array.isArray(trees) || trees.length === 0) return 'Unknown';
  const pts = trees.map((t) => t.points ?? 0).join('/');
  const primary = [...trees].sort((a, b) => (b.points ?? 0) - (a.points ?? 0))[0];
  return !primary || (primary.points ?? 0) === 0 ? `Unspent (${pts})` : `${primary.name} (${pts})`;
}

async function resolveTalents(picked, region, slug, className) {
  if (Array.isArray(picked.specializations?.specialization_groups)) {
    return normalizeSpecializations(picked.specializations, className);
  }
  const specUrl = `${API_BASE}/api/section?region=${encodeURIComponent(region)}&slug=${encodeURIComponent(slug)}&section=specializations`;
  const specRes = await fetchJson(specUrl);
  return specRes.ok && specRes.data ? normalizeSpecializations(specRes.data, className) : null;
}

const orNull = (v) => (v === undefined ? null : v);

function extractProfileIdentity(profile, player) {
  return {
    blizzardId: orNull(profile.id),
    name: player.name,
    blizzardName: profile.name_search || profile.name || player.name,
    level: profile.level ?? 60,
    race: orNull(profile.race?.name),
    raceId: orNull(profile.race?.id),
    className: profile.character_class?.name || null,
    classId: orNull(profile.character_class?.id),
    faction: orNull(profile.faction?.type),
    gender: orNull(profile.gender?.type),
    guild: orNull(profile.guild?.name),
    guildSlug: orNull(profile.guild?.slug),
  };
}

function buildArmoryRecord(player, picked, items, averageIlvl, fetchedAtMs) {
  const profile = picked.profile;
  const slug = picked.slug || toSlug(player.name);
  const region = picked.region || 'us';
  const server = (profile.ruleset?.name || 'PvP').toLowerCase();
  return {
    ...extractProfileIdentity(profile, player),
    slug,
    lastLogin: profile.last_login_timestamp ?? null,
    fetchedAt: fetchedAtMs,
    region,
    server,
    avatar: picked.media?.assets?.find((a) => a?.key === 'avatar')?.value ?? null,
    averageIlvl,
    gearscore: null,
    items,
  };
}

async function searchCharacter(player) {
  for (const q of [player.name, toSlug(player.name)]) {
    const apiUrl = `${API_BASE}/api/character?q=${encodeURIComponent(q)}&region=us`;
    const res = await fetchJson(apiUrl);
    const results = res.ok ? res.data?.results : null;
    if (Array.isArray(results) && results.length > 0) {
      const picked = pickCharacterResult(results, player.name);
      if (picked) return { picked, usedUrl: apiUrl };
    }
  }
  return { picked: null, usedUrl: null };
}

async function fetchPlayerLive(player, index) {
  const { picked, usedUrl } = await searchCharacter(player);
  if (!picked?.profile) {
    console.log(`[${index + 1}/${ROSTER.length}] ${player.name} -> NOT_FOUND`);
    return {
      ...player, status: 'NOT_FOUND', region: 'us', server: 'pvp',
      armoryUrl: null, apiUrl: null, armoryFetchedAt: null, lastLogin: null, armory: null, talents: null,
    };
  }

  const items = normalizeItems(picked);
  const averageIlvl = computeAverageIlvl(picked, items);
  const fetchedAtMs = Date.now();
  const armory = buildArmoryRecord(player, picked, items, averageIlvl, fetchedAtMs);
  const talents = await resolveTalents(picked, armory.region, armory.slug, armory.className);
  const armoryUrl = `${SITE_BASE}/armoury?q=${encodeURIComponent(armory.slug)}&region=${encodeURIComponent(armory.region)}`;

  const enchCount = items.filter((it) => Boolean(it.enchant)).length;
  const loginIso = armory.lastLogin ? new Date(armory.lastLogin).toISOString() : '-';
  console.log(
    `[${index + 1}/${ROSTER.length}] ${player.name} -> FOUND (${armory.className} | ${formatSpec(talents)} | login=${loginIso} | avgIlvl=${averageIlvl} | ench=${enchCount}/${items.length})`
  );

  return {
    ...player,
    status: 'FOUND',
    region: armory.region,
    server: armory.server,
    armoryUrl,
    apiUrl: usedUrl,
    armoryFetchedAt: fetchedAtMs,
    lastLogin: armory.lastLogin,
    armory,
    talents,
  };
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

function collectUniqueEnchants(players) {
  const uniqueEnchants = new Set();
  for (const p of players) {
    for (const item of p.armory?.items || []) {
      if (item.enchant) uniqueEnchants.add(item.enchant);
    }
  }
  return [...uniqueEnchants].sort();
}

function formatOverviewRow(p, i) {
  if (p.status !== 'FOUND') return `| ${i + 1} | ${p.name} | NOT_FOUND | - | - | - | 0 | - |`;
  const items = p.armory.items || [];
  const itemMap = new Map(items.map((it) => [it.slot, it]));
  const missingCore = CORE_ENCHANTABLE_SLOTS.filter((slot) => itemMap.get(slot) && !itemMap.get(slot).enchant);
  return `| ${i + 1} | [${p.armory.name}](${p.armoryUrl}) | ${p.armory.className || 'Unknown'} | ${formatSpec(p.talents)} | ${p.armory.guild || 'None'} | ${p.region}/${p.server} | ${items.length} | ${missingCore.length ? missingCore.join(', ') : 'None'} |`;
}

function formatDetailLines(p, i) {
  const lines = [`### ${i + 1}. ${p.name}`];
  if (p.status !== 'FOUND') {
    lines.push('- **Status**: NOT_FOUND', '');
    return lines;
  }
  const items = p.armory.items || [];
  const itemMap = new Map(items.map((it) => [it.slot, it]));
  const enchanted = items.filter((it) => it.enchant);
  const emptyCore = CORE_ENCHANTABLE_SLOTS.filter((slot) => itemMap.get(slot) && !itemMap.get(slot).enchant);
  const emptyExtra = EXTRA_POTENTIAL_SLOTS.filter((slot) => itemMap.get(slot) && !itemMap.get(slot).enchant);

  lines.push(`- **Class / Spec**: ${p.armory.className} — ${formatSpec(p.talents)}`);
  lines.push(`- **Guild**: ${p.armory.guild || 'None'} (${p.region}/${p.server})`);
  lines.push(`- **Equipped Items**: ${items.length} (Avg iLvl: ${p.armory.averageIlvl ?? 'N/A'})`);
  lines.push(`- **Log Roles**: ${p.logRoles.join('/')} (Avg: ${p.logAvg})`);
  lines.push(`- **Current Enchants (${enchanted.length})**: ${enchanted.length ? enchanted.map((it) => `${it.slot}: \`${it.enchant}\``).join(', ') : 'None'}`);
  lines.push(`- **Empty Core Enchantable Slots**: ${emptyCore.length ? emptyCore.join(', ') : 'None'}`);
  if (emptyExtra.length) {
    lines.push(`- **Empty Off-Hand/Ranged Equipped Slots**: ${emptyExtra.map((s) => `${s} (${itemMap.get(s).name})`).join(', ')}`);
  }
  lines.push('');
  return lines;
}

function buildSummaryMarkdown(payload) {
  const found = payload.players.filter((p) => p.status === 'FOUND');
  const notFound = payload.players.filter((p) => p.status !== 'FOUND');
  const uniqueEnchants = collectUniqueEnchants(found);

  const lines = [
    '# Suppressed Guild Raid Roster & Enchants Summary',
    '',
    `- **Fetched At**: ${payload.fetchedAt}`,
    `- **Source**: ${payload.source}`,
    `- **Resolved**: ${found.length}/${payload.totalPlayers}`,
    `- **Not Found**: ${notFound.length === 0 ? 'None' : notFound.map((p) => p.name).join(', ')}`,
    `- **Unique Enchants Seen (${uniqueEnchants.length})**: ${uniqueEnchants.join(' | ') || 'None'}`,
    '',
    '## Roster Overview',
    '',
    '| # | Name | Class | Spec / Talents | Guild | Server | Items | Missing Core Enchants |',
    '|---|------|-------|----------------|-------|--------|-------|-----------------------|',
    ...payload.players.map(formatOverviewRow),
    '',
    '## Per-Player Enchant Details',
    '',
  ];

  payload.players.forEach((p, i) => lines.push(...formatDetailLines(p, i)));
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

function printSummaryReport(players, resolvedCount) {
  const uniqueEnchants = collectUniqueEnchants(players);
  const notFound = players.filter((p) => p.status !== 'FOUND').map((p) => p.name);
  console.log(`\nRESOLVED: ${resolvedCount}/${ROSTER.length}`);
  console.log(`NOT_FOUND: ${notFound.length ? notFound.join(', ') : 'None'}\n`);
  console.log('Name | lastLogin | Guild | Avg iLvl | Enchants');
  console.log('-----|-----------|-------|----------|---------');
  for (const p of players) {
    if (p.status !== 'FOUND') {
      console.log(`${p.name} | - | - | - | NOT_FOUND`);
      continue;
    }
    const items = p.armory?.items || [];
    const enchantedCount = items.filter((it) => Boolean(it?.enchant)).length;
    console.log(`${p.name} | ${toIso(p.lastLogin)} | ${p.armory?.guild || 'None'} | ${p.armory?.averageIlvl ?? '-'} | ${enchantedCount}/${items.length}`);
  }
  console.log(`\nUNIQUE_ENCHANTS (${uniqueEnchants.length}):`);
  for (const e of uniqueEnchants) console.log(`  - ${e}`);
}

async function main() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  console.log(`=== Fetching live Blizzard API profiles for ${ROSTER.length} Suppressed Guild raiders ===`);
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

  await atomicWrite(path.join(DATA_DIR, 'roster-raw.json'), JSON.stringify(payload, null, 2));
  await atomicWrite(path.join(DATA_DIR, 'roster-summary.md'), buildSummaryMarkdown(payload));
  printSummaryReport(players, resolvedCount);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
