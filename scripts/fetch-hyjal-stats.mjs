import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_PATH = path.join(ROOT, 'public', 'data', 'hyjal-stats.json');
const BASE_URL = 'https://talentsforever.com/raids/hyjal-summit';

const BOSS_SLUGS = [
  { id: 'bandalar', order: 1, name: 'Bandalar, Summit Guardian', slug: 'bandalar' },
  { id: 'old-gloomlurker', order: 2, name: 'Old Gloomlurker', slug: 'old-gloomlurker' },
  { id: 'gharalis', order: 3, name: 'Gharalis the Abyssal', slug: 'gharalis-the-abyssal' },
  { id: 'kathris', order: 4, name: 'Kathris the Haunted', slug: 'kathris-the-haunted' },
  { id: 'ancient-of-decay', order: 5, name: 'Ancient of Decay', slug: 'ancient-of-decay' },
  { id: 'time-lost-battalion', order: 6, name: 'Time-Lost Battalion', slug: 'time-lost-battalion' },
  { id: 'sylvestris', order: 7, name: 'Sylvestris Dusksong', slug: 'sylvestris-dusksong' },
  { id: 'anara', order: 8, name: 'Anara Chillwind', slug: 'anara-chillwind' },
  { id: 'elder-minderel', order: 9, name: 'Elder Minderel', slug: 'elder-minderel' },
  { id: 'tracker-stillwind', order: 10, name: 'Tracker Stillwind', slug: 'tracker-stillwind' },
  { id: 'council-of-thorns', order: 11, name: 'Council of Thorns', slug: 'council-of-thorns' },
  { id: 'nythus', order: 12, name: 'Nythus the Dreambound', slug: 'nythus-the-dreambound' },
  { id: 'the-wild-king', order: 13, name: 'The Wild King (Valdrus Blackthorne)', slug: 'the-wild-king' },
];

