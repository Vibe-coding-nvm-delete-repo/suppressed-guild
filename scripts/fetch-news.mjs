import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DEFAULT_OUT_PATH = path.join(ROOT_DIR, 'public', 'data', 'news.json');

export const WOWHEAD_RSS_URL = 'https://www.wowhead.com/news/rss/all';
export const BLIZZARD_TRACKER_JSON_URL = 'https://us.forums.blizzard.com/en/wow/groups/blizzard-tracker/posts.json';
export const BLIZZARD_CLASSIC_RSS_URL = 'https://us.forums.blizzard.com/en/wow/c/wow-classic/172.rss';
export const SERVER_STATUS_PROBE_URL =
  'https://forever-armory-api.jack-taylor1809.workers.dev/api/character?q=Tatertot%20Surprise&region=us';

const FETCH_TIMEOUT_MS = 10000;
const USER_AGENT = 'SuppressedGuildSync/1.0 (+https://suppressed-guild.pages.dev)';

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  hellip: '...',
  raquo: '>>',
  laquo: '<<',
  mdash: '-',
  ndash: '-',
  rsquo: "'",
  lsquo: "'",
  rdquo: '"',
  ldquo: '"',
};

const TAG_RULES = [
  { label: 'Forever', weight: 5, re: /\bforever\b/i },
  { label: 'Hyjal', weight: 4, re: /\bhyjal\b/i },
  { label: 'Classic', weight: 3, re: /\bclassic\b/i },
  { label: 'Hotfix', weight: 2, re: /\bhotfix(?:es)?\b/i },
  { label: 'Blue Post', weight: 1, re: /\bblue\s+post\b/i },
];

export function decodeEntities(text) {
  return String(text ?? '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&([a-z]+);/gi, (full, name) => NAMED_ENTITIES[name.toLowerCase()] ?? full);
}

export function stripHtml(raw, maxLen = 200) {
  const decoded = decodeEntities(decodeEntities(raw));
  const plain = decoded
    .replace(/<[^>]*>/g, ' ')
    .replace(/Continue reading\s*(?:»|>>)?\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (plain.length <= maxLen) return plain;
  return `${plain.slice(0, maxLen - 3).trimEnd()}...`;
}

function extractXmlTag(block, tagName) {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)</${tagName}>`, 'i');
  const match = block.match(re);
  return match ? match[1].trim() : '';
}

function detectWowheadTags(title, excerpt, category) {
  const hay = `${title} ${excerpt} ${category}`;
  const tags = [];
  let priority = 0;
  for (const rule of TAG_RULES) {
    if (rule.re.test(hay)) {
      tags.push(rule.label);
      priority += rule.weight;
    }
  }
  return { tags, priority };
}

function toIsoDate(rawDate) {
  if (!rawDate) return null;
  const parsed = new Date(rawDate);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function parseWowheadRss(xml, maxItems = 10) {
  const items = [];
  const itemRe = /<item>([\s\S]*?)<\/item>/gi;
  let match;
  while ((match = itemRe.exec(String(xml ?? ''))) !== null) {
    const block = match[1];
    const title = stripHtml(extractXmlTag(block, 'title'), 160);
    const link = decodeEntities(extractXmlTag(block, 'link')).trim();
    const pubDateRaw = extractXmlTag(block, 'pubDate');
    const category = stripHtml(extractXmlTag(block, 'category'), 40);
    const excerpt = stripHtml(extractXmlTag(block, 'description'), 200);
    if (!title || !link) continue;
    const { tags, priority } = detectWowheadTags(title, excerpt, category);
    items.push({
      title,
      link,
      pubDate: toIsoDate(pubDateRaw) || pubDateRaw,
      category: category || 'News',
      tags,
      excerpt,
      _priority: priority,
      _idx: items.length,
    });
  }
  return items
    .sort((a, b) => (b._priority - a._priority) || (a._idx - b._idx))
    .slice(0, maxItems)
    .map(({ _priority, _idx, ...rest }) => rest);
}

function buildBlizzardPostLink(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url) return 'https://us.forums.blizzard.com/en/wow/groups/blizzard-tracker';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `https://us.forums.blizzard.com/en/wow${url.startsWith('/') ? '' : '/'}${url}`;
}

const BLUE_TAG_RULES = [
  { label: 'Forever', weight: 10, re: /\bforever\b/i },
  { label: 'Hyjal', weight: 8, re: /\bhyjal\b/i },
  { label: 'Hotfix', weight: 5, re: /\bhotfix(?:es)?\b/i },
  { label: 'Classic', weight: 3, re: /\bclassic\b/i },
];
const RETAIL_PTR_RE = /\b(?:burning crusade|sunwell|midnight|worldcore|ptr)\b/i;

function detectBluePostTags(title, excerpt) {
  const hay = `${title} ${excerpt}`;
  const tags = [];
  let priority = 0;
  for (const rule of BLUE_TAG_RULES) {
    if (rule.re.test(hay)) {
      tags.push(rule.label);
      priority += rule.weight;
    }
  }
  if (RETAIL_PTR_RE.test(hay) && !/\bforever\b/i.test(hay)) {
    priority -= 6;
  }
  if (tags.length === 0) tags.push('Blizzard');
  return { tags, priority };
}

function sortAndSliceBluePosts(posts, maxItems) {
  return posts
    .sort((a, b) => (b._priority - a._priority) || (a._idx - b._idx))
    .slice(0, maxItems)
    .map(({ _priority, _idx, ...rest }) => rest);
}

export function parseBlizzardTrackerJson(data, maxItems = 10) {
  const posts = Array.isArray(data?.posts) ? data.posts : [];
  const mapped = posts.slice(0, 60).map((post, idx) => {
    const title = stripHtml(post.topic_title || post.title || 'Blizzard Dev Post', 160);
    const author = stripHtml(post.user?.name || post.name || post.username || 'Blizzard', 60);
    const link = buildBlizzardPostLink(post.url);
    const pubDate = toIsoDate(post.created_at) || post.created_at || '';
    const excerpt = stripHtml(post.excerpt || '', 200);
    const { tags, priority } = detectBluePostTags(title, excerpt);
    return { title, author, link, pubDate, tags, excerpt, _priority: priority, _idx: idx };
  });
  return sortAndSliceBluePosts(mapped, maxItems);
}

export function parseBlizzardRss(xml, maxItems = 10) {
  const items = [];
  const itemRe = /<item>([\s\S]*?)<\/item>/gi;
  let match;
  while ((match = itemRe.exec(String(xml ?? ''))) !== null) {
    const block = match[1];
    const title = stripHtml(extractXmlTag(block, 'title'), 160);
    const link = decodeEntities(extractXmlTag(block, 'link')).trim();
    const author = stripHtml(extractXmlTag(block, 'dc:creator') || extractXmlTag(block, 'author') || 'Blizzard', 60);
    const pubDateRaw = extractXmlTag(block, 'pubDate');
    const excerpt = stripHtml(extractXmlTag(block, 'description'), 200);
    if (!title || !link) continue;
    const { tags, priority } = detectBluePostTags(title, excerpt);
    items.push({
      title,
      author,
      link,
      pubDate: toIsoDate(pubDateRaw) || pubDateRaw,
      tags,
      excerpt,
      _priority: priority,
      _idx: items.length,
    });
  }
  return sortAndSliceBluePosts(items, maxItems);
}

async function fetchWithTimeout(url, fetchImpl = fetch, accept = '*/*') {
  const res = await fetchImpl(url, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: {
      'User-Agent': USER_AGENT,
      Accept: accept,
    },
  });
  return res;
}

