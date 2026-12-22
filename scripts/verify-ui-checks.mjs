import assert from 'node:assert/strict';

export { verifyLootAndProfile } from './verify-ui-loot.mjs';
export { verifyChangelogAndNotifications } from './verify-ui-changelog.mjs';

export async function auditLightThemeAndBorders(page, expectedCanvasRgb = 'rgb(248, 250, 252)') {
  const audit = await page.evaluate(() => {
    const bodyBg = getComputedStyle(document.body).backgroundColor;
    const thickElements = [];
    for (const el of document.querySelectorAll('*')) {
      const cs = getComputedStyle(el);
      const sides = [['borderTopStyle', 'borderTopWidth'], ['borderRightStyle', 'borderRightWidth'],
        ['borderBottomStyle', 'borderBottomWidth'], ['borderLeftStyle', 'borderLeftWidth'], ['outlineStyle', 'outlineWidth']];
      for (const [sp, wp] of sides) {
        if (cs[sp] === 'none') continue;
        const val = parseFloat(cs[wp]);
        if (Number.isFinite(val) && val >= 3) {
          thickElements.push(`${el.tagName}.${el.className}:${wp}=${val}`);
        }
      }
    }
    return { bodyBg, thickElements, scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth };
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
    const tabs = [...document.querySelectorAll('.sg-shell-nav .tab-btn')].map((el) => ({ id: el.id, text: el.textContent.trim(), active: el.classList.contains('active') }));
    const footerLinks = [...document.querySelectorAll('.sg-footer-links a')].map((el) => el.getAttribute('href'));
    return { hasUtility: Boolean(utility), utilityText: utility?.innerText || '', hasHeader: Boolean(header),
      headerHeight: header ? Math.round(header.getBoundingClientRect().height) : 0, headerText: header?.innerText || '',
      breadcrumbText: breadcrumb?.innerText.replace(/\s+/g, ' ').trim() || '', hasFooter: Boolean(footer),
      footerText: footer?.innerText || '', tabs, activeTab: tabs.find((t) => t.id === activeId)?.active || false, footerLinks };
  }, expectedActiveTabId);

  assert.ok(info.hasUtility, 'Expected Top Server Bar (.sg-top-utility)');
  assert.match(info.utilityText, /US PvP/i);
  assert.match(info.utilityText, /\bPT\b/);
  assert.match(info.utilityText, /Reset in \d+d \d+h/);
  assert.ok(info.hasHeader, 'Expected Universal Header (.sg-shell-header)');
  assert.match(info.headerText, /Suppressed Guild/);
  assert.equal(info.tabs.length, 9, `Expected 9 nav tabs, got ${info.tabs.length}`);
  assert.ok(info.activeTab, `Expected ${expectedActiveTabId} to be active`);
  if (expectedBreadcrumbRe) {
    assert.match(info.breadcrumbText, expectedBreadcrumbRe);
  }
  assert.ok(info.hasFooter, 'Expected Universal Footer (.sg-shell-footer)');
  assert.match(info.footerText, /Suppressed Guild/);
  assert.ok(info.footerLinks.includes('/'), 'Expected / link in Universal Footer');
  assert.ok(info.footerLinks.includes('/raids/hyjal'), 'Expected /raids/hyjal link in Universal Footer');
  assert.ok(info.footerLinks.includes('/loot'), 'Expected /loot link in Universal Footer');
  assert.ok(info.footerLinks.includes('/comp'), 'Expected /comp link in Universal Footer');
  assert.ok(info.footerLinks.includes('/changelog'), 'Expected /changelog link in Universal Footer');
  return info;
}
export async function assertChromeMetrics(page, { label, maxHeader, maxTopChrome = 0 }) {
  await page.waitForFunction(() => { const nav = document.querySelector('.sg-nav-inline'); return !nav || nav.scrollWidth <= nav.clientWidth + 2; }, null, { timeout: 5000 }).catch(() => {});
  const m = await page.evaluate(() => {
    const tabs = [...document.querySelectorAll('.sg-shell-nav .tab-btn')];
    const heightOf = (sel) => {
      const el = document.querySelector(sel);
      return el ? Math.round(el.getBoundingClientRect().height) : 0;
    };
    const nav = document.querySelector('.sg-nav-inline');
    return {
      headerHeight: heightOf('.sg-shell-header'), navScrollWidth: nav ? nav.scrollWidth : 0, navClientWidth: nav ? nav.clientWidth : 0,
      topChrome: heightOf('.sg-top-utility') + heightOf('.sg-shell-header') + heightOf('.sg-breadcrumb-bar'),
      tops: tabs.map((el) => Math.round(el.getBoundingClientRect().top)), scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth,
    };
  });
  assert.ok(m.headerHeight <= maxHeader, `${label}: header ${m.headerHeight}px > ${maxHeader}px`);
  if (maxTopChrome > 0) {
    assert.ok(m.topChrome <= maxTopChrome, `${label}: top chrome ${m.topChrome}px > ${maxTopChrome}px`);
  }
  assert.equal(m.tops.length, 9, `${label}: expected 9 nav tabs, got ${m.tops.length}`);
  const spread = Math.max(...m.tops) - Math.min(...m.tops);
  assert.ok(spread <= 2, `${label}: nav tabs not on one row (tops ${m.tops.join(',')})`);
  assert.ok(m.navScrollWidth <= m.navClientWidth + 2, `${label}: nav tabs clipped (${m.navScrollWidth} > ${m.navClientWidth})`);
  assert.ok(m.scrollWidth <= m.innerWidth + 2, `${label}: overflow ${m.scrollWidth} > ${m.innerWidth}`);
  return m;
}
export async function assertNavVisible(page, label) {
  const m = await page.evaluate(() => {
    const tabs = [...document.querySelectorAll('.sg-shell-nav .tab-btn')];
    const header = document.querySelector('.sg-shell-header');
    return {
      headerHeight: header ? Math.round(header.getBoundingClientRect().height) : 0, tabCount: tabs.length,
      minTabWidth: tabs.length ? Math.min(...tabs.map((el) => el.getBoundingClientRect().width)) : 0,
      scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth,
    };
  });
  assert.ok(m.headerHeight > 0, `${label}: header not visible`);
  assert.equal(m.tabCount, 9, `${label}: expected 9 nav tabs, got ${m.tabCount}`);
  assert.ok(m.minTabWidth > 0, `${label}: a nav tab is clipped (min width ${m.minTabWidth})`);
  assert.ok(m.scrollWidth <= m.innerWidth + 2, `${label}: overflow ${m.scrollWidth} > ${m.innerWidth}`);
  return m;
}
export async function assertPrintHidesChrome(page, selectors) {
  await page.emulateMedia({ media: 'print' });
  try {
    const displays = await page.evaluate((sels) => sels.map((sel) => {
      const el = document.querySelector(sel);
      return el ? getComputedStyle(el).display : 'missing';
    }), selectors);
    selectors.forEach((sel, i) => assert.equal(displays[i], 'none', `print: ${sel} display=${displays[i]}`));
  } finally {
    await page.emulateMedia({ media: 'screen' });
  }
}

