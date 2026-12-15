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

export async function assertUniversalHeaderAndFooter(page, expectedActiveTabId, expectedBreadcrumbRe = null) {
  const info = await page.evaluate((activeId) => {
    const utility = document.querySelector('.sg-top-utility');
    const header = document.querySelector('.sg-shell-header');
    const breadcrumb = document.querySelector('#sgBreadcrumb');
    const footer = document.querySelector('.sg-shell-footer');
    const tabs = [...document.querySelectorAll('.sg-shell-nav .tab-btn')].map((el) => ({
      id: el.id,
      text: el.textContent.trim(),
      active: el.classList.contains('active'),
    }));
    const footerLinks = [...document.querySelectorAll('.sg-footer-links a')].map((el) => el.getAttribute('href'));
    return {
      hasUtility: Boolean(utility),
      utilityText: utility?.innerText || '',
      hasHeader: Boolean(header),
      headerHeight: header ? Math.round(header.getBoundingClientRect().height) : 0,
      headerText: header?.innerText || '',
      breadcrumbText: breadcrumb?.innerText.replace(/\s+/g, ' ').trim() || '',
      hasFooter: Boolean(footer),
      footerText: footer?.innerText || '',
      tabs,
      activeTab: tabs.find((t) => t.id === activeId)?.active || false,
      footerLinks,
    };
  }, expectedActiveTabId);

  assert.ok(info.hasUtility, 'Expected Top Server Bar (.sg-top-utility)');
  assert.match(info.utilityText, /US PvP/i);
  assert.match(info.utilityText, /\bPT\b/);
  assert.match(info.utilityText, /Reset in \d+d \d+h/);
  assert.ok(info.hasHeader, 'Expected Universal Header (.sg-shell-header)');
  assert.match(info.headerText, /Suppressed Guild/);
  assert.equal(info.tabs.length, 7, `Expected 7 nav tabs, got ${info.tabs.length}`);
  assert.ok(info.activeTab, `Expected ${expectedActiveTabId} to be active`);
  if (expectedBreadcrumbRe) {
    assert.match(info.breadcrumbText, expectedBreadcrumbRe);
  }
  assert.ok(info.hasFooter, 'Expected Universal Footer (.sg-shell-footer)');
  assert.match(info.footerText, /Suppressed Guild/);
  assert.ok(info.footerLinks.includes('/'), 'Expected / link in Universal Footer');
  assert.ok(info.footerLinks.includes('/raids/hyjal'), 'Expected /raids/hyjal link in Universal Footer');
  assert.ok(info.footerLinks.includes('/loot'), 'Expected /loot link in Universal Footer');
  return info;
}

export async function verifyHomeView(page, baseUrl, shotPath) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.waitForSelector('#panel-home:not([hidden]) .home-hero-card');
  const shell = await assertUniversalHeaderAndFooter(page, 'tab-home', /Suppressed Guild\s*\/\s*Home/i);
  assert.ok(shell.headerHeight <= 68, `Expected compact single-row desktop header <= 68px, got ${shell.headerHeight}px`);

  const homeCounts = await page.evaluate(() => ({
    navIcons: document.querySelectorAll('.sg-shell-nav .tab-btn svg').length,
    utilityIcons: document.querySelectorAll('.sg-top-utility .sg-utility-item svg').length,
    donutSvg: document.querySelectorAll('#panel-home .viz-donut-svg').length,
    jumpCards: document.querySelectorAll('#panel-home .home-jump-card').length,
    jumpIcons: document.querySelectorAll('#panel-home .home-jump-icon svg').length,
    priorityCards: document.querySelectorAll('#panel-home .home-priority-card').length,
    newsCards: document.querySelectorAll('#panel-home .home-news-card').length,
    newsItems: document.querySelectorAll('#panel-home .home-news-item').length,
    filterPills: document.querySelectorAll('#panel-home .home-filter-pill').length,
    headerMaxW: getComputedStyle(document.querySelector('.sg-header-inner')).maxWidth,
    shellMaxW: getComputedStyle(document.querySelector('.app-shell')).maxWidth,
    homeText: document.querySelector('#panel-home')?.innerText || '',
  }));
  assert.equal(homeCounts.navIcons, 7, `Expected 7 nav icons, got ${homeCounts.navIcons}`);
  assert.equal(homeCounts.utilityIcons, 2, `Expected 2 top bar icons, got ${homeCounts.utilityIcons}`);
  assert.equal(homeCounts.donutSvg, 1, `Expected readiness donut SVG on homepage, got ${homeCounts.donutSvg}`);
  assert.equal(homeCounts.jumpCards, 4, `Expected 4 quick-jump cards, got ${homeCounts.jumpCards}`);
  assert.equal(homeCounts.jumpIcons, 4, `Expected 4 jump card icons, got ${homeCounts.jumpIcons}`);
  assert.equal(homeCounts.priorityCards, 3, `Expected 3 priority cards, got ${homeCounts.priorityCards}`);
  assert.equal(homeCounts.newsCards, 2, `Expected 2 news cards, got ${homeCounts.newsCards}`);
  assert.equal(homeCounts.filterPills, 4, `Expected 4 news filter pills, got ${homeCounts.filterPills}`);
  assert.ok(homeCounts.newsItems >= 2 && homeCounts.newsItems <= 10, `Expected 5 per column by default, got ${homeCounts.newsItems}`);
  assert.equal(homeCounts.headerMaxW, '1200px', `Expected 1200px header max-width, got ${homeCounts.headerMaxW}`);
  assert.equal(homeCounts.shellMaxW, '1200px', `Expected 1200px app-shell max-width, got ${homeCounts.shellMaxW}`);
  assert.match(homeCounts.homeText, /Suppressed Guild Command Center/i);
  assert.match(homeCounts.homeText, /Wowhead News/i);
  assert.match(homeCounts.homeText, /Blizzard Blue Posts/i);
  assert.match(homeCounts.homeText, /Updated hourly via \$0 GitHub Actions/i);

  const deskAudit = await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  if (shotPath) await page.screenshot({ path: shotPath, fullPage: true });

  await page.click('#panel-home .home-news-toggle[data-news-col="wowhead"]');
  const expandedCount = await page.$$eval('#panel-home .home-news-item', (els) => els.length);
  assert.ok(expandedCount > homeCounts.newsItems, `Expected Show all to expand news items (${expandedCount} > ${homeCounts.newsItems})`);
  await page.click('#panel-home .home-filter-pill[data-news-filter="HOTFIX"]');
  const hotfixCount = await page.$$eval('#panel-home .home-news-item', (els) => els.length);
  assert.ok(hotfixCount >= 1 && hotfixCount < expandedCount, `Expected Hotfixes filter to narrow items, got ${hotfixCount}`);
  await page.click('#panel-home .home-filter-pill[data-news-filter="ALL"]');
  await page.click('#panel-home .home-news-toggle[data-news-col="wowhead"]');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(150);
  const mobileAudit = await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  await page.setViewportSize({ width: 1440, height: 900 });
  return { ...homeCounts, deskAudit, mobileAudit };
}

