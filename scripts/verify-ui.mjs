import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from './serve.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const ARTIFACT_DIR = process.env.ARTIFACT_DIR || path.join(ROOT_DIR, '.verify-shots');
const DESKTOP_SHOT = path.join(ARTIFACT_DIR, 'desktop-1440.png');
const IMPACT_SHOT = path.join(ARTIFACT_DIR, 'impact-1440.png');
const MOBILE_SHOT = path.join(ARTIFACT_DIR, 'mobile-390.png');
const PROFILE_SHOT = path.join(ARTIFACT_DIR, 'profile-mana-check-1440.png');
const LOOT_SHOT = path.join(ARTIFACT_DIR, 'loot-1440.png');
const HYJAL_SHOT = path.join(ARTIFACT_DIR, 'hyjal-1440.png');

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

async function verifyHyjalGuide(page, baseUrl) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/roster`, { waitUntil: 'networkidle' });
  await page.click('#tab-hyjal');
  await page.waitForSelector('#infographic-root[data-rendered="true"]');
  await page.waitForLoadState('networkidle');
  assert.equal(new URL(page.url()).pathname, '/hyjal/');

  const backHref = await page.getAttribute('.print-utility-bar .back-guild-link', 'href');
  assert.equal(backHref, '/roster');

  const boss1Images = await page.$$eval('#infographic-root img', (imgs) => ({
    total: imgs.length,
    broken: imgs.filter((i) => !i.complete || i.naturalWidth <= 0).map((i) => i.getAttribute('src')),
  }));
  assert.ok(boss1Images.total > 0, 'Expected images on Hyjal Boss 1');
  assert.equal(boss1Images.broken.length, 0, `Broken Boss 1 images: ${boss1Images.broken.join(', ')}`);

  const desktopOverflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  assert.ok(
    desktopOverflow.scrollWidth <= desktopOverflow.innerWidth + 2,
    `Hyjal desktop overflow: ${desktopOverflow.scrollWidth} > ${desktopOverflow.innerWidth}`
  );
  await page.screenshot({ path: HYJAL_SHOT, fullPage: true });

  await page.click('button.boss-nav-btn[data-boss-id="old-gloomlurker"]');
  await page.waitForSelector('#infographic-root[data-rendered="true"][data-boss-id="old-gloomlurker"]');
  await page.waitForLoadState('networkidle');
  const boss2Text = await page.$eval('#infographic-root', (el) => el.innerText);
  assert.match(boss2Text, /Old Gloomlurker/i);
  const boss2Broken = await page.$$eval('#infographic-root img', (imgs) =>
    imgs.filter((i) => !i.complete || i.naturalWidth <= 0).map((i) => i.getAttribute('src'))
  );
  assert.equal(boss2Broken.length, 0, `Broken Old Gloomlurker images: ${boss2Broken.join(', ')}`);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(150);
  const mobileOverflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  assert.ok(
    mobileOverflow.scrollWidth <= mobileOverflow.innerWidth + 2,
    `Hyjal mobile overflow: ${mobileOverflow.scrollWidth} > ${mobileOverflow.innerWidth}`
  );

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click('.print-utility-bar .back-guild-link');
  await page.waitForSelector('#panel-roster:not([hidden]) #rosterBody tr.player-row');
  assert.equal(new URL(page.url()).pathname, '/roster');
  return { boss1Images: boss1Images.total, desktopOverflow, mobileOverflow };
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
      if (msg.type() === 'error') {
        const loc = msg.location()?.url ? ` (${msg.location().url})` : '';
        consoleErrors.push(`${msg.text()}${loc}`);
      }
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

    // 0. Verify minimal 4-card light mode & zero CSS border/outline >= 3px
    const kpiCount = await page.$$eval('#raidKpiGrid .kpi-card', (els) => els.length);
    assert.equal(kpiCount, 4, `Expected 4 top KPI cards, got ${kpiCount}`);
    const survCardText = await page.$eval('#kpiSurvLine1', (el) => el.innerText);
    assert.match(survCardText, /Armor/i);
    assert.match(survCardText, /HP/i);

    // 0b. Verify inline SVG infographics on /roster
    await page.waitForSelector('#rosterVisualOverview svg.viz-donut-svg');
    await page.waitForSelector('#rosterVisualOverview svg.viz-slots-svg');
    const rosterVizText = await page.$eval('#rosterVisualOverview', (el) => el.textContent);
    assert.match(rosterVizText, /57\.1%/);
    assert.match(rosterVizText, /93\/163/);
    assert.match(rosterVizText, /Neck/);
    assert.match(rosterVizText, /16/);

    const themeAudit = await page.evaluate(() => {
      const bodyBg = getComputedStyle(document.body).backgroundColor;
      const cardBg = getComputedStyle(document.querySelector('.kpi-card')).backgroundColor;
      const thickElements = [];
      for (const el of document.querySelectorAll('*')) {
        const cs = getComputedStyle(el);
        const sides = [
          ['borderTopStyle', 'borderTopWidth'],
          ['borderRightStyle', 'borderRightWidth'],
          ['borderBottomStyle', 'borderBottomWidth'],
          ['borderLeftStyle', 'borderLeftWidth'],
          ['outlineStyle', 'outlineWidth'],
        ];
        for (const [styleProp, widthProp] of sides) {
          if (cs[styleProp] === 'none') continue;
          const val = parseFloat(cs[widthProp]);
          if (Number.isFinite(val) && val >= 3) {
            thickElements.push(`${el.tagName}.${el.className}:${widthProp}=${val}`);
          }
        }
      }
      return { bodyBg, cardBg, thickElements };
    });
    assert.equal(themeAudit.bodyBg, 'rgb(248, 250, 252)', `Expected light body bg #F8FAFC, got ${themeAudit.bodyBg}`);
    assert.equal(themeAudit.cardBg, 'rgb(255, 255, 255)', `Expected white card bg #FFFFFF, got ${themeAudit.cardBg}`);
    assert.equal(
      themeAudit.thickElements.length,
      0,
      `Found CSS border/outline >= 3px: ${themeAudit.thickElements.join(', ')}`
    );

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

    // 4. Switch to DPS / HPS & Gold Cost tab and verify 19 rows, sorting, expandable comparison, and screenshot
    await page.click('#tab-impact');
    await page.waitForSelector('#impactBody tr.impact-player-row');
    await page.waitForSelector('#impactVisualOverview svg.viz-roi-svg');
    await page.waitForSelector('#impactVisualOverview svg.viz-top-players-svg');
    const impactVizText = await page.$eval('#impactVisualOverview', (el) => el.textContent);
    assert.match(impactVizText, /\+63\.9 DPS/);
    assert.match(impactVizText, /\+94\.2 DPS/);
    assert.match(impactVizText, /Cornbob Porkbun/);
    const impactRows = await page.$$eval('#impactBody tr.impact-player-row', (rows) => rows.length);
    assert.equal(impactRows, 19, `Expected 19 impact rows, got ${impactRows}`);
    const impactTableText = await page.$eval('#impactTable', (el) => el.innerText);
    assert.match(impactTableText, /\+5 Def/i);
    assert.match(impactTableText, /Armor/i);
    assert.match(impactTableText, /Mana/i);

    // Verify sorting on Cheap Cost (ascending -> Whiteboi Dru 0g first)
    await page.click('#impactTable button.sort-btn[data-sort="cheapGold"]');
    const cheapGoldSortDesc = await page.getAttribute('#impactTable button.sort-btn[data-sort="cheapGold"] >> xpath=..', 'aria-sort');
    assert.equal(cheapGoldSortDesc, 'descending');
    await page.click('#impactTable button.sort-btn[data-sort="cheapGold"]');
    const cheapGoldSortAsc = await page.getAttribute('#impactTable button.sort-btn[data-sort="cheapGold"] >> xpath=..', 'aria-sort');
    assert.equal(cheapGoldSortAsc, 'ascending');
    const firstCheapAsc = await page.$eval('#impactBody tr.impact-player-row', (r) => r.dataset.player);
    assert.equal(firstCheapAsc, 'Whiteboi Dru', 'Expected Whiteboi Dru (0g) first on ascending cheapGold');

    // Restore default sort (BiS Impact DESC)
    await page.click('#impactTable button.sort-btn[data-sort="bisImpact"]');
    const bisImpactDesc = await page.getAttribute('#impactTable button.sort-btn[data-sort="bisImpact"] >> xpath=..', 'aria-sort');
    assert.equal(bisImpactDesc, 'descending');

    // Expand Jug Oathbrew row and verify Cheap vs BiS slot comparison
    await page.click('#impactBody tr.impact-player-row[data-player="Jug Oathbrew"]');
    await page.waitForSelector('#impactBody tr.impact-detail-row');
    const impactDetailText = await page.$eval('#impactBody tr.impact-detail-row', (el) => el.innerText);
    assert.match(impactDetailText, /Slot-by-Slot Comparison/i);
    assert.match(impactDetailText, /Fiery Weapon/i);
    assert.match(impactDetailText, /Crusader/i);

    const impactOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    assert.ok(
      impactOverflow.scrollWidth <= impactOverflow.innerWidth + 2,
      `Impact desktop overflow: ${impactOverflow.scrollWidth} > ${impactOverflow.innerWidth}`
    );
    await page.screenshot({ path: IMPACT_SHOT, fullPage: true });

    // 5. Switch to Raid Enchant Matrix tab and verify 19 rows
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

    // 7. Mobile viewport check (390x844) on Roster & Impact tabs
    await page.click('#tab-impact');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    const impactMobileOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    assert.ok(
      impactMobileOverflow.scrollWidth <= impactMobileOverflow.innerWidth + 2,
      `Impact mobile overflow: ${impactMobileOverflow.scrollWidth} > ${impactMobileOverflow.innerWidth}`
    );

    await page.click('#tab-roster');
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

    // 8. Direct cold navigation to /impact
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${baseUrl}/impact`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#panel-impact:not([hidden]) #impactBody tr.impact-player-row');
    assert.match(await page.title(), /DPS \/ HPS & Gold Cost/i);

    // 9. Direct cold navigation to /mana-check and /fallen-leaf profile pages
    await page.goto(`${baseUrl}/mana-check`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#panel-profile:not([hidden]) .profile-hero-card');
    assert.match(await page.title(), /^Mana Check/i);

    const profileText = await page.$eval('#panel-profile', (el) => el.innerText);
    assert.match(profileText, /Mana Check/i);
    assert.match(profileText, /Last 20-Man Hyjal Raid Parses/i);
    assert.match(profileText, /Bandalar 3:56/i);
    assert.match(profileText, /Old Gloomlurker 6:52/i);
    assert.match(profileText, /Grouped Shopping List/i);

    const profileKpis = await page.$$eval('#panel-profile .profile-kpi-grid .kpi-card', (els) => els.length);
    assert.equal(profileKpis, 4, `Expected 4 profile KPI cards, got ${profileKpis}`);

    await page.waitForSelector('#panel-profile .profile-donut-box svg.viz-donut-svg');
    await page.waitForSelector('#panel-profile .profile-comparison-card svg.viz-player-comparison-svg');
    const profileHeroDonutText = await page.$eval('#panel-profile .profile-donut-box', (el) => el.textContent);
    assert.match(profileHeroDonutText, /7\/9/);
    assert.match(profileHeroDonutText, /77\.8%/);
    const profileCompText = await page.$eval('#panel-profile .profile-comparison-card', (el) => el.textContent);
    assert.match(profileCompText, /\+2\.19 DPS/);
    assert.match(profileCompText, /~55g/);

    const profileSlotRows = await page.$$eval('#panel-profile .profile-slot-table tbody tr', (els) => els.length);
    assert.equal(profileSlotRows, 10, `Expected 10 slot rows on Mana Check profile, got ${profileSlotRows}`);

    const copyProfileBtn = await page.$('#panel-profile .copy-profile-link-btn');
    assert.ok(copyProfileBtn, 'Expected Copy Profile Link button');
    const copyReminderProfileBtn = await page.$('#panel-profile .copy-reminder-btn');
    assert.ok(copyReminderProfileBtn, 'Expected Copy Whisper / Discord Reminder button');

    const profileThemeAudit = await page.evaluate(() => {
      const thick = [];
      for (const el of document.querySelectorAll('*')) {
        const cs = getComputedStyle(el);
        for (const [sp, wp] of [
          ['borderTopStyle', 'borderTopWidth'],
          ['borderRightStyle', 'borderRightWidth'],
          ['borderBottomStyle', 'borderBottomWidth'],
          ['borderLeftStyle', 'borderLeftWidth'],
          ['outlineStyle', 'outlineWidth'],
        ]) {
          if (cs[sp] === 'none') continue;
          const val = parseFloat(cs[wp]);
          if (Number.isFinite(val) && val >= 3) thick.push(`${el.tagName}.${el.className}:${wp}=${val}`);
        }
      }
      return {
        thick,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });
    assert.equal(profileThemeAudit.thick.length, 0, `Profile CSS border/outline >= 3px: ${profileThemeAudit.thick.join(', ')}`);
    assert.ok(
      profileThemeAudit.scrollWidth <= profileThemeAudit.innerWidth + 2,
      `Profile desktop overflow: ${profileThemeAudit.scrollWidth} > ${profileThemeAudit.innerWidth}`
    );

    await page.screenshot({ path: PROFILE_SHOT, fullPage: true });

    // Verify Easy Upgrades + Interactive Consumable Checklist on /mana-check
    assert.match(profileText, /Easy Pre-Raid Gear Upgrades/i);
    assert.match(profileText, /Hyjal Summit Pre-Raid Consumable & Resist Checklist/i);
    assert.match(profileText, /Carrot on a Stick/i);
    const firstPrepCheck = await page.$('#panel-profile .prep-checkbox');
    assert.ok(firstPrepCheck, 'Expected interactive prep checkbox on /mana-check');
    await firstPrepCheck.click();
    const prepProgressText = await page.$eval('#prepProgressBadge', (el) => el.innerText);
    assert.match(prepProgressText, /^1 \/ \d+ Ready$/);

    // 9b. Direct cold navigation to /loot (boss filter, player filter, ranked drops, overflow, screenshot)
    await page.goto(`${baseUrl}/loot`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#panel-loot:not([hidden]) .loot-card');
    assert.equal(await page.$$eval('#panel-loot .loot-card', (els) => els.length), 85);
    await page.click('#toggleWeightsBtn');
    assert.equal(await page.$eval('#weightsFormulaPanel', (el) => el.hidden), false);
    await page.selectOption('#lootBossFilter', 'bandalar');
    assert.equal(await page.$$eval('#panel-loot .loot-card', (els) => els.length), 7);
    await page.selectOption('#lootPlayerFilter', 'Mana Check');
    assert.ok((await page.$$eval('#panel-loot .loot-card', (els) => els.length)) >= 1);
    await page.click('#resetLootFiltersBtn');
    assert.equal(await page.$$eval('#panel-loot .loot-card', (els) => els.length), 85);
    const lootDeskOv = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
    assert.ok(lootDeskOv.sw <= lootDeskOv.iw + 2, `Loot desktop overflow: ${lootDeskOv.sw} > ${lootDeskOv.iw}`);
    await page.screenshot({ path: LOOT_SHOT, clip: { x: 0, y: 0, width: 1440, height: 2200 } });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    const lootMobileOv = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
    assert.ok(lootMobileOv.sw <= lootMobileOv.iw + 2, `Loot mobile overflow: ${lootMobileOv.sw} > ${lootMobileOv.iw}`);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${baseUrl}/mana-check`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#panel-profile:not([hidden]) .profile-hero-card');

    // Mobile check on profile page
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    const profileMobileOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    assert.ok(
      profileMobileOverflow.scrollWidth <= profileMobileOverflow.innerWidth + 2,
      `Profile mobile overflow: ${profileMobileOverflow.scrollWidth} > ${profileMobileOverflow.innerWidth}`
    );

    // Back to Roster link
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.click('#panel-profile a[data-route="/roster"]');
    await page.waitForSelector('#panel-roster:not([hidden])');
    assert.equal(new URL(page.url()).pathname, '/roster');

    // Direct cold navigation to /fallen-leaf (accent-folded slug)
    await page.goto(`${baseUrl}/fallen-leaf`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#panel-profile:not([hidden]) .profile-player-name');
    const fallenName = await page.$eval('#panel-profile .profile-player-name', (el) => el.innerText);
    assert.equal(fallenName, 'Fällën Lëäf');

    // 10. Hyjal Summit 20-Man Guide (/hyjal/) tab navigation, Boss 2 switch, images, overflow, & back link
    const hyjalInfo = await verifyHyjalGuide(page, baseUrl);

    assert.equal(failedRequests.length, 0, `Failed requests: ${failedRequests.join('; ')}`);
    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join('; ')}`);
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);

    console.log(
      `UI VERIFICATION PASS: 19 roster rows, 19 impact rows, 19 matrix rows, ${affordableCount}/${seenCount}/${excludedCount} catalog rows, ` +
        `profile (/mana-check, /fallen-leaf), hyjal (${hyjalInfo.boss1Images} imgs, Boss 2 Old Gloomlurker, back->/roster), ` +
        `desktop (${desktopOverflow.scrollWidth}/${desktopOverflow.innerWidth}px), ` +
        `impact (${impactOverflow.scrollWidth}/${impactOverflow.innerWidth}px), profile (${profileThemeAudit.scrollWidth}/${profileThemeAudit.innerWidth}px), ` +
        `hyjal (${hyjalInfo.desktopOverflow.scrollWidth}/${hyjalInfo.desktopOverflow.innerWidth}px, mobile ${hyjalInfo.mobileOverflow.scrollWidth}/${hyjalInfo.mobileOverflow.innerWidth}px), ` +
        `mobile (${mobileOverflow.scrollWidth}/${mobileOverflow.innerWidth}px), 0 console/page/network errors.`
    );
    console.log(`Screenshots saved:\n  - ${DESKTOP_SHOT}\n  - ${IMPACT_SHOT}\n  - ${MOBILE_SHOT}\n  - ${PROFILE_SHOT}\n  - ${HYJAL_SHOT}`);
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((err) => {
  console.error('UI VERIFICATION FAILED:', err);
  process.exit(1);
});
