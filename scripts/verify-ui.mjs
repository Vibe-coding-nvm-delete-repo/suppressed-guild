import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from './serve.mjs';
import {
  auditLightThemeAndBorders,
  assertUniversalHeaderAndFooter,
  verifyHomeView,
  verifyRaidsHub,
  verifyHyjalGuide,
  verifyLootAndProfile,
  verifyCompView,
  verifyChangelogAndNotifications,
} from './verify-ui-checks.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const BRAIN_DIR = 'C:\\Users\\chris\\.gemini\\antigravity\\brain\\e145e391-4000-4cd6-bba7-13e9547621ea';
const ARTIFACT_DIR = process.env.ARTIFACT_DIR || BRAIN_DIR;

const SHOTS = {
  home: path.join(ARTIFACT_DIR, 'home-1440.png'),
  desktop: path.join(ARTIFACT_DIR, 'desktop-1440.png'),
  impact: path.join(ARTIFACT_DIR, 'impact-1440.png'),
  mobile: path.join(ARTIFACT_DIR, 'mobile-390.png'),
  profile: path.join(ARTIFACT_DIR, 'profile-mana-check-1440.png'),
  loot: path.join(ARTIFACT_DIR, 'loot-1440.png'),
  raids: path.join(ARTIFACT_DIR, 'raids-1440.png'),
  raidsHyjal: path.join(ARTIFACT_DIR, 'raids-hyjal-1440.png'),
  compDesktop: path.join(ARTIFACT_DIR, 'comp-desktop.png'),
  compMobile: path.join(ARTIFACT_DIR, 'comp-mobile.png'),
  changelog: path.join(ARTIFACT_DIR, 'changelog.png'),
  changelogMobile: path.join(ARTIFACT_DIR, 'changelog-mobile.png'),
  changelogDark: path.join(ARTIFACT_DIR, 'changelog-dark.png'),
};

async function loadPlaywright() {
  const candidates = [
    'playwright',
    'playwright-core',
    pathToFileURL('C:\\Users\\chris\\agent-console\\node_modules\\playwright\\index.mjs').href,
    pathToFileURL('C:\\Users\\chris\\Documents\\x-engage\\node_modules\\playwright\\index.mjs').href,
    pathToFileURL('C:\\Users\\chris\\thornton-place-1L\\node_modules\\playwright\\index.mjs').href,
  ];
  for (const spec of candidates) {
    try {
      const mod = await import(spec);
      if (mod?.chromium) return mod;
    } catch {
      // try next candidate
    }
  }
  throw new Error('Playwright module could not be resolved on this machine');
}

async function launchBrowser(chromium) {
  for (const opts of [
    { headless: true },
    { headless: true, channel: 'chrome' },
    { headless: true, channel: 'msedge' },
  ]) {
    try {
      return await chromium.launch(opts);
    } catch {
      // try next browser channel
    }
  }
  throw new Error('Could not launch Chromium, Chrome, or Edge in headless mode');
}

function attachPageMonitors(page) {
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];
  const requestedUrls = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const loc = msg.location()?.url ? ` (${msg.location().url})` : '';
      consoleErrors.push(`${msg.text()}${loc}`);
    }
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('request', (req) => requestedUrls.push(req.url()));
  page.on('requestfailed', (req) => failedRequests.push(`${req.url()}: ${req.failure()?.errorText || 'failed'}`));
  page.on('response', (res) => {
    if (res.status() >= 400) failedRequests.push(`HTTP ${res.status()} ${res.url()}`);
  });

  return { consoleErrors, pageErrors, failedRequests, requestedUrls };
}

