import assert from 'node:assert/strict';
import path from 'node:path';
import { auditLightThemeAndBorders, assertUniversalHeaderAndFooter } from './verify-ui-checks.mjs';

async function verifyLootImagesAndTooltip(page) {
  const imgAudit = await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('#panel-loot img')].filter((img) => !img.closest('[hidden]'));
    for (const img of imgs) img.loading = 'eager';
    await Promise.all(imgs.map((img) => (img.complete ? Promise.resolve() : new Promise((res) => {
      img.addEventListener('load', res, { once: true }); img.addEventListener('error', res, { once: true });
    }))));
    const broken = imgs.filter((img) => !img.complete || img.naturalWidth <= 0).map((img) => img.getAttribute('src'));
    return { total: imgs.length, broken };
  });
  assert.ok(imgAudit.total >= 200, `Expected >=200 loot/portrait/slot icons, got ${imgAudit.total}`);
  assert.equal(imgAudit.broken.length, 0, `Broken loot images: ${imgAudit.broken.join(', ')}`);

  await page.hover('#panel-loot .loot-drop-row:not([hidden]) .loot-item-icon');
  await page.waitForSelector('#loot-tooltip:not([hidden])');
  const tipText = await page.$eval('#loot-tooltip', (el) => el.innerText.trim());
  assert.match(tipText, /Item Level\s+\d+/i);
  assert.match(tipText, /Drops from #/i);
  await page.mouse.move(0, 0);
  return imgAudit;
}