export async function verifyHomeView(page, baseUrl, shotPath) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.waitForSelector('#panel-home:not([hidden]) .home-hero-card');
  const shell = await assertUniversalHeaderAndFooter(page, 'tab-home', /Suppressed Guild\s*\/\s*Home/i);
  assert.ok(shell.headerHeight <= 52, `Expected compact single-row desktop header <= 52px, got ${shell.headerHeight}px`);
  await assertChromeMetrics(page, { label: 'home 1440', maxHeader: 52, maxTopChrome: 104 });

  const homeCounts = await page.evaluate(() => ({
    navIcons: document.querySelectorAll('.sg-shell-nav .tab-btn svg').length, utilityIcons: document.querySelectorAll('.sg-top-utility .sg-utility-item svg').length,
    donutSvg: document.querySelectorAll('#panel-home .viz-donut-svg').length, jumpCards: document.querySelectorAll('#panel-home .home-jump-card').length,
    jumpIcons: document.querySelectorAll('#panel-home .home-jump-icon svg').length, priorityCards: document.querySelectorAll('#panel-home .home-priority-card').length,
    newsCards: document.querySelectorAll('#panel-home .home-news-card').length, newsItems: document.querySelectorAll('#panel-home .home-news-item').length,
    filterPills: document.querySelectorAll('#panel-home .home-filter-pill').length, headerMaxW: getComputedStyle(document.querySelector('.sg-header-inner')).maxWidth,
    shellMaxW: getComputedStyle(document.querySelector('.app-shell')).maxWidth, homeText: document.querySelector('#panel-home')?.innerText || '' }));
  assert.equal(homeCounts.navIcons, 9, `Expected 9 nav icons, got ${homeCounts.navIcons}`);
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

  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(150);
  const mobileAudit = await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  await assertNavVisible(page, 'home 390');
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.waitForTimeout(150);
  const narrow = await assertChromeMetrics(page, { label: 'home 1024', maxHeader: 52 });
  await assertPrintHidesChrome(page, ['.sg-top-utility', '.sg-shell-header', '.sg-breadcrumb-bar']);
  await page.setViewportSize({ width: 1440, height: 900 });
  return { ...homeCounts, deskAudit, mobileAudit, narrow };
}

