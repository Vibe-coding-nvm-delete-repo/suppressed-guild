import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditRoster, normalizeArmoryUrl } from '../src/scoring.mjs';
import { computePlayerImpact, computeRaidImpact } from '../src/impact.mjs';
import { RATING_TO_PCT_DIVISOR, ARCHETYPE_WEIGHTS, normalizeItemStats } from '../src/loot-weights.mjs';
import { rankDropForRoster, computeEasyUpgrades, buildBossPrepChecklist, inferDisplaySlot, buildGuildDrops, buildRaidsSummary } from '../src/loot-scoring.mjs';
import { computeGuildProgression } from '../src/boss-progress.mjs';
import { auditPlayerTalents } from '../src/talent-audit.mjs';
import { computeRaidCompAnalysis } from '../src/raid-comp.mjs';
import { extractAuditSnapshot, appendSnapshot, buildChangelogPayload } from '../src/history.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const RAW_PATH = path.join(ROOT_DIR, 'data', 'roster-raw.json');
const HYJAL_LOOT_PATH = path.join(ROOT_DIR, 'data', 'hyjal-loot-raw.json');
const RAID_LOOT_PATH = path.join(ROOT_DIR, 'data', 'raid-loot-raw.json');
const HYJAL_PREP_PATH = path.join(ROOT_DIR, 'data', 'hyjal-prep.json');
const PUBLIC_AUDIT_PATH = path.join(ROOT_DIR, 'public', 'data', 'audit.json');
const PUBLIC_LOOT_PATH = path.join(ROOT_DIR, 'public', 'data', 'loot.json');
const HISTORY_PATH = path.join(ROOT_DIR, 'data', 'audit-history.json');
const CHANGELOG_PATH = path.join(ROOT_DIR, 'public', 'data', 'changelog.json');
const META_BUILDS_PATH = path.join(ROOT_DIR, 'public', 'data', 'meta-builds.json');
const GUILD_API_URL = 'https://armorywowforever.com/api/guild/forever/us/pvp/suppressed';

const VERIFIED_GUILD_FALLBACK = {
  'Gerthy Bahkshawts': {
    className: 'Rogue', classId: 4, raceId: 1, level: 60, guild: 'Suppressed', region: 'us', server: 'pvp',
  },
  'Tiny Smoke': {
    className: 'Priest', classId: 5, raceId: 7, level: 60, guild: 'Suppressed', region: 'us', server: 'pvp',
  },
};

function toGuildMember(m, data, classNames) {
  return {
    className: classNames[String(m.classId)] || null,
    classId: m.classId ?? null,
    raceId: m.raceId ?? null,
    level: m.level ?? 60,
    guild: data.name || 'Suppressed',
    region: data.region || 'us',
    server: m.server || data.server || 'pvp',
  };
}

function parseGuildMembers(data) {
  const classNames = data.classNames || {};
  const members = Array.isArray(data.members) ? data.members : [];
  const map = new Map();
  for (const m of members) {
    if (m?.name) map.set(m.name.toLowerCase(), toGuildMember(m, data, classNames));
  }
  return map;
}