function lootShotDir(shots) {
  return shots.artifactDir || (shots.loot ? path.dirname(shots.loot) : (process.env.ARTIFACT_DIR || null));
}
function shotOrDir(shots, key, file, dir) { return shots[key] || (dir ? path.join(dir, file) : null); }
function lootShotPaths(shots) {
  const dir = lootShotDir(shots);
  return { council1440: shotOrDir(shots, 'loot', 'loot-council-1440.png', dir), council390: shotOrDir(shots, 'lootMobile', 'loot-council-390.png', dir),
    councilDark: shotOrDir(shots, 'lootDark', 'loot-council-dark.png', dir),
    guild1440: shotOrDir(shots, 'guildDrops', 'loot-guild-drops-1440.png', dir), guild390: shotOrDir(shots, 'guildDropsMobile', 'loot-guild-drops-390.png', dir),
    guildDark: shotOrDir(shots, 'guildDropsDark', 'loot-guild-drops-dark.png', dir),
    boss1440: shotOrDir(shots, 'byBoss', 'loot-by-boss-1440.png', dir), boss390: shotOrDir(shots, 'byBossMobile', 'loot-by-boss-390.png', dir) };
}
async function maybeShot(page, shotPath, opts) { if (shotPath) await page.screenshot({ path: shotPath, ...opts }); }
async function setLootTheme(page, theme) {
  await page.evaluate((t) => { localStorage.setItem('sg-theme', t); document.documentElement.setAttribute('data-theme', t); }, theme);
  await page.waitForTimeout(150);
}
async function benchmarkLootFilters(page) {
  const res = await page.evaluate(() => {
    const times = []; const search = document.getElementById('lootSearch');
    const pill = document.querySelector('#lootFilterDrawer button[data-filter-group="slot"]');
    const ops = [
      () => { search.value = 'bandalar'; search.dispatchEvent(new Event('input', { bubbles: true })); },
      () => { search.value = 'zzzqqq-nomatch'; search.dispatchEvent(new Event('input', { bubbles: true })); },
      () => { search.value = 'sword'; search.dispatchEvent(new Event('input', { bubbles: true })); },
      () => { search.value = ''; search.dispatchEvent(new Event('input', { bubbles: true })); },
      () => pill?.click(), () => pill?.click(),
    ];
    for (const op of ops) op();
    document.getElementById('resetLootFiltersBtn')?.click();
    for (const op of ops) { const t0 = performance.now(); op(); times.push(performance.now() - t0); }
    document.getElementById('resetLootFiltersBtn')?.click();
    const avgMs = times.reduce((a, b) => a + b, 0) / times.length;
    return { toggles: times.length, avgMs: Math.round(avgMs * 1000) / 1000, maxMs: Math.round(Math.max(...times) * 1000) / 1000 };
  });
  assert.ok(res.toggles >= 6, `Expected >=6 loot filter ops benchmarked, got ${res.toggles}`);
  assert.ok(res.maxMs < 20, `Expected instant loot search/filter < 20ms, got max ${res.maxMs}ms (avg ${res.avgMs}ms)`);
  return res;
}
async function expandFirstLootRow(page) {
  await page.click('#panel-loot .loot-drop-row:not([hidden]) .toggle-loot-expand-btn');
  const state = await page.evaluate(() => {
    const row = document.querySelector('#panel-loot .loot-ranking-row:not([hidden])');
    return { visible: Boolean(row), rankRows: row ? row.querySelectorAll('.loot-rank-table tbody tr').length : 0 };
  });
  assert.ok(state.visible && state.rankRows > 0, `Expected inline ranking table after expand (visible=${state.visible}, rows=${state.rankRows})`);
}
async function verifyRaidSwitcher(page, totalDrops) {
  assert.match(await page.$eval('#panel-loot .loot-nav-strip', (el) => el.innerText), /Hyjal Summit/);
  assert.match(await page.$eval('#panel-loot .loot-nav-strip', (el) => el.innerText), /Barrow Deeps/);
  assert.match(await page.$eval('#panel-loot .loot-nav-strip', (el) => el.innerText), /All Raids/);
  for (const raidId of ['hyjal-summit', 'barrow-deeps']) {
    await page.click(`#panel-loot a[data-loot-raid="${raidId}"]`);
    await page.waitForFunction((id) => document.querySelector('#panel-loot .loot-raid-pill.is-active')?.dataset.lootRaid === id, raidId);
    const scoped = await page.evaluate((id) => {
      const rows = [...document.querySelectorAll('#panel-loot .loot-drop-row:not([hidden])')];
      return { count: rows.length, allInRaid: rows.every((r) => r.closest('[data-loot-boss-group]')?.dataset.raidId === id) };
    }, raidId);
    assert.ok(scoped.count > 0 && scoped.count < totalDrops, `Raid switcher ${raidId}: expected 0 < rows < ${totalDrops}, got ${scoped.count}`);
    assert.ok(scoped.allInRaid, `Raid switcher ${raidId}: every visible drop must belong to ${raidId}`);
  }
  await page.click('#panel-loot a[data-loot-raid="all"]');
  await page.waitForFunction(() => document.querySelector('#panel-loot .loot-raid-pill.is-active')?.dataset.lootRaid === 'all');
  assert.equal(await page.$$eval('#panel-loot .loot-drop-row:not([hidden])', (els) => els.length), totalDrops);
}
async function verifyGuildDropsView(page, baseUrl) {
  await page.goto(`${baseUrl}/loot?view=guild-drops`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#panel-loot:not([hidden]) [data-guild-drop-row]');
  const counts = await page.evaluate(() => ({ rows: document.querySelectorAll('#panel-loot [data-guild-drop-row]').length,
    links: document.querySelectorAll('#panel-loot [data-guild-drop-row] a.player-profile-link[href^="/player/"]').length }));
  assert.ok(counts.rows >= 10, `Expected >=10 confirmed guild drops, got ${counts.rows}`);
  assert.ok(counts.links >= 10, `Expected >=10 clickable player links on guild drops, got ${counts.links}`);
  await page.click('#panel-loot [data-guild-drop-row] a.player-profile-link');
  await page.waitForSelector('#panel-profile:not([hidden])');
  return counts;
}
async function verifyByBossView(page, baseUrl) {
  await page.goto(`${baseUrl}/loot?view=by-boss`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#panel-loot:not([hidden]) .loot-boss-card');
  const count = await page.$$eval('#panel-loot .loot-boss-card', (els) => els.length);
  assert.equal(count, 21, `Expected 21 bosses on By Boss view, got ${count}`);
  assert.match(await page.$eval('#panel-loot', (el) => el.innerText), /Chillhowl/);
  return count;
}

export async function verifyLootAndProfile(page, baseUrl, shots = {}) {
  const shotPaths = lootShotPaths(shots);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/loot`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#panel-loot:not([hidden]) .loot-drop-row');
  await assertUniversalHeaderAndFooter(page, 'tab-loot', /Suppressed Guild\s*\/\s*Loot Council/i);
  const totalDrops = await page.$$eval('#panel-loot .loot-drop-row', (els) => els.length);
  assert.ok(totalDrops >= 170, `Expected >=170 loot drops on Council view, got ${totalDrops}`);
  await page.click('#toggleLootFiltersBtn');
  assert.equal(await page.$eval('#lootFilterDrawer', (el) => el.hidden), false);
  const filterBench = await benchmarkLootFilters(page);
  await expandFirstLootRow(page);
  await page.click('#panel-loot .loot-drop-row:not([hidden]) .toggle-loot-expand-btn');
  await verifyRaidSwitcher(page, totalDrops);
  const imgAudit = await verifyLootImagesAndTooltip(page);
  await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  await maybeShot(page, shotPaths.council1440, { clip: { x: 0, y: 0, width: 1440, height: 2200 } });
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(150);
  await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  await maybeShot(page, shotPaths.council390, {});
  await page.setViewportSize({ width: 1440, height: 900 });
  await setLootTheme(page, 'dark');
  await maybeShot(page, shotPaths.councilDark, { fullPage: true });
  await setLootTheme(page, 'light');
  const guild = await verifyGuildDropsView(page, baseUrl);
  await page.goto(`${baseUrl}/loot?view=guild-drops`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#panel-loot:not([hidden]) [data-guild-drop-row]');
  await maybeShot(page, shotPaths.guild1440, { fullPage: true });
  await setLootTheme(page, 'dark');
  await maybeShot(page, shotPaths.guildDark, { fullPage: true });
  await setLootTheme(page, 'light');
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(150);
  await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  await maybeShot(page, shotPaths.guild390, {});
  await page.setViewportSize({ width: 1440, height: 900 });
  const bosses = await verifyByBossView(page, baseUrl);
  await maybeShot(page, shotPaths.boss1440, { fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(150);
  await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  await maybeShot(page, shotPaths.boss390, {});
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/jug-oathbrew`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#panel-profile:not([hidden]) .profile-hero-card');
  assert.match(await page.title(), /^Jug Oathbrew/i);
  const breadcrumb = await page.$eval('#sgBreadcrumb', (el) => el.innerText.replace(/\s+/g, ' ').trim());
  assert.match(breadcrumb, /Suppressed Guild\s*\/\s*Roster\s*\/\s*Jug Oathbrew/i);
  await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  if (shots.profile) await page.screenshot({ path: shots.profile, fullPage: true });
  return { filterBench, imgAudit, totalDrops, guildDrops: guild.rows, guildLinks: guild.links, bosses };
}
