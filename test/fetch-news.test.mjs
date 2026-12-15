import test from 'node:test';
import assert from 'node:assert/strict';
import {
  stripHtml,
  parseWowheadRss,
  parseBlizzardTrackerJson,
  parseBlizzardRss,
  checkServerStatus,
} from '../scripts/fetch-news.mjs';
import { getWeeklyResetText, formatServerTimePT } from '../public/js/shell-clock.js';

test('stripHtml decodes entities, strips tags, and removes Continue reading tail', () => {
  const raw = 'Blizzard posted &lt;strong&gt;Hyjal&lt;/strong&gt; fixes!&lt;br&gt;&lt;a href="#"&gt;Continue reading »&lt;/a&gt;';
  assert.equal(stripHtml(raw), 'Blizzard posted Hyjal fixes!');
});

test('parseWowheadRss prioritizes WoW Forever/Classic/Hyjal items first and keeps top 10', () => {
  const itemsXml = Array.from({ length: 12 }, (_, idx) => {
    const isForever = idx === 11;
    const isClassic = idx === 10;
    const title = isForever
      ? 'WoW Forever Hyjal Summit Hotfixes'
      : isClassic
        ? 'Classic Era Blue Post Summary'
        : `Retail Patch Note #${idx + 1}`;
    return `
      <item>
        <title>${title}</title>
        <link>https://www.wowhead.com/news=${idx + 1}</link>
        <description>&lt;p&gt;Details for ${title}&lt;/p&gt;</description>
        <category>${isForever ? 'Forever' : 'Retail'}</category>
        <pubDate>Tue, 15 Dec 2026 12:00:00 GMT</pubDate>
      </item>
    `;
  }).join('\n');

  const parsed = parseWowheadRss(`<rss><channel>${itemsXml}</channel></rss>`, 10);
  assert.equal(parsed.length, 10);
  assert.equal(parsed[0].title, 'WoW Forever Hyjal Summit Hotfixes');
  assert.deepEqual(parsed[0].tags, ['Forever', 'Hyjal', 'Hotfix']);
  assert.equal(parsed[1].title, 'Classic Era Blue Post Summary');
  assert.deepEqual(parsed[1].tags, ['Classic', 'Blue Post']);
});

test('parseBlizzardTrackerJson maps top 10 posts with full links and plain excerpts', () => {
  const payload = {
    posts: [
      {
        topic_title: 'Classic Hotfixes Dec 15',
        username: 'Kaivax',
        url: '/t/classic-hotfixes/123/1',
        created_at: '2026-12-15T18:00:00.000Z',
        excerpt: 'Greetings! &hellip; <b>Fixed</b> boss reset.',
      },
    ],
  };
  const posts = parseBlizzardTrackerJson(payload, 10);
  assert.equal(posts.length, 1);
  assert.equal(posts[0].title, 'Classic Hotfixes Dec 15');
  assert.equal(posts[0].author, 'Kaivax');
  assert.equal(posts[0].link, 'https://us.forums.blizzard.com/en/wow/t/classic-hotfixes/123/1');
  assert.equal(posts[0].excerpt, 'Greetings! ... Fixed boss reset.');
});

test('parseBlizzardRss parses fallback Classic RSS items', () => {
  const xml = `
    <rss><channel><item>
      <title>Classic Realm Maintenance</title>
      <link>https://us.forums.blizzard.com/en/wow/t/maint/1</link>
      <dc:creator>Linxy</dc:creator>
      <pubDate>Tue, 15 Dec 2026 15:00:00 GMT</pubDate>
      <description>&lt;p&gt;Scheduled maintenance complete.&lt;/p&gt;</description>
    </item></channel></rss>
  `;
  const posts = parseBlizzardRss(xml, 10);
  assert.equal(posts.length, 1);
  assert.equal(posts[0].author, 'Linxy');
  assert.equal(posts[0].excerpt, 'Scheduled maintenance complete.');
});

test('checkServerStatus distinguishes online, degraded, and offline responses', async () => {
  const okRes = await checkServerStatus('https://example.test/ok', async () => ({
    ok: true,
    json: async () => ({ found: 1, results: [{ profile: { id: 1, name: 'Tatertot' } }] }),
  }));
  assert.equal(okRes.status, 'online');
  assert.equal(okRes.label, 'Online');

  const degradedRes = await checkServerStatus('https://example.test/deg', async () => ({ ok: false, status: 503 }));
  assert.equal(degradedRes.status, 'degraded');

  const offlineRes = await checkServerStatus('https://example.test/off', async () => {
    throw new Error('ECONNREFUSED');
  });
  assert.equal(offlineRes.status, 'offline');
});

test('shell-clock helpers format PT time and weekly Tuesday 15:00 UTC reset countdown', () => {
  const mon = new Date('2026-12-14T15:00:00.000Z');
  assert.equal(getWeeklyResetText(mon), 'Reset in 1d 0h');

  const tueAfter = new Date('2026-12-15T16:00:00.000Z');
  assert.equal(getWeeklyResetText(tueAfter), 'Reset in 6d 23h');

  assert.match(formatServerTimePT(mon), /PT$/);
});
