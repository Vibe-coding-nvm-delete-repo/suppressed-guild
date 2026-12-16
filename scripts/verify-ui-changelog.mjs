import assert from 'node:assert/strict';
import { auditLightThemeAndBorders, assertUniversalHeaderAndFooter } from './verify-ui-checks.mjs';

export async function verifyChangelogAndNotifications(page, baseUrl, shots = {}) {
  const checkMonitor = async (sel) => {
    const text = await page.$eval(sel, (el) => el.innerText);
    assert.match(text, /Last 24 Hours/); assert.match(text, /Last 7 Days/);
  };
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.waitForSelector('#panel-home .imp-monitor');
  await checkMonitor('#panel-home .imp-monitor');
  await page.goto(`${baseUrl}/roster`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#rosterImprovementsMount .imp-monitor');
  await checkMonitor('#rosterImprovementsMount .imp-monitor');
  await page.click('#sgNotifBtn');
  await page.waitForSelector('#sgNotifPopover:not([hidden])');
  assert.match(await page.$eval('#sgNotifPopover', (el) => el.innerText), /Mark all read/);
  await page.click('#sgNotifMarkRead');
  assert.equal(await page.$eval('#sgNotifBadge', (el) => el.hidden), true);
  await page.goto(`${baseUrl}/changelog`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#panel-changelog:not([hidden]) .imp-monitor');
  await assertUniversalHeaderAndFooter(page, 'tab-changelog', /Suppressed Guild\s*\/\s*Changelog/i);
  const before = await page.$$eval('#panel-changelog .cl-item', (els) => els.length);
  await page.fill('#clSearch', 'zzzqqq-nomatch');
  assert.equal(await page.$$eval('#panel-changelog .cl-item', (els) => els.length), 0);
  await page.fill('#clSearch', '');
  assert.equal(await page.$$eval('#panel-changelog .cl-item', (els) => els.length), before);
  await page.click('.cl-cat-pill[data-category="enchant"]');
  await page.click('.cl-cat-pill[data-category="ALL"]');
  await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  if (shots.desktop) await page.screenshot({ path: shots.desktop, fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(150);
  await auditLightThemeAndBorders(page, 'rgb(248, 250, 252)');
  if (shots.mobile) await page.screenshot({ path: shots.mobile, fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(150);
  await page.evaluate(() => { localStorage.setItem('sg-theme', 'dark'); document.documentElement.setAttribute('data-theme', 'dark'); });
  await page.waitForTimeout(200);
  if (shots.dark) await page.screenshot({ path: shots.dark, fullPage: true });
  await page.evaluate(() => { localStorage.setItem('sg-theme', 'light'); document.documentElement.setAttribute('data-theme', 'light'); });
  return { changelogItems: before };
}
