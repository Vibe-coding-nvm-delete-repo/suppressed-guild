import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

// router.js (and dom-helpers.js) load scoring.mjs via the browser absolute
// specifier '/src/scoring.mjs', which Node cannot resolve from disk. Load
// live copies of the public/js sources with that specifier rewritten to the
// real src/scoring.mjs file URL so the actual router logic is exercised.
async function importRouter() {
  const scoringUrl = pathToFileURL(path.join(ROOT_DIR, 'src', 'scoring.mjs')).href;
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'router-loot-'));
  const domHelperSrc = (await fs.readFile(path.join(ROOT_DIR, 'public', 'js', 'dom-helpers.js'), 'utf8'))
    .replaceAll('/src/scoring.mjs', scoringUrl);
  const domHelperPath = path.join(tmpDir, 'dom-helpers.mjs');
  await fs.writeFile(domHelperPath, domHelperSrc);
  const routerSrc = (await fs.readFile(path.join(ROOT_DIR, 'public', 'js', 'router.js'), 'utf8'))
    .replaceAll('/src/scoring.mjs', scoringUrl)
    .replaceAll('./dom-helpers.js', pathToFileURL(domHelperPath).href);
  const routerPath = path.join(tmpDir, 'router.mjs');
  await fs.writeFile(routerPath, routerSrc);
  return import(pathToFileURL(routerPath).href);
}

const { parseLootQuery, resolveRoute } = await importRouter();
const PLAYERS = [{ name: 'Test Mage', slug: 'test-mage' }];

test('parseLootQuery defaults to council/all for empty or missing query', () => {
  assert.deepEqual({ ...parseLootQuery('') }, { lootView: 'council', lootRaid: 'all' });
  assert.deepEqual({ ...parseLootQuery() }, { lootView: 'council', lootRaid: 'all' });
  assert.deepEqual({ ...parseLootQuery('?') }, { lootView: 'council', lootRaid: 'all' });
  assert.deepEqual({ ...parseLootQuery(null) }, { lootView: 'council', lootRaid: 'all' });
  assert.equal(parseLootQuery('').view, 'council');
  assert.equal(parseLootQuery('').raid, 'all');
});

test('parseLootQuery reads view and raid params', () => {
  assert.deepEqual({ ...parseLootQuery('?view=guild-drops') }, { lootView: 'guild-drops', lootRaid: 'all' });
  assert.deepEqual({ ...parseLootQuery('?view=by-boss&raid=barrow-deeps') }, { lootView: 'by-boss', lootRaid: 'barrow-deeps' });
  assert.deepEqual({ ...parseLootQuery('?view=council&raid=hyjal-summit') }, { lootView: 'council', lootRaid: 'hyjal-summit' });
  assert.deepEqual({ ...parseLootQuery('view=guild-drops&raid=barrow-deeps') }, { lootView: 'guild-drops', lootRaid: 'barrow-deeps' });
  assert.deepEqual({ ...parseLootQuery('/loot?view=by-boss&raid=hyjal-summit') }, { lootView: 'by-boss', lootRaid: 'hyjal-summit' });
});

test('parseLootQuery falls back safely to council/all for invalid params', () => {
  assert.deepEqual({ ...parseLootQuery('?view=bogus&raid=nope') }, { lootView: 'council', lootRaid: 'all' });
  assert.deepEqual({ ...parseLootQuery('?view=&raid=') }, { lootView: 'council', lootRaid: 'all' });
  assert.deepEqual({ ...parseLootQuery('?view=GUILD-DROPS&raid=All') }, { lootView: 'council', lootRaid: 'all' });
  assert.deepEqual({ ...parseLootQuery('?raid=barrow-deep') }, { lootView: 'council', lootRaid: 'all' });
  assert.deepEqual({ ...parseLootQuery('?view=by-boss&raid=bogus') }, { lootView: 'by-boss', lootRaid: 'all' });
});

test('resolveRoute resolves /loot variants from a path string', () => {
  const council = resolveRoute('/loot');
  assert.equal(council.view, 'tab');
  assert.equal(council.tab, 'loot');
  assert.equal(council.lootView, 'council');
  assert.equal(council.lootRaid, 'all');
  assert.equal(council.fallbackNotice, null);

  const guild = resolveRoute('/loot?view=guild-drops');
  assert.equal(guild.tab, 'loot');
  assert.equal(guild.lootView, 'guild-drops');
  assert.equal(guild.lootRaid, 'all');

  const byBoss = resolveRoute('/loot?view=by-boss&raid=barrow-deeps');
  assert.equal(byBoss.tab, 'loot');
  assert.equal(byBoss.lootView, 'by-boss');
  assert.equal(byBoss.lootRaid, 'barrow-deeps');

  assert.equal(resolveRoute('/loot/').lootView, 'council');
});

test('resolveRoute resolves /loot from players + pathname + search args', () => {
  const resolved = resolveRoute(PLAYERS, '/loot', '?view=guild-drops&raid=hyjal-summit');
  assert.equal(resolved.tab, 'loot');
  assert.equal(resolved.lootView, 'guild-drops');
  assert.equal(resolved.lootRaid, 'hyjal-summit');
});

test('resolveRoute falls back to council/all for invalid loot query params', () => {
  const resolved = resolveRoute('/loot?view=bogus&raid=nope');
  assert.equal(resolved.tab, 'loot');
  assert.equal(resolved.lootView, 'council');
  assert.equal(resolved.lootRaid, 'all');
  assert.equal(resolved.fallbackNotice, null);
});

test('resolveRoute resolves non-loot routes without loot fields', () => {
  assert.equal(resolveRoute('/').tab, 'home');
  assert.equal(resolveRoute('/roster').tab, 'roster');
  const raids = resolveRoute('/raids');
  assert.equal(raids.tab, 'raids');
  assert.equal(raids.raidsSubTab, 'overview');
  assert.equal(resolveRoute('/raids/analysis').raidsSubTab, 'analysis');
  assert.equal(resolveRoute('/raids').lootView, undefined);
  assert.equal(resolveRoute('/raids').lootRaid, undefined);
});

test('resolveRoute falls back to home for unknown routes and resolves profiles', () => {
  const unknown = resolveRoute('/definitely-not-a-route-xyz');
  assert.equal(unknown.view, 'tab');
  assert.equal(unknown.tab, 'home');
  assert.match(unknown.fallbackNotice, /was not found/);

  const profile = resolveRoute(PLAYERS, '/player/test-mage');
  assert.equal(profile.view, 'profile');
  assert.equal(profile.player.name, 'Test Mage');
  assert.equal(resolveRoute(PLAYERS, '/test-mage').view, 'profile');
});