export async function verifyRaidsHub(page, baseUrl, shotPath) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/raids`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#panel-raids:not([hidden]) .raids-hero-card');
  await assertUniversalHeaderAndFooter(page, 'tab-raids', /Suppressed Guild\s*\/\s*Raids/i);

  const raidText = await page.$eval('#panel-raids', (el) => el.innerText);
  assert.match(raidText, /Hyjal Summit \(20-Man\)/i);
  assert.match(raidText, /13 Bosses/i);
  assert.match(raidText, /85 Drops Tracked/i);
  assert.match(raidText, /Bandalar 3:56/i);
  assert.match(raidText, /Old Gloomlurker 6:52/i);

  const bossCards = await page.$$eval('#panel-raids .raids-boss-card', (els) =>
    els.map((el) => el.getAttribute('href'))
  );
  assert.equal(bossCards.length, 13, `Expected 13 boss quick-jump cards, got ${bossCards.length}`);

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
  const shell = await assertUniversalHeaderAndFooter(
    page,
    'tab-raids',
    /Suppressed Guild\s*\/\s*Raids\s*\/\s*Hyjal Summit/i
  );
  assert.ok(shell.headerHeight <= 68, `Expected compact Hyjal header <= 68px, got ${shell.headerHeight}px`);
  const hyjalWidths = await page.evaluate(() => ({
    rootMaxW: getComputedStyle(document.querySelector('.infographic-root')).maxWidth,
    navMaxW: getComputedStyle(document.querySelector('.boss-nav')).maxWidth,
    navIcons: document.querySelectorAll('.sg-shell-nav .tab-btn svg').length,
  }));
  assert.equal(hyjalWidths.rootMaxW, '1200px', `Expected 1200px Hyjal root max-width, got ${hyjalWidths.rootMaxW}`);
  assert.equal(hyjalWidths.navMaxW, '1152px', `Expected 1152px Hyjal boss-nav max-width, got ${hyjalWidths.navMaxW}`);
  assert.equal(hyjalWidths.navIcons, 7, `Expected 7 nav icons on Hyjal page, got ${hyjalWidths.navIcons}`);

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
  assert.match(await page.$eval('#infographic-root', (el) => el.innerText), /Old Gloomlurker/i);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(150);
  const mobileAudit = await auditLightThemeAndBorders(page, 'rgb(244, 241, 234)');

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click('#sgBreadcrumb a[href="/raids"]');
  await page.waitForSelector('#panel-raids:not([hidden]) .raids-hero-card');
  assert.equal(new URL(page.url()).pathname, '/raids');
  return { boss1Images: boss1Images.total, desktopOverflow: desktopAudit, mobileOverflow: mobileAudit };
}

export async function verifyLootAndProfile(page, baseUrl, shots = {}) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/loot`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#panel-loot:not([hidden]) .loot-card');
  await assertUniversalHeaderAndFooter(page, 'tab-loot', /Suppressed Guild\s*\/\s*Loot Council/i);
  assert.equal(await page.$$eval('#panel-loot .loot-card', (els) => els.length), 85);

  await page.click('#toggleWeightsBtn');
  assert.equal(await page.$eval('#weightsFormulaPanel', (el) => el.hidden), false);
  await page.selectOption('#lootBossFilter', 'bandalar');
  assert.equal(await page.$$eval('#panel-loot .loot-card', (els) => els.length), 7);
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
  const breadcrumb = await page.$eval('#sgBreadcrumb', (el) => el.innerText.replace(/\s+/g, ' ').trim());
  assert.match(breadcrumb, /Suppressed Guild\s*\/\s*Roster\s*\/\s*Mana Check/i);
  await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  if (shots.profile) await page.screenshot({ path: shots.profile, fullPage: true });
}