export async function verifyRaidsHub(page, baseUrl, shotPath) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/raids`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#panel-raids:not([hidden]) .raids-hero-card');
  await assertUniversalHeaderAndFooter(page, 'tab-raids', /Suppressed Guild\s*\/\s*Raids/i);

  const raidText = await page.$eval('#panel-raids', (el) => el.innerText);
  assert.match(raidText, /Hyjal Summit \(20-Man\)/i);
  assert.match(raidText, /13 Bosses/i);
  const dropsTracked = raidText.match(/(\d+)\s+Hyjal drops/i);
  assert.ok(dropsTracked && Number(dropsTracked[1]) >= 130, `Expected >=130 Hyjal drops tracked, got ${dropsTracked?.[1] || 'none'}`);
  assert.match(raidText, /Guild Drops \(\d+\)/);
  assert.match(raidText, /Bandalar 3:05/i);
  assert.match(raidText, /10\s*\/\s*13/);
  assert.match(raidText, /Kathris/i);
  assert.match(raidText, /Barrow Deeps/i);
  assert.match(raidText, /Sylvestris/i);

  const bossCards = await page.$$eval('#panel-raids .raids-boss-card', (els) =>
    els.map((el) => el.getAttribute('href'))
  );
  assert.equal(bossCards.length, 13, `Expected 13 boss quick-jump cards, got ${bossCards.length}`);

  const deskAudit = await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  if (shotPath) await page.screenshot({ path: shotPath, fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(150);
  const mobileAudit = await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  await page.setViewportSize({ width: 1440, height: 900 });
  return { bossCards: bossCards.length, desktopOverflow: deskAudit, mobileOverflow: mobileAudit };
}

export async function verifyRaidAnalysis(page, baseUrl, shotPath) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/raids/analysis`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#panel-raids:not([hidden]) .ra-kpi-card');
  await assertUniversalHeaderAndFooter(page, 'tab-raids', /Suppressed Guild\s*\/\s*Raids\s*\/\s*Raid Analysis/i);
  assert.match(await page.title(), /Raid Analysis — Suppressed Guild/);
  const counts = await page.evaluate(() => ({
    kpis: document.querySelectorAll('#panel-raids .ra-kpi-card').length, wipePills: document.querySelectorAll('#panel-raids [data-ra-wipe]').length,
    fightPills: document.querySelectorAll('#panel-raids [data-ra-fight]').length, fightRows: document.querySelectorAll('#panel-raids .ra-fight-table tbody tr').length,
    optCards: document.querySelectorAll('#panel-raids .ra-opt-card').length, mirrorCards: document.querySelectorAll('#panel-raids .ra-mirror-card').length,
    text: document.querySelector('#panel-raids')?.innerText || '' }));
  assert.equal(counts.kpis, 4, `Expected 4 KPI cards, got ${counts.kpis}`); assert.equal(counts.wipePills, 5, `Expected 5 wipe boss pills, got ${counts.wipePills}`);
  assert.equal(counts.fightPills, 8, `Expected 8 fight selector pills, got ${counts.fightPills}`); assert.ok(counts.fightRows >= 19, `Expected >=19 rotation table rows, got ${counts.fightRows}`);
  assert.equal(counts.optCards, 6, `Expected 6 optimization cards, got ${counts.optCards}`); assert.equal(counts.mirrorCards, 3, `Expected 3 mirror cards, got ${counts.mirrorCards}`);
  assert.match(counts.text, /3\.6%/);
  assert.match(counts.text, /Malady/);
  assert.match(counts.text, /Mind Flay 40/);
  assert.match(counts.text, /Rotation Breakdown \/ Key Optimization/);
  assert.match(counts.text, /Tatertot Surprise/);
  const deskAudit = await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  if (shotPath) await page.screenshot({ path: shotPath, fullPage: true });
  await page.click('#panel-raids [data-ra-fight="kathris-w6"]'); await page.waitForTimeout(150);
  assert.match(await page.$eval('#panel-raids .ra-fight-table', (el) => el.innerText), /Mana Check/);
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(150);
  const mobileAudit = await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  await page.setViewportSize({ width: 1440, height: 900 });
  return { fightRows: counts.fightRows, deskAudit, mobileAudit };
}