export async function checkServerStatus(probeUrl = SERVER_STATUS_PROBE_URL, fetchImpl = fetch) {
  const checkedAt = new Date().toISOString();
  try {
    const res = await fetchWithTimeout(probeUrl, fetchImpl, 'application/json');
    if (!res.ok) {
      return { realm: 'US PvP', region: 'US', status: 'degraded', label: 'Degraded', checkedAt };
    }
    const payload = await res.json();
    const profile = payload?.results?.[0]?.profile;
    const valid = Boolean(payload?.found >= 1 && profile?.id && profile?.name);
    return valid
      ? { realm: 'US PvP', region: 'US', status: 'online', label: 'Online', checkedAt }
      : { realm: 'US PvP', region: 'US', status: 'degraded', label: 'Degraded', checkedAt };
  } catch {
    return { realm: 'US PvP', region: 'US', status: 'offline', label: 'Offline', checkedAt };
  }
}

async function readExistingFallback(outPath) {
  try {
    const raw = await fs.readFile(outPath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function fetchWowheadSafe(fetchImpl, fallbackItems) {
  try {
    const res = await fetchWithTimeout(WOWHEAD_RSS_URL, fetchImpl, 'application/rss+xml, application/xml, text/xml');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const items = parseWowheadRss(await res.text(), 10);
    if (items.length === 0) throw new Error('Empty Wowhead RSS');
    return { items, source: 'wowhead-rss', ok: true };
  } catch (err) {
    return { items: fallbackItems || [], source: 'fallback', ok: false, error: err.message };
  }
}

async function fetchBluePostsSafe(fetchImpl, fallbackPosts) {
  try {
    const res = await fetchWithTimeout(BLIZZARD_TRACKER_JSON_URL, fetchImpl, 'application/json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const posts = parseBlizzardTrackerJson(await res.json(), 10);
    if (posts.length === 0) throw new Error('Empty Blue Tracker JSON');
    return { posts, source: 'blizzard-tracker-json', ok: true };
  } catch {
    try {
      const rssRes = await fetchWithTimeout(BLIZZARD_CLASSIC_RSS_URL, fetchImpl, 'application/rss+xml, text/xml');
      if (!rssRes.ok) throw new Error(`HTTP ${rssRes.status}`);
      const posts = parseBlizzardRss(await rssRes.text(), 10);
      if (posts.length === 0) throw new Error('Empty Classic RSS');
      return { posts, source: 'blizzard-classic-rss', ok: true };
    } catch (err) {
      return { posts: fallbackPosts || [], source: 'fallback', ok: false, error: err.message };
    }
  }
}

export async function fetchNewsData({ outPath = DEFAULT_OUT_PATH, fetchImpl = fetch } = {}) {
  const existing = await readExistingFallback(outPath);
  const [wowheadRes, blueRes, serverStatus] = await Promise.all([
    fetchWowheadSafe(fetchImpl, existing?.wowheadNews),
    fetchBluePostsSafe(fetchImpl, existing?.bluePosts),
    checkServerStatus(SERVER_STATUS_PROBE_URL, fetchImpl),
  ]);

  const payload = {
    fetchedAt: new Date().toISOString(),
    serverStatus,
    wowheadSource: wowheadRes.source,
    blueSource: blueRes.source,
    wowheadNews: wowheadRes.items,
    bluePosts: blueRes.posts,
  };

  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  return payload;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  fetchNewsData()
    .then((data) => {
      console.log(
        `Fetched news.json: server=${data.serverStatus.status} (${data.serverStatus.label}), ` +
          `wowhead=${data.wowheadNews.length} (${data.wowheadSource}), ` +
          `bluePosts=${data.bluePosts.length} (${data.blueSource})`
      );
    })
    .catch((err) => {
      console.error('fetch-news failed:', err);
      process.exit(1);
    });
}
