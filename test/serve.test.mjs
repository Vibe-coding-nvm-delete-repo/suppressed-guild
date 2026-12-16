import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createServer } from '../scripts/serve.mjs';

function rawHttpGet(port, rawPath) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: rawPath, method: 'GET' }, (res) => {
      res.resume();
      res.on('end', () => resolve(res.statusCode));
    });
    req.on('error', reject);
    req.end();
  });
}

async function fetchRoute(baseUrl, route) {
  const res = await fetch(`${baseUrl}${route}`);
  assert.equal(res.status, 200, `Expected 200 for ${route}`);
  const body = await res.text();
  assert.ok(body.length > 0, `Expected non-empty body for ${route}`);
  return { res, body };
}

async function assertAssetRoute(baseUrl, route) {
  await fetchRoute(baseUrl, route);
}

async function assertHtmlRoute(baseUrl, route) {
  const { res, body } = await fetchRoute(baseUrl, route);
  assert.match(res.headers.get('content-type') || '', /text\/html/i, `Expected HTML content-type for ${route}`);
  assert.match(body, /<title>.*<\/title>/i, `Expected SPA index.html for ${route}`);
  return body;
}

async function assertNewsRoute(baseUrl, route) {
  const { body } = await fetchRoute(baseUrl, route);
  const news = JSON.parse(body);
  assert.ok(news.serverStatus?.realm === 'US PvP', 'Expected serverStatus.realm in news.json');
  assert.ok(Array.isArray(news.wowheadNews), 'Expected wowheadNews array in news.json');
  assert.ok(Array.isArray(news.bluePosts), 'Expected bluePosts array in news.json');
}

async function assertChangelogRoute(baseUrl, route) {
  const { res, body } = await fetchRoute(baseUrl, route);
  const changelog = JSON.parse(body);
  assert.match(res.headers.get('content-type') || '', /application\/json/i, 'Expected JSON for changelog.json');
  assert.ok(Array.isArray(changelog.events), 'Expected events array in changelog.json');
  assert.ok(Array.isArray(changelog.majorEvents), 'Expected majorEvents array in changelog.json');
}

test('static server serves dashboard assets and blocks path traversal and non-public files', async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    for (const urlPath of [
      '/css/base.css',
      '/css/tables.css',
      '/css/profile.css',
      '/css/infographics.css',
      '/css/loot.css',
      '/css/raids.css',
      '/css/home.css',
      '/app.js',
      '/js/dom-helpers.js',
      '/js/router.js',
      '/js/shell-clock.js',
      '/js/home-view.js',
      '/js/roster-view.js',
      '/js/impact-view.js',
      '/js/loot-view.js',
      '/js/raids-view.js',
      '/js/profile-view.js',
      '/js/profile-prep-view.js',
      '/js/matrix-catalog-view.js',
      '/src/scoring.mjs',
      '/src/catalog.mjs',
      '/src/loot-weights.mjs',
      '/src/loot-scoring.mjs',
      '/data/audit.json',
      '/data/loot.json',
    ]) {
      await assertAssetRoute(base, urlPath);
    }

    for (const urlPath of [
      '/roster',
      '/impact',
      '/loot',
      '/matrix',
      '/enchants',
      '/changelog',
      '/raids',
      '/mana-check',
      '/fallen-leaf',
    ]) {
      await assertHtmlRoute(base, urlPath);
    }

    const homeBody = await assertHtmlRoute(base, '/');
    assert.match(homeBody, /id="panel-home"/, 'Expected #panel-home on /');
    assert.match(homeBody, /sg-top-utility/, 'Expected slim top utility bar on /');
    assert.match(homeBody, /sg-breadcrumb-bar/, 'Expected breadcrumb strip on /');

    await assertNewsRoute(base, '/data/news.json');
    await assertChangelogRoute(base, '/data/changelog.json');

    for (const legacyPath of ['/hyjal', '/hyjal/']) {
      const redirectRes = await fetch(`${base}${legacyPath}`, { redirect: 'manual' });
      assert.equal(redirectRes.status, 301, `Expected 301 for ${legacyPath}, got ${redirectRes.status}`);
      assert.equal(redirectRes.headers.get('location'), '/raids/hyjal', `Expected ${legacyPath} to redirect to /raids/hyjal`);
    }

    for (const hyjalRoute of ['/raids/hyjal', '/raids/hyjal/']) {
      const hyjalIndexRes = await fetch(`${base}${hyjalRoute}`);
      assert.equal(hyjalIndexRes.status, 200, `Expected 200 for ${hyjalRoute}`);
      const hyjalHtml = await hyjalIndexRes.text();
      assert.match(hyjalHtml, /Bandalar, Summit Guardian/, `Expected Bandalar, Summit Guardian in ${hyjalRoute} HTML`);
      assert.match(hyjalHtml, /sg-top-utility/, `Expected Top Server Bar in ${hyjalRoute} HTML`);
      assert.match(hyjalHtml, /sg-shell-header/, `Expected Universal Header in ${hyjalRoute} HTML`);
      assert.match(hyjalHtml, /sg-breadcrumb-bar/, `Expected Universal Breadcrumb in ${hyjalRoute} HTML`);
      assert.match(hyjalHtml, /sg-shell-footer/, `Expected Universal Footer in ${hyjalRoute} HTML`);
    }

    for (const hyjalAsset of [
      { path: '/hyjal/dist/bundle.js', type: /javascript/i },
      { path: '/hyjal/src/styles.css', type: /text\/css/i },
      { path: '/hyjal/assets/fight/00-bandalar-hero.jpg', type: /image\/jpeg/i },
    ]) {
      const assetRes = await fetch(`${base}${hyjalAsset.path}`);
      assert.equal(assetRes.status, 200, `Expected 200 for ${hyjalAsset.path}`);
      assert.match(assetRes.headers.get('content-type') || '', hyjalAsset.type);
    }

    const blockedPaths = [
      '/../package.json',
      '/%2e%2e/package.json',
      '/%2e%2e/data/roster-raw.json',
      '/..%5cpackage.json',
      '/..\\package.json',
      '/src/%2e%2e/package.json',
      '/hyjal/%2e%2e/package.json',
      '/index.html%00.js',
      '/package.json',
      '/scripts/serve.mjs',
      '/data/roster-raw.json',
    ];

    for (const p of blockedPaths) {
      const status = await rawHttpGet(port, p);
      assert.ok(status === 403 || status === 404, `Expected 403 or 404 for ${p}, got ${status}`);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