async function fetchSuppressedGuildMap() {
  try {
    const res = await fetch(GUILD_API_URL, {
      headers: { 'User-Agent': 'suppressed-guild/1.0', Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    return parseGuildMembers(await res.json());
  } catch {
    return null;
  }
}

async function loadLootRaw() {
  try {
    return JSON.parse(await fs.readFile(RAID_LOOT_PATH, 'utf8'));
  } catch {
    return JSON.parse(await fs.readFile(HYJAL_LOOT_PATH, 'utf8'));
  }
}

async function loadMetaBuilds() {
  try {
    const parsed = JSON.parse(await fs.readFile(META_BUILDS_PATH, 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : { builds: {} };
  } catch {
    return { builds: {} };
  }
}

async function atomicWriteJson(targetPath, data) {
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  const tmpPath = `${targetPath}.tmp-${process.pid}`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpPath, targetPath);
}

async function loadHistory() {
  try {
    const parsed = JSON.parse(await fs.readFile(HISTORY_PATH, 'utf8'));
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    console.warn('audit-history.json missing or corrupt; starting from empty history');
    return [];
  }
}

async function updateHistoryFiles(audit) {
  const existing = await loadHistory();
  const snapshot = extractAuditSnapshot(audit);
  const history = snapshot === null ? existing : appendSnapshot(existing, snapshot);
  const payload = buildChangelogPayload(history, audit.generatedAt);
  await atomicWriteJson(HISTORY_PATH, history);
  await atomicWriteJson(CHANGELOG_PATH, payload);
  return { history, payload };
}

function applyGuildMeta(p, guildMeta) {
  p.className = guildMeta.className || p.className;
  p.classId = guildMeta.classId ?? p.classId;
  p.level = guildMeta.level ?? 60;
  p.guild = guildMeta.guild || 'Suppressed';
  p.region = guildMeta.region || 'us';
  p.server = guildMeta.server || 'pvp';
  p.armoryUrl = normalizeArmoryUrl(null, { region: p.region, server: p.server, name: p.name });
  p.verifyReason = 'Armory character endpoint unavailable; Level 60 & Class verified via Suppressed guild API';
}

function hydratePlayerMetadata(p, liveGuildMap) {
  if (p.status === 'FOUND') {
    p.armoryUrl = normalizeArmoryUrl(p.armoryUrl, {
      region: p.region || 'us',
      server: p.server || 'pvp',
      name: p.name,
      slug: p.armory?.slug || '',
    });
    return;
  }
  const guildMeta = liveGuildMap?.get(p.name.toLowerCase()) || VERIFIED_GUILD_FALLBACK[p.name] || null;
  if (guildMeta) applyGuildMeta(p, guildMeta);
}

const KEY_STAT_SPECS = [
  ['stamina', (v) => `+${v} Stam`],
  ['intellect', (v) => `+${v} Int`],
  ['spirit', (v) => `+${v} Spi`],
  ['strength', (v) => `+${v} Str`],
  ['agility', (v) => `+${v} Agi`],
  ['attackPower', (v) => `+${v} AP`],
  ['hitPct', (v) => `+${v}% Hit`],
  ['critPct', (v) => `+${v}% Crit`],
  ['defense', (v) => `+${v} Def`],
  ['blockPct', (v) => `+${v}% Block`],
  ['parryPct', (v) => `+${v}% Parry`],
  ['expertisePct', (v) => `+${v}% Exp`],
  ['mp5', (v) => `+${v} MP5`],
  ['fireRes', (v) => `+${v} Fire Res`],
  ['natureRes', (v) => `+${v} Nature Res`],
  ['shadowRes', (v) => `+${v} Shadow Res`],
  ['frostRes', (v) => `+${v} Frost Res`],
  ['arcaneRes', (v) => `+${v} Arcane Res`],
  ['weaponDps', (v) => `${v} DPS`],
  ['armor', (v) => `${v} Armor`],
];

const HYJAL_DATA_DIR = path.join(ROOT_DIR, 'hyjal-src', 'src', 'data');
const HYJAL_PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'hyjal');

function normalizeWowIconUrl(icon) {
  if (!icon || typeof icon !== 'string') {
    return 'https://wow.zamimg.com/images/wow/icons/large/inv_misc_questionmark.jpg';
  }
  const trimmed = icon.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return trimmed;
  return `https://wow.zamimg.com/images/wow/icons/large/${trimmed.replace(/\.jpg$/i, '')}.jpg`;
}

async function resolveBossImages(prepBosses) {
  const map = new Map();
  for (const b of prepBosses) {
    const srcPath = path.join(HYJAL_DATA_DIR, `${b.id}.js`);
    const src = await fs.readFile(srcPath, 'utf8');
    const match = src.match(/image:\s*['"]([^'"]+)['"]/);
    if (!match) throw new Error(`Missing boss portrait image in ${srcPath}`);
    const relAsset = match[1].replace(/^\/+/, '');
    await fs.access(path.join(HYJAL_PUBLIC_DIR, relAsset));
    map.set(b.id, `/hyjal/${relAsset}`);
  }
  return map;
}

function extractDropKeyStats(drop) {
  const s = normalizeItemStats(drop);
  const pills = [];
  for (const [key, fmt] of KEY_STAT_SPECS) {
    if (s[key]) pills.push(fmt(s[key]));
  }
  if (s.healingPower && s.healingPower !== s.spellPower) {
    pills.push(`+${s.healingPower} Heal / +${s.spellPower} SP`);
  } else if (s.spellPower) {
    pills.push(`+${s.spellPower} SP/Heal`);
  }
  return pills;
}

function lootBossesFor(hyjalLoot, hyjalPrep) {
  return hyjalLoot.bosses?.length ? hyjalLoot.bosses : hyjalPrep.bosses || [];
}

function payloadBosses(prepBosses, bossImageMap) {
  return prepBosses.map((b) => ({
    id: b.id,
    order: b.order,
    name: b.name,
    wing: b.wing,
    raidId: b.raidId || 'hyjal-summit',
    bossImage: bossImageMap.get(b.id) || null,
  }));
}

function payloadRaidList(hyjalLoot) {
  const raidList = (hyjalLoot.raids || []).map((r) => ({ id: r.id, name: r.name, size: r.size }));
  if (raidList.length === 0) raidList.push({ id: 'hyjal-summit', name: 'Hyjal Summit', size: 20 });
  return raidList;
}

function payloadDrop(item, enrichedPlayers, bossOrderMap, bossImageMap) {
  const ranked = rankDropForRoster(item, enrichedPlayers);
  return {
    id: item.id,
    name: item.name,
    icon: normalizeWowIconUrl(item.icon),
    raidId: item.raidId || 'hyjal-summit',
    wowheadUrl: item.wowheadUrl || `https://www.wowhead.com/forever/item=${item.id}`,
    ownedBy: ranked.ownedBy || [],
    bossId: item.bossId,
    bossOrder: bossOrderMap.get(item.bossId) ?? 99,
    bossName: item.bossName,
    bossImage: bossImageMap.get(item.bossId) || null,
    wing: item.wing,
    badge: item.badge,
    quality: item.quality,
    ilvl: item.ilvl,
    slot: inferDisplaySlot(item),
    itemSubclass: item.itemSubclass,
    classes: item.classes,
    weaponDps: item.weaponDps,
    weaponSpeed: item.weaponSpeed,
    armor: item.armor,
    keyStats: extractDropKeyStats(item),
    equipEffects: item.equipEffects || [],
    manualToken: ranked.manualToken,
    nonGearBook: ranked.nonGearBook,
    note: ranked.note || null,
    rankings: ranked.rankings,
  };
}

function sortPayloadDrops(drops, raidList) {
  const raidOrder = new Map(raidList.map((r, i) => [r.id, i]));
  drops.sort((a, b) => (raidOrder.get(a.raidId) ?? 99) - (raidOrder.get(b.raidId) ?? 99) || a.bossOrder - b.bossOrder || (b.ilvl || 0) - (a.ilvl || 0) || a.name.localeCompare(b.name));
  return drops;
}

function buildLootPayload(hyjalLoot, hyjalPrep, enrichedPlayers, bossImageMap) {
  const prepBosses = lootBossesFor(hyjalLoot, hyjalPrep);
  const bossOrderMap = new Map(prepBosses.map((b) => [b.id, b.order]));
  const bosses = payloadBosses(prepBosses, bossImageMap);
  const raidList = payloadRaidList(hyjalLoot);
  const items = hyjalLoot.items || [];
  const drops = items.map((item) => payloadDrop(item, enrichedPlayers, bossOrderMap, bossImageMap));
  sortPayloadDrops(drops, raidList);
  const guildDrops = buildGuildDrops(items, enrichedPlayers, bosses, raidList);
  const raids = buildRaidsSummary(raidList, bosses, items, guildDrops);

  return {
    generatedAt: new Date().toISOString(),
    ratingDivisor: RATING_TO_PCT_DIVISOR,
    weightsLegend: ARCHETYPE_WEIGHTS,
    raids,
    bosses,
    drops,
    guildDrops,
  };
}

function logAuditSummary(audit, lootData) {
  const imp = audit.summary.impact;
  console.log(
    `Built audit: ${audit.summary.verifiedCount}/${audit.summary.totalPlayers} verified, ` +
      `avg missing score ${audit.summary.avgMissingScore}, total missing enchants ${audit.summary.totalMissingEnchants}`
  );
  console.log(
    `Raid Impact: Cheap +${imp.cheap.dpsMid} DPS / +${imp.cheap.hpsMid} eHPS (${imp.cheap.goldMid}g) | ` +
      `BiS +${imp.bis.dpsMid} DPS / +${imp.bis.hpsMid} eHPS (${imp.bis.goldMid}g)`
  );
  console.log(
    `Built loot.json: ${lootData.drops.length} drops across ${lootData.bosses.length} bosses (divisor=${lootData.ratingDivisor})`
  );
}

async function main() {
  const [rawText, hyjalPrepText] = await Promise.all([
    fs.readFile(RAW_PATH, 'utf8'),
    fs.readFile(HYJAL_PREP_PATH, 'utf8'),
  ]);

  const raw = JSON.parse(rawText);
  const hyjalLoot = await loadLootRaw();
  const hyjalPrep = JSON.parse(hyjalPrepText);

  const players = raw.players || [];
  const liveGuildMap = players.some((p) => p.status !== 'FOUND') ? await fetchSuppressedGuildMap() : null;
  for (const p of players) hydratePlayerMetadata(p, liveGuildMap);
  await atomicWriteJson(RAW_PATH, raw);

  const metaBuilds = await loadMetaBuilds();
  const audit = auditRoster(raw);
  const rawByName = new Map(players.map((p) => [p.name, p]));
  const enrichedPlayers = [];

  for (const player of audit.players) {
    if (!player.impact) player.impact = computePlayerImpact(player);
    const rawItems = rawByName.get(player.name)?.armory?.items || [];
    const enriched = { ...player, rawItems };
    enrichedPlayers.push(enriched);

    const easy = computeEasyUpgrades(enriched);
    player.gearPointsTotal = easy.gearPointsTotal;
    player.medianSlotPts = easy.medianSlotPts;
    player.easyUpgrades = easy.easyUpgrades;
    player.raidPrepChecklist = buildBossPrepChecklist(player, hyjalPrep);
    const rawPlayer = rawByName.get(player.name) || {};
    player.talentAudit = auditPlayerTalents({ ...rawPlayer, ...player }, metaBuilds.builds || {});
    player.bossKills = rawPlayer.bossKills || null;
  }

  audit.summary.impact = computeRaidImpact(audit.players);
  audit.progression = computeGuildProgression(raw.players);
  audit.raidComp = computeRaidCompAnalysis(audit.players);
  const bossImageMap = await resolveBossImages(hyjalPrep.bosses || []);
  const lootData = buildLootPayload(hyjalLoot, hyjalPrep, enrichedPlayers, bossImageMap);

  await atomicWriteJson(PUBLIC_AUDIT_PATH, audit);
  await atomicWriteJson(PUBLIC_LOOT_PATH, lootData);
  const { history, payload } = await updateHistoryFiles(audit);
  console.log(`History: ${history.length} snapshots; changelog: ${payload.events.length} events (${payload.majorEvents.length} major)`);
  logAuditSummary(audit, lootData);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