async function verifyDashboardTabs(page, baseUrl, saveShots) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/roster`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#rosterBody tr.player-row');
  await assertUniversalHeaderAndFooter(page, 'tab-roster', /Suppressed Guild\s*\/\s*Roster/i);

  const meta = await page.$eval('#snapshotMeta', (el) => el.innerText);
  assert.match(meta, /Live Armory Sync \(foreverarmoury\.com\)/i);
  assert.match(meta, /20\/20 Live/i);
  assert.equal(await page.$$eval('#raidKpiGrid .kpi-card', (els) => els.length), 4);
  assert.equal(await page.$$eval('#rosterBody tr.player-row', (els) => els.length), 20);
  const deskAudit = await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');

  await page.click('#rosterBody tr.player-row[data-player="Cornbob Porkbun"]');
  await page.waitForSelector('#rosterBody tr.detail-row');
  if (saveShots) await page.screenshot({ path: SHOTS.desktop, fullPage: true });

  await page.click('#tab-impact');
  await page.waitForSelector('#impactBody tr.impact-player-row');
  await assertUniversalHeaderAndFooter(page, 'tab-impact', /Suppressed Guild\s*\/\s*DPS & Cost/i);
  assert.equal(await page.$$eval('#impactBody tr.impact-player-row', (els) => els.length), 20);
  if (saveShots) await page.screenshot({ path: SHOTS.impact, fullPage: true });

  await page.click('#tab-matrix');
  await page.waitForSelector('#matrixBody tr');
  assert.equal(await page.$$eval('#matrixBody tr', (els) => els.length), 20);

  await page.click('#tab-catalog');
  await page.waitForSelector('#affordableCatalogBody tr');
  assert.ok((await page.$$eval('#affordableCatalogBody tr', (els) => els.length)) >= 15);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('#tab-roster');
  await page.waitForTimeout(150);
  const mobAudit = await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  if (saveShots) await page.screenshot({ path: SHOTS.mobile, fullPage: true });
  return { deskAudit, mobAudit };
}

async function runSuite(browser, label, serverOpts, saveShots) {
  const server = createServer(serverOpts);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const monitors = attachPageMonitors(page);

  try {
    const home = await verifyHomeView(page, baseUrl, saveShots ? SHOTS.home : null);
    const dash = await verifyDashboardTabs(page, baseUrl, saveShots);
    const loot = await verifyLootAndProfile(page, baseUrl, saveShots ? { loot: SHOTS.loot, profile: SHOTS.profile } : {});
    const raids = await verifyRaidsHub(page, baseUrl, saveShots ? SHOTS.raids : null);
    const hyjal = await verifyHyjalGuide(page, baseUrl, saveShots ? SHOTS.raidsHyjal : null);
    const comp = await verifyCompView(page, baseUrl, saveShots ? { desktop: SHOTS.compDesktop, mobile: SHOTS.compMobile } : {});
    const changelog = await verifyChangelogAndNotifications(page, baseUrl, saveShots ? { desktop: SHOTS.changelog, mobile: SHOTS.changelogMobile, dark: SHOTS.changelogDark } : {});

    if (label === 'dist') {
      const versioned = monitors.requestedUrls.filter((u) => /\?v=[a-f0-9]{8}$/.test(u));
      for (const frag of [
        '/app.js?v=',
        '/js/router.js?v=',
        '/js/shell-clock.js?v=',
        '/js/home-view.js?v=',
        '/js/comp-view.js?v=',
        '/hyjal/dist/bundle.js?v=',
        '/hyjal/src/styles.css?v=',
      ]) {
        assert.ok(versioned.some((u) => u.includes(frag)), `Expected cache-busted ${frag} request in dist`);
      }
    }

    assert.equal(monitors.failedRequests.length, 0, `[${label}] Failed requests: ${monitors.failedRequests.join('; ')}`);
    assert.equal(monitors.consoleErrors.length, 0, `[${label}] Console errors: ${monitors.consoleErrors.join('; ')}`);
    assert.equal(monitors.pageErrors.length, 0, `[${label}] Page errors: ${monitors.pageErrors.join('; ')}`);

    return { home, dash, loot, raids, hyjal, comp, changelog };
  } finally {
    await context.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

async function main() {
  await fs.mkdir(ARTIFACT_DIR, { recursive: true });
  const { chromium } = await loadPlaywright();
  const browser = await launchBrowser(chromium);

  try {
    const pubRes = await runSuite(browser, 'public', {}, false);
    const distRes = await runSuite(
      browser,
      'dist',
      { publicDir: path.join(ROOT_DIR, 'dist'), srcDir: path.join(ROOT_DIR, 'dist', 'src') },
      true
    );

    console.log(
      `UI VERIFICATION PASS (public + dist): home (${distRes.home.newsItems} news items), 20 roster/impact/matrix, ` +
        `${distRes.loot.totalDrops} loot drops (filter avg ${distRes.loot.filterBench.avgMs}ms across ${distRes.loot.filterBench.toggles} toggles, ` +
        `${distRes.loot.imgAudit.total} icons 0 broken), raids (${pubRes.raids.bossCards} bosses), hyjal (${distRes.hyjal.boss1Images} imgs, Boss 2 Old Gloomlurker), ` +
        `overflows 0px (desktop ${distRes.hyjal.desktopOverflow.scrollWidth}/${distRes.hyjal.desktopOverflow.innerWidth}px, ` +
        `mobile ${distRes.hyjal.mobileOverflow.scrollWidth}/${distRes.hyjal.mobileOverflow.innerWidth}px), 0 errors, ` +
        `comp (${distRes.comp.buffRows} buff rows, ${distRes.comp.recruitCards} recruit cards), changelog (${distRes.changelog.changelogItems} items).`
    );
    console.log(`Screenshots saved:\n  - ${SHOTS.home}\n  - ${SHOTS.raids}\n  - ${SHOTS.raidsHyjal}\n  - ${SHOTS.loot}\n  - ${SHOTS.compDesktop}\n  - ${SHOTS.compMobile}\n  - ${SHOTS.changelog}\n  - ${SHOTS.changelogMobile}\n  - ${SHOTS.changelogDark}`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('UI VERIFICATION FAILED:', err);
  process.exit(1);
});