export async function verifyHyjalGuide(page, baseUrl, shotPath) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/raids/hyjal`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#infographic-root[data-rendered="true"]');
  await page.waitForLoadState('networkidle');
  assert.equal(new URL(page.url()).pathname, '/raids/hyjal');
  const shell = await assertUniversalHeaderAndFooter(page, 'tab-raids', /Suppressed Guild\s*\/\s*Raids\s*\/\s*Hyjal Summit/i);
  assert.ok(shell.headerHeight <= 52, `Expected compact Hyjal header <= 52px, got ${shell.headerHeight}px`);
  await assertChromeMetrics(page, { label: 'hyjal 1440', maxHeader: 52, maxTopChrome: 104 });
  const hyjalWidths = await page.evaluate(() => ({ rootMaxW: getComputedStyle(document.querySelector('.infographic-root')).maxWidth,
    navMaxW: getComputedStyle(document.querySelector('.boss-nav')).maxWidth, navIcons: document.querySelectorAll('.sg-shell-nav .tab-btn svg').length,
    mastheadTop: Math.round(document.querySelector('.masthead')?.getBoundingClientRect().top || 0) }));
  assert.ok(hyjalWidths.mastheadTop > 0 && hyjalWidths.mastheadTop <= 230, `Expected Hyjal masthead top <= 230px, got ${hyjalWidths.mastheadTop}px`);
  assert.equal(hyjalWidths.rootMaxW, '1200px', `Expected 1200px Hyjal root max-width, got ${hyjalWidths.rootMaxW}`);
  assert.equal(hyjalWidths.navMaxW, '1152px', `Expected 1152px Hyjal boss-nav max-width, got ${hyjalWidths.navMaxW}`);
  assert.equal(hyjalWidths.navIcons, 9, `Expected 9 nav icons on Hyjal page, got ${hyjalWidths.navIcons}`);

  const boss1Images = await page.$$eval('#infographic-root img', (imgs) => ({ total: imgs.length, broken: imgs.filter((i) => !i.complete || i.naturalWidth <= 0).map((i) => i.getAttribute('src')) }));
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
  await assertNavVisible(page, 'hyjal 390');
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.waitForTimeout(800);
  await assertChromeMetrics(page, { label: 'hyjal 1024', maxHeader: 52 });
  await assertPrintHidesChrome(page, ['.sg-top-utility', '.sg-shell-header', '.sg-breadcrumb-bar', '.boss-nav']);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click('#sgBreadcrumb a[href="/raids"]');
  await page.waitForSelector('#panel-raids:not([hidden]) .raids-hero-card');
  assert.equal(new URL(page.url()).pathname, '/raids');
  return { boss1Images: boss1Images.total, desktopOverflow: desktopAudit, mobileOverflow: mobileAudit };
}

export async function verifyCompView(page, baseUrl, shots = {}) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/comp`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#panel-comp:not([hidden]) .comp-section');
  const shell = await assertUniversalHeaderAndFooter(page, 'tab-comp', /Suppressed Guild\s*\/\s*Comp & Guild/i);
  assert.ok(shell.headerHeight <= 52, `Expected compact single-row desktop header <= 52px, got ${shell.headerHeight}px`);
  await assertChromeMetrics(page, { label: 'comp 1440', maxHeader: 52 });
  await page.evaluate(async () => {
    const step = Math.max(200, Math.floor(window.innerHeight * 0.8));
    const total = document.documentElement.scrollHeight;
    for (let y = 0; y <= total; y += step) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1000);

  const compCounts = await page.evaluate(() => ({
    sections: document.querySelectorAll('#panel-comp .comp-section').length, buffRows: document.querySelectorAll('#panel-comp .comp-buff-row').length,
    providerLinks: document.querySelectorAll('#panel-comp .comp-buff-providers .wow-player-chip').length, roleCards: document.querySelectorAll('#panel-comp .comp-role-card').length,
    classCards: document.querySelectorAll('#panel-comp .comp-class-card').length, recruitCards: document.querySelectorAll('#panel-comp .comp-recruit-card').length,
    filterPills: document.querySelectorAll('#panel-comp .comp-filter-pill').length, printButton: document.querySelectorAll('#panel-comp .comp-print-btn').length,
    brokenImgs: [...document.querySelectorAll('#panel-comp img')].filter((i) => !i.complete || i.naturalWidth <= 0).length, compText: document.querySelector('#panel-comp')?.innerText || '' }));
  assert.equal(compCounts.sections, 4, `Expected 4 comp sections, got ${compCounts.sections}`);
  assert.equal(compCounts.buffRows, 15, `Expected 15 buff coverage rows, got ${compCounts.buffRows}`);
  assert.equal(compCounts.roleCards, 4, `Expected 4 role cards, got ${compCounts.roleCards}`);
  assert.equal(compCounts.classCards, 9, `Expected 9 class cards, got ${compCounts.classCards}`);
  assert.equal(compCounts.recruitCards, 5, `Expected 5 open recruitment priority cards, got ${compCounts.recruitCards}`);
  assert.equal(compCounts.filterPills, 3, `Expected 3 buff filter pills, got ${compCounts.filterPills}`);
  assert.equal(compCounts.printButton, 1, `Expected 1 Print 1-Pager button, got ${compCounts.printButton}`);
  assert.equal(compCounts.brokenImgs, 0, `Expected 0 broken comp images, got ${compCounts.brokenImgs}`);
  assert.ok(compCounts.providerLinks > 0, `Expected provider profile links, got ${compCounts.providerLinks}`);
  assert.match(compCounts.compText, /Ideal 20-Man Comp/i);
  assert.match(compCounts.compText, /Buff Coverage/i);
  assert.match(compCounts.compText, /COVERED/);
  assert.match(compCounts.compText, /THIN/);
  assert.match(compCounts.compText, /MISSING/);
  assert.match(compCounts.compText, /Recruitment Priorities/);
  assert.match(compCounts.compText, /Protection Paladin/);
  assert.match(compCounts.compText, /Holy Paladin/);
  assert.match(compCounts.compText, /Warlock/);
  assert.match(compCounts.compText, /Restoration Shaman/);
  assert.match(compCounts.compText, /Marksmanship Hunter/);
  assert.match(compCounts.compText, /Feral \/ Balance Druid/);
  assert.match(compCounts.compText, /2x 10-Man/);
  assert.match(compCounts.compText, /Tank bottleneck/i);
  assert.match(compCounts.compText, /Guild Expectations & Loot Guidelines/);
  assert.match(compCounts.compText, /Print \/ Save 1-Pager/);
  assert.match(compCounts.compText, /whisper an officer or the gm/i);
  assert.match(compCounts.compText, /zero mid-raid loot drama/i);
  assert.match(compCounts.compText, /Week 1-2/);
  assert.doesNotMatch(compCounts.compText, /kick (them|him|her|players|the trial)/i);

  await page.click('#panel-comp .comp-filter-pill[data-comp-filter="NEEDS"]');
  const needsRows = await page.$$eval('#panel-comp .comp-buff-row', (els) => els.length);
  assert.ok(needsRows > 0, `Expected Missing & Thin filter to show rows, got ${needsRows}`);
  assert.ok(needsRows < compCounts.buffRows, `Expected Missing & Thin filter to narrow rows, got ${needsRows}`);
  const needsStatuses = await page.$$eval('#panel-comp .comp-buff-row', (els) => els.map((el) => el.dataset.status));
  assert.ok(needsStatuses.every((s) => s !== 'COVERED'), `Missing & Thin rows must exclude COVERED, got ${needsStatuses.join(',')}`);
  await page.click('#panel-comp .comp-filter-pill[data-comp-filter="COVERED"]');
  const coveredRows = await page.$$eval('#panel-comp .comp-buff-row', (els) => els.length);
  assert.ok(coveredRows > 0, `Expected Covered filter to show rows, got ${coveredRows}`);
  assert.ok(coveredRows < compCounts.buffRows, `Expected Covered filter to narrow rows, got ${coveredRows}`);
  await page.click('#panel-comp .comp-filter-pill[data-comp-filter="ALL"]');
  assert.equal(await page.$$eval('#panel-comp .comp-buff-row', (els) => els.length), 15);

  const deskAudit = await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  if (shots.desktop) await page.screenshot({ path: shots.desktop, fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(150);
  const mobileAudit = await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  await assertNavVisible(page, 'comp 390');
  if (shots.mobile) await page.screenshot({ path: shots.mobile, fullPage: true });
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.waitForTimeout(800);
  await assertChromeMetrics(page, { label: 'comp 1024', maxHeader: 52 });
  await assertPrintHidesChrome(page, ['.sg-top-utility', '.sg-shell-header', '.sg-breadcrumb-bar', '.comp-print-btn']);
  await page.setViewportSize({ width: 1440, height: 900 });
  return { buffRows: compCounts.buffRows, recruitCards: compCounts.recruitCards, deskAudit, mobileAudit };
}
