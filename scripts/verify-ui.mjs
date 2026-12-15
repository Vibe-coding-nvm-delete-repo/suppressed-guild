import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createServer } from './serve.mjs';

const ARTIFACT_DIR = 'C:\\Users\\chris\\.gemini\\antigravity\\brain\\e145e391-4000-4cd6-bba7-13e9547621ea';
const DESKTOP_SHOT = path.join(ARTIFACT_DIR, 'desktop-1440.png');
const MOBILE_SHOT = path.join(ARTIFACT_DIR, 'mobile-390.png');

async function loadPlaywright() {
  const candidates = [
    'playwright',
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

async function main() {
  const { chromium } = await loadPlaywright();
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const browser = await launchBrowser(chromium);
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('requestfailed', (req) => failedRequests.push(`${req.url()}: ${req.failure()?.errorText || 'failed'}`));
    page.on('response', (res) => {
      if (res.status() >= 400) failedRequests.push(`HTTP ${res.status()} ${res.url()}`);
    });

    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.waitForSelector('#rosterBody tr.player-row');

    const snapshotMetaText = await page.$eval('#snapshotMeta', (el) => el.innerText);
    assert.match(snapshotMetaText, /Live Blizzard API Sync \(via foreverarmoury\.com\)/i);
    assert.match(snapshotMetaText, /19\/19 Live/i);

    // 1. Verify all 19 rows (19 OK, 0 VERIFY)
    const rowInfo = await page.$$eval('#rosterBody tr.player-row', (rows) =>
      rows.map((r) => ({
        name: r.dataset.player,
        hasVerify: r.innerText.includes('VERIFY'),
      }))
    );
    assert.equal(rowInfo.length, 19, `Expected 19 player rows, got ${rowInfo.length}`);
    assert.equal(
      rowInfo.filter((r) => r.hasVerify).length,
      0,
      'Expected 0 VERIFY rows with live foreverarmoury.com sync'
    );

    // Desktop horizontal overflow check
    const desktopOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    assert.ok(
      desktopOverflow.scrollWidth <= desktopOverflow.innerWidth + 2,
      `Desktop overflow: ${desktopOverflow.scrollWidth} > ${desktopOverflow.innerWidth}`
    );

    // 2. Sorting test: click Missing Qty, verify aria-sort and order, then restore Missing Score DESC
    await page.click('button.sort-btn[data-sort="missingQty"]');
    const missingQtySort = await page.getAttribute('button.sort-btn[data-sort="missingQty"] >> xpath=..', 'aria-sort');
    assert.equal(missingQtySort, 'descending');

    await page.click('button.sort-btn[data-sort="missingQty"]');
    const missingQtySortAsc = await page.getAttribute('button.sort-btn[data-sort="missingQty"] >> xpath=..', 'aria-sort');
    assert.equal(missingQtySortAsc, 'ascending');
    const firstAscName = await page.$eval('#rosterBody tr.player-row', (r) => r.dataset.player);
    assert.equal(firstAscName, 'Lodie Thunderbeard', 'Expected 0-missing Lodie Thunderbeard first on ascending missingQty');

    await page.click('button.sort-btn[data-sort="missingScore"]');
    const scoreSortDesc = await page.getAttribute('button.sort-btn[data-sort="missingScore"] >> xpath=..', 'aria-sort');
    assert.equal(scoreSortDesc, 'descending');

    // 3. Expand Cornbob Porkbun & verify slot breakdown, non-combat Herbalism +5, grouped shopping list, and Copy button
    await page.click('#rosterBody tr.player-row[data-player="Cornbob Porkbun"]');
    await page.waitForSelector('#rosterBody tr.detail-row');
    const detailText = await page.$eval('#rosterBody tr.detail-row', (el) => el.innerText);
    assert.match(detailText, /Slot Breakdown/i);
    assert.match(detailText, /Herbalism \+5/i);
    assert.match(detailText, /Grouped Shopping List/i);
    const copyBtn = await page.$('#rosterBody tr.detail-row .copy-reminder-btn[data-player="Cornbob Porkbun"]');
    assert.ok(copyBtn, 'Expected Copy Raid Reminder button for Cornbob Porkbun');

    await fs.mkdir(ARTIFACT_DIR, { recursive: true });
    await page.screenshot({ path: DESKTOP_SHOT, fullPage: true });

    // 4. Switch to Raid Enchant Matrix tab and verify 19 rows
    await page.click('#tab-matrix');
    await page.waitForSelector('#matrixBody tr');
    const matrixRows = await page.$$eval('#matrixBody tr', (rows) => rows.length);
    assert.equal(matrixRows, 19, `Expected 19 matrix rows, got ${matrixRows}`);

    // 5. Switch to All Enchants Catalog tab and verify all 3 sections
    await page.click('#tab-catalog');
    await page.waitForSelector('#affordableCatalogBody tr');
    const affordableCount = await page.$$eval('#affordableCatalogBody tr', (r) => r.length);
    const seenCount = await page.$$eval('#seenCatalogBody tr', (r) => r.length);
    const excludedCount = await page.$$eval('#excludedCatalogBody tr', (r) => r.length);
    assert.ok(affordableCount >= 15, `Expected >=15 affordable catalog rows, got ${affordableCount}`);
    assert.ok(seenCount >= 35, `Expected >=35 seen enchants, got ${seenCount}`);
    assert.ok(excludedCount >= 6, `Expected >=6 excluded enchants, got ${excludedCount}`);

    // 6. Mobile viewport check (390x844) on Roster tab
    await page.click('#tab-roster');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    const mobileOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    assert.ok(
      mobileOverflow.scrollWidth <= mobileOverflow.innerWidth + 2,
      `Mobile overflow: ${mobileOverflow.scrollWidth} > ${mobileOverflow.innerWidth}`
    );
    await page.screenshot({ path: MOBILE_SHOT, fullPage: true });

    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join('; ')}`);
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
    assert.equal(failedRequests.length, 0, `Failed requests: ${failedRequests.join('; ')}`);

    console.log(
      `UI VERIFICATION PASS: 19 roster rows, 19 matrix rows, ${affordableCount}/${seenCount}/${excludedCount} catalog rows, ` +
        `desktop (${desktopOverflow.scrollWidth}/${desktopOverflow.innerWidth}px), mobile (${mobileOverflow.scrollWidth}/${mobileOverflow.innerWidth}px), ` +
        `0 console/page/network errors.`
    );
    console.log(`Screenshots saved:\n  - ${DESKTOP_SHOT}\n  - ${MOBILE_SHOT}`);
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((err) => {
  console.error('UI VERIFICATION FAILED:', err);
  process.exit(1);
});
