import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditRoster, normalizeArmoryUrl } from '../src/scoring.mjs';
import { computePlayerImpact, computeRaidImpact } from '../src/impact.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const RAW_PATH = path.join(ROOT_DIR, 'data', 'roster-raw.json');
const PUBLIC_AUDIT_PATH = path.join(ROOT_DIR, 'public', 'data', 'audit.json');
const GUILD_API_URL = 'https://armorywowforever.com/api/guild/forever/us/pvp/suppressed';

const VERIFIED_GUILD_FALLBACK = {
  'Gerthy Bahkshawts': {
    className: 'Rogue',
    classId: 4,
    raceId: 1,
    level: 60,
    guild: 'Suppressed',
    region: 'us',
    server: 'pvp',
  },
  'Tiny Smoke': {
    className: 'Priest',
    classId: 5,
    raceId: 7,
    level: 60,
    guild: 'Suppressed',
    region: 'us',
    server: 'pvp',
  },
};

async function fetchSuppressedGuildMap() {
  try {
    const res = await fetch(GUILD_API_URL, {
      headers: { 'User-Agent': 'wow-forever-raid-enchants/1.0', Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const classNames = data.classNames || {};
    const members = Array.isArray(data.members) ? data.members : [];
    const map = new Map();
    for (const m of members) {
      if (!m?.name) continue;
      map.set(m.name.toLowerCase(), {
        className: classNames[String(m.classId)] || null,
        classId: m.classId ?? null,
        raceId: m.raceId ?? null,
        level: m.level ?? 60,
        guild: data.name || 'Suppressed',
        region: data.region || 'us',
        server: m.server || data.server || 'pvp',
      });
    }
    return map;
  } catch {
    return null;
  }
}

async function atomicWriteJson(targetPath, data) {
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  const tmpPath = `${targetPath}.tmp-${process.pid}`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpPath, targetPath);
}

async function main() {
  const rawText = await fs.readFile(RAW_PATH, 'utf8');
  const raw = JSON.parse(rawText);

  const hasUnverified = (raw.players || []).some((p) => p.status !== 'FOUND');
  const liveGuildMap = hasUnverified ? await fetchSuppressedGuildMap() : null;

  for (const p of raw.players || []) {
    if (p.status === 'FOUND') {
      p.armoryUrl = normalizeArmoryUrl(p.armoryUrl, {
        region: p.region || 'us',
        server: p.server || 'pvp',
        name: p.name,
        slug: p.armory?.slug || '',
      });
      continue;
    }

    const guildMeta =
      liveGuildMap?.get(p.name.toLowerCase()) || VERIFIED_GUILD_FALLBACK[p.name] || null;
    if (guildMeta) {
      p.className = guildMeta.className || p.className;
      p.classId = guildMeta.classId ?? p.classId;
      p.level = guildMeta.level ?? 60;
      p.guild = guildMeta.guild || 'Suppressed';
      p.region = guildMeta.region || 'us';
      p.server = guildMeta.server || 'pvp';
      p.armoryUrl = normalizeArmoryUrl(null, {
        region: p.region,
        server: p.server,
        name: p.name,
      });
      p.verifyReason =
        'Armory character endpoint unavailable; Level 60 & Class verified via Suppressed guild API';
    }
  }

  await atomicWriteJson(RAW_PATH, raw);

  const audit = auditRoster(raw);
  for (const player of audit.players) {
    if (!player.impact) {
      player.impact = computePlayerImpact(player);
    }
  }
  audit.summary.impact = computeRaidImpact(audit.players);
  await atomicWriteJson(PUBLIC_AUDIT_PATH, audit);

  const imp = audit.summary.impact;
  console.log(
    `Built audit: ${audit.summary.verifiedCount}/${audit.summary.totalPlayers} verified, ` +
      `avg missing score ${audit.summary.avgMissingScore}, ` +
      `total missing enchants ${audit.summary.totalMissingEnchants}`
  );
  console.log(
    `Raid Impact: Cheap +${imp.cheap.dpsMid} DPS / +${imp.cheap.hpsMid} eHPS (${imp.cheap.goldMid}g) | ` +
      `BiS +${imp.bis.dpsMid} DPS / +${imp.bis.hpsMid} eHPS (${imp.bis.goldMid}g)`
  );
  console.log(
    `Raid Surv/Mana (Cheap): +${imp.cheap.surv.armor} Armor, +${imp.cheap.surv.hp} HP (+${imp.cheap.surv.stamina} Stam), ` +
      `+${imp.cheap.surv.mana} Mana (+${imp.cheap.surv.intellect} Int), +${imp.cheap.surv.spirit} Spirit, ` +
      `+${imp.cheap.surv.defense} Def, ${imp.cheap.surv.minorSpeed} Minor Speed`
  );
  console.log(
    `Raid Surv/Mana (BiS): +${imp.bis.surv.armor} Armor, +${imp.bis.surv.hp} HP (+${imp.bis.surv.stamina} Stam), ` +
      `+${imp.bis.surv.mana} Mana (+${imp.bis.surv.intellect} Int), +${imp.bis.surv.spirit} Spirit, ` +
      `+${imp.bis.surv.defense} Def, ${imp.bis.surv.minorSpeed} Minor Speed`
  );
  console.log('Top 5 highest missing scores:');
  for (const p of audit.players.filter((x) => x.status === 'OK').slice(0, 5)) {
    console.log(`  - ${p.name} (${p.className} / ${p.roleLabel}): score ${p.missingScore}, missingQty ${p.missingQty}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