function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&lsquo;|&rsquo;/g, "'")
    .replace(/&ndash;/g, '-')
    .replace(/&mdash;/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

function toInt(val) {
  if (val == null) return null;
  const n = Number.parseInt(String(val).replace(/,/g, ''), 10);
  return Number.isFinite(n) ? n : null;
}

function getDifficultyTier(wipePct) {
  if (wipePct == null) return 'Unknown';
  if (wipePct <= 35) return 'Easy';
  if (wipePct <= 60) return 'Moderate';
  if (wipePct <= 78) return 'Hard';
  if (wipePct <= 86) return 'Very Hard';
  return 'Wall';
}

function parseDifficultyRank(text) {
  if (/the easiest of the 13/i.test(text)) return 13;
  if (/(?:tied for )?the hardest of the 13/i.test(text)) return 1;
  const m = text.match(/the (\d+)(?:st|nd|rd|th) hardest of the 13/i);
  return m ? toInt(m[1]) : null;
}

function parseNerfSummary(html) {
  const m = html.match(/<div class="bdnerf">([\s\S]*?)<\/div>/i);
  if (!m) return null;
  const items = [...m[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((x) => stripHtml(x[1]));
  return items.length ? items.join('; ') : null;
}

function parseWorldFirst(text) {
  const m = text.match(/the fastest kill\s+(?:The guild\s+[“"]([^”"]+)[”"]|([A-Z][\w\s'’-]{1,35}?))\s+got the first kill on [^,]+,\s*[^,]+,\s*in\s*(\d+:\d+)/i);
  if (!m) return { guild: null, time: null };
  const guild = (m[1] || m[2] || '').trim().replace(/^The guild\s+/i, '');
  return { guild: guild || null, time: m[3] || null };
}

function parseTopDeaths(html) {
  const hitsSection = html.split(/class="bdhits"/i)[1] || '';
  const items = [...hitsSection.matchAll(/<li class="bdhit">([\s\S]*?)<\/li>/gi)];
  const out = [];
  for (const item of items.slice(0, 3)) {
    const block = item[1];
    const nameMatch = block.match(/<h3>([\s\S]*?)<\/h3>/i);
    const deathsMatch = block.match(/<b>([\d,]+)<\/b>\s*deaths in wipes,\s*and the first death in\s*<b>([\d,]+)<\/b>\s*of the\s*([\d,]+)\s*wipes/i);
    const dmgMatch = block.match(/<b>(\d+)%<\/b>\s*of all the damage/i);
    if (!nameMatch || !deathsMatch) continue;
    out.push({
      name: stripHtml(nameMatch[1]),
      deaths: toInt(deathsMatch[1]),
      firstDeaths: toInt(deathsMatch[2]),
      totalWipes: toInt(deathsMatch[3]),
      dmgSharePct: dmgMatch ? toInt(dmgMatch[1]) : null,
    });
  }
  return out;
}

function parseBossPage(meta, html, totalLoggingGuilds) {
  const text = stripHtml(html);
  const guildsCleared = toInt(text.match(/(\d[\d,]*)\s+guilds have killed it in all/i)?.[1]);
  const guildClearPct =
    guildsCleared != null && totalLoggingGuilds
      ? Math.round((guildsCleared / totalLoggingGuilds) * 1000) / 10
      : null;

  const wipePctPostNerf = toInt(text.match(/(\d+)%\s+of pulls on .*? end in a wipe now/i)?.[1]);
  const wipePctPreNerf = toInt(text.match(/Before the nerfs\s+(\d+)%/i)?.[1]);
  const wipeDelta =
    wipePctPostNerf != null && wipePctPreNerf != null ? wipePctPostNerf - wipePctPreNerf : null;

  const pullsMatch = text.match(/Before:\s*(\d+)\s+wipes to\s+(\d+)\s+kills.*?Since:\s*(\d+)\s+to\s+(\d+)/i);
  const preNerfWipes = pullsMatch ? toInt(pullsMatch[1]) : null;
  const preNerfKills = pullsMatch ? toInt(pullsMatch[2]) : null;
  const postNerfWipes = pullsMatch ? toInt(pullsMatch[3]) : null;
  const postNerfKills = pullsMatch ? toInt(pullsMatch[4]) : null;

  const killMatch = text.match(/(\d+:\d+)\s+a typical kill\s*\(([^)]+)\)/i);
  const fastestKillTime = text.match(/(\d+:\d+)\s+the fastest kill/i)?.[1] || null;
  const worldFirst = parseWorldFirst(text);

  return {
    id: meta.id,
    order: meta.order,
    name: meta.name,
    slug: meta.slug,
    guildsCleared,
    guildClearPct,
    wipePctPostNerf,
    wipePctPreNerf,
    wipeDelta,
    postNerfWipes,
    postNerfKills,
    preNerfWipes,
    preNerfKills,
    difficultyRank: parseDifficultyRank(text),
    difficultyTier: getDifficultyTier(wipePctPostNerf),
    typicalKillTime: killMatch ? killMatch[1] : null,
    killTimeRange: killMatch ? killMatch[2] : null,
    fastestKillTime,
    worldFirstGuild: worldFirst.guild,
    worldFirstTime: worldFirst.time,
    nerfSummary: parseNerfSummary(html),
    topDeaths: parseTopDeaths(html),
  };
}

function fillMissingRanks(bosses) {
  const sorted = [...bosses].sort((a, b) => {
    const wDiff = (b.wipePctPostNerf ?? -1) - (a.wipePctPostNerf ?? -1);
    if (wDiff !== 0) return wDiff;
    return (a.guildClearPct ?? 100) - (b.guildClearPct ?? 100);
  });
  sorted.forEach((b, idx) => {
    if (b.difficultyRank == null) b.difficultyRank = idx + 1;
  });
}

async function main() {
  const mainRes = await fetch(BASE_URL);
  if (!mainRes.ok) throw new Error(`Failed main page: ${mainRes.status}`);
  const mainText = stripHtml(await mainRes.text());
  const totalLoggingGuilds = toInt(mainText.match(/(\d[\d,]*)\s+guilds logging it/i)?.[1]) || 2789;

  const bossPages = await Promise.all(
    BOSS_SLUGS.map(async (meta) => {
      const res = await fetch(`${BASE_URL}/${meta.slug}`);
      if (!res.ok) throw new Error(`Failed ${meta.slug}: ${res.status}`);
      return parseBossPage(meta, await res.text(), totalLoggingGuilds);
    })
  );

  fillMissingRanks(bossPages);

  const bosses = {};
  for (const b of bossPages) {
    bosses[b.id] = b;
  }

  const payload = {
    fetchedAt: new Date().toISOString(),
    source: 'talentsforever.com / WoW Forever Progress',
    logWindow: '11-14 Dec 2026 (Post-Nerf)',
    totalLoggingGuilds,
    bosses,
  };

  await fs.mkdir(path.dirname(OUT_PATH), { recursive: true });
  await fs.writeFile(OUT_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(`Saved ${bossPages.length} bosses to ${OUT_PATH} (${totalLoggingGuilds} guilds)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
