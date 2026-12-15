import assert from 'node:assert/strict';

export async function auditLightThemeAndBorders(page, expectedCanvasRgb = 'rgb(248, 250, 252)') {
  const audit = await page.evaluate(() => {
    const bodyBg = getComputedStyle(document.body).backgroundColor;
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
      for (const [sp, wp] of sides) {
        if (cs[sp] === 'none') continue;
        const val = parseFloat(cs[wp]);
        if (Number.isFinite(val) && val >= 3) {
          thickElements.push(`${el.tagName}.${el.className}:${wp}=${val}`);
        }
      }
    }
    return {
      bodyBg,
      thickElements,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    };
  });
  assert.equal(audit.bodyBg, expectedCanvasRgb, `Expected body bg ${expectedCanvasRgb}, got ${audit.bodyBg}`);
  assert.equal(audit.thickElements.length, 0, `CSS border/outline >= 3px: ${audit.thickElements.join(', ')}`);
  assert.ok(audit.scrollWidth <= audit.innerWidth + 2, `Overflow: ${audit.scrollWidth} > ${audit.innerWidth}`);
  return audit;
}

export async function assertUniversalHeaderAndFooter(page, expectedActiveTabId) {
  const info = await page.evaluate((activeId) => {
    const header = document.querySelector('.sg-shell-header');
    const footer = document.querySelector('.sg-shell-footer');
    const tabs = [...document.querySelectorAll('.sg-shell-nav .tab-btn')].map((el) => ({
      id: el.id,
      text: el.textContent.trim(),
      active: el.classList.contains('active'),
    }));
    const footerLinks = [...document.querySelectorAll('.sg-footer-links a')].map((el) => el.getAttribute('href'));
    return {
      hasHeader: Boolean(header),
      headerText: header?.innerText || '',
      hasFooter: Boolean(footer),
      footerText: footer?.innerText || '',
      tabs,
      activeTab: tabs.find((t) => t.id === activeId)?.active || false,
      footerLinks,
    };
  }, expectedActiveTabId);

  assert.ok(info.hasHeader, 'Expected Universal Header (.sg-shell-header)');
  assert.match(info.headerText, /Suppressed Guild/);
  assert.match(info.headerText, /19\/19 Live/);
  assert.equal(info.tabs.length, 6, `Expected 6 nav tabs, got ${info.tabs.length}`);
  assert.ok(info.activeTab, `Expected ${expectedActiveTabId} to be active`);
  assert.ok(info.hasFooter, 'Expected Universal Footer (.sg-shell-footer)');
  assert.match(info.footerText, /Suppressed Guild/);
  assert.ok(info.footerLinks.includes('/raids/hyjal'), 'Expected /raids/hyjal link in Universal Footer');
  assert.ok(info.footerLinks.includes('/loot'), 'Expected /loot link in Universal Footer');
}

export async function verifyRaidsHub(page, baseUrl, shotPath) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/raids`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#panel-raids:not([hidden]) .raids-hero-card');
  await assertUniversalHeaderAndFooter(page, 'tab-raids');

  const raidText = await page.$eval('#panel-raids', (el) => el.innerText);
  assert.match(raidText, /Hyjal Summit \(20-Man\)/i);
  assert.match(raidText, /13 Bosses/i);
  assert.match(raidText, /85 Drops Tracked/i);
  assert.match(raidText, /Bandalar 3:56/i);
  assert.match(raidText, /Old Gloomlurker 6:52/i);
  assert.match(raidText, /Next WoW Forever Raid Tiers/i);

  const bossCards = await page.$$eval('#panel-raids .raids-boss-card', (els) =>
    els.map((el) => el.getAttribute('href'))
  );
  assert.equal(bossCards.length, 13, `Expected 13 boss quick-jump cards, got ${bossCards.length}`);
  assert.ok(bossCards.includes('/raids/hyjal?boss=bandalar'), 'Expected Bandalar quick-jump href');
  assert.ok(bossCards.includes('/raids/hyjal?boss=the-wild-king'), 'Expected Valdrus quick-jump href');

  const deskAudit = await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  if (shotPath) await page.screenshot({ path: shotPath, fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(150);
  const mobileAudit = await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  await page.setViewportSize({ width: 1440, height: 900 });
  return { bossCards: bossCards.length, desktopOverflow: deskAudit, mobileOverflow: mobileAudit };
}

export async function verifyHyjalGuide(page, baseUrl, shotPath) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/raids/hyjal`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#infographic-root[data-rendered="true"]');
  await page.waitForLoadState('networkidle');
  assert.equal(new URL(page.url()).pathname, '/raids/hyjal');
  await assertUniversalHeaderAndFooter(page, 'tab-raids');

  const breadcrumbText = await page.$eval('.sg-breadcrumb', (el) => el.innerText);
  assert.match(breadcrumbText, /Raids/i);
  assert.match(breadcrumbText, /Hyjal Summit/i);

  const boss1Images = await page.$$eval('#infographic-root img', (imgs) => ({
    total: imgs.length,
    broken: imgs.filter((i) => !i.complete || i.naturalWidth <= 0).map((i) => i.getAttribute('src')),
  }));
  assert.equal(boss1Images.total, 16, `Expected 16 images on Hyjal Boss 1, got ${boss1Images.total}`);
  assert.equal(boss1Images.broken.length, 0, `Broken Boss 1 images: ${boss1Images.broken.join(', ')}`);

  const desktopAudit = await auditLightThemeAndBorders(page, 'rgb(244, 241, 234)');
  if (shotPath) await page.screenshot({ path: shotPath, fullPage: true });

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
  const mobileAudit = await auditLightThemeAndBorders(page, 'rgb(244, 241, 234)');

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click('.sg-breadcrumb a[href="/raids"]');
  await page.waitForSelector('#panel-raids:not([hidden]) .raids-hero-card');
  assert.equal(new URL(page.url()).pathname, '/raids');
  return { boss1Images: boss1Images.total, desktopOverflow: desktopAudit, mobileOverflow: mobileAudit };
}

export async function verifyLootAndProfile(page, baseUrl, shots = {}) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/loot`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#panel-loot:not([hidden]) .loot-card');
  await assertUniversalHeaderAndFooter(page, 'tab-loot');
  assert.equal(await page.$$eval('#panel-loot .loot-card', (els) => els.length), 85);

  await page.click('#toggleWeightsBtn');
  assert.equal(await page.$eval('#weightsFormulaPanel', (el) => el.hidden), false);
  await page.selectOption('#lootBossFilter', 'bandalar');
  assert.equal(await page.$$eval('#panel-loot .loot-card', (els) => els.length), 7);
  await page.selectOption('#lootPlayerFilter', 'Mana Check');
  assert.ok((await page.$$eval('#panel-loot .loot-card', (els) => els.length)) >= 1);
  await page.click('#resetLootFiltersBtn');
  assert.equal(await page.$$eval('#panel-loot .loot-card', (els) => els.length), 85);
  await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  if (shots.loot) await page.screenshot({ path: shots.loot, clip: { x: 0, y: 0, width: 1440, height: 2200 } });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(150);
  await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/mana-check`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#panel-profile:not([hidden]) .profile-hero-card');
  assert.match(await page.title(), /^Mana Check/i);
  const profileText = await page.$eval('#panel-profile', (el) => el.innerText);
  assert.match(profileText, /Bandalar 3:56/i);
  assert.match(profileText, /Carrot on a Stick/i);
  await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  if (shots.profile) await page.screenshot({ path: shots.profile, fullPage: true });
}
