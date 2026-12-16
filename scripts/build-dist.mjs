import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildBundle as buildHyjalBundle } from '../hyjal-src/scripts/build-bundle.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');

const CSS_FILES = [
  'base.css',
  'tables.css',
  'profile.css',
  'infographics.css',
  'loot.css',
  'raids.css',
  'home.css',
  'comp.css',
  'changelog.css',
  'raid-analysis.css',
  'wow-classes.css',
  'theme-dark.css',
];

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*{\s*/g, '{')
    .replace(/\s*}\s*/g, '}')
    .replace(/\s*;\s*/g, ';')
    .replace(/\s*,\s*/g, ',')
    .replace(/;}/g, '}')
    .trim();
}

function escapeInlineJson(jsonStr) {
  return jsonStr.replace(/<\/script/gi, '<\\/script');
}

function stampEsModuleImports(source, buildVer) {
  return source.replace(
    /(from\s+['"])((?:\.\.?\/|\/(?:js|src)\/)[^'"?]+\.(?:m?js))(['"])/g,
    `$1$2?v=${buildVer}$3`
  );
}

async function listFilesSorted(dir, baseDir = ROOT) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const out = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await listFilesSorted(full, baseDir)));
    } else if (entry.isFile()) {
      out.push({ full, rel: path.relative(baseDir, full).replace(/\\/g, '/') });
    }
  }
  return out.sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));
}

async function computeBuildVersion() {
  const files = [
    ...(await listFilesSorted(path.join(ROOT, 'public'))),
    ...(await listFilesSorted(path.join(ROOT, 'src'))),
  ].sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));

  const hash = crypto.createHash('sha256');
  for (const file of files) {
    const buf = await fs.readFile(file.full);
    hash.update(file.rel);
    hash.update('\0');
    hash.update(buf);
  }
  return hash.digest('hex').slice(0, 8);
}

async function copyDirStamped(srcDir, destDir, extFilter, buildVer) {
  await fs.mkdir(destDir, { recursive: true });
  const entries = await fs.readdir(srcDir, { withFileTypes: true });
  const copied = [];
  for (const entry of entries) {
    if (entry.isFile() && extFilter.test(entry.name)) {
      const raw = await fs.readFile(path.join(srcDir, entry.name), 'utf8');
      const content = stampEsModuleImports(raw, buildVer);
      await fs.writeFile(path.join(destDir, entry.name), content, 'utf8');
      copied.push(entry.name);
    }
  }
  return copied;
}

async function countFilesRecursive(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  let count = 0;
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    count += entry.isDirectory() ? await countFilesRecursive(full) : 1;
  }
  return count;
}

async function copyHyjalStatic(srcDir, destDir) {
  await fs.cp(srcDir, destDir, {
    recursive: true,
    filter: (src) => path.resolve(src) !== path.resolve(srcDir, 'index.html'),
  });
  return countFilesRecursive(destDir);
}

function buildHeadersContent() {
  const noStore = '  Cache-Control: public, max-age=0, must-revalidate';
  return [
    '/*',
    '  X-Content-Type-Options: nosniff',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    '/',
    noStore,
    '/*.html',
    noStore,
    '/raids/*',
    noStore,
    '/raids',
    noStore,
    '/comp',
    noStore,
    '/changelog',
    noStore,
    '/roster',
    noStore,
    '/impact',
    noStore,
    '/loot',
    noStore,
    '/matrix',
    noStore,
    '/enchants',
    noStore,
    '/app.js',
    noStore,
    '/js/*',
    noStore,
    '/src/*',
    noStore,
    '/data/*',
    noStore,
    '/hyjal/dist/*',
    noStore,
    '/hyjal/src/*',
    noStore,
    '/hyjal/assets/*',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
  ].join('\n');
}

function buildDistIndexHtml(indexHtml, minCss, safeInlineAudit, safeInlineLoot, safeInlineNews, safeInlineHyjalStats, safeInlineRaidAnalysis, safeInlineChangelog, buildVer) {
  const cssBlockPattern = /(?:\s*<link\s+rel="stylesheet"\s+href="\/css\/[^"]+\.css"\s*\/?>)+/i;
  if (!cssBlockPattern.test(indexHtml)) {
    throw new Error('Could not find <link rel="stylesheet" href="/css/*.css" /> tags in public/index.html');
  }
  const appScriptPattern = /<script\s+type="module"\s+src="\/app\.js"><\/script>/i;
  if (!appScriptPattern.test(indexHtml)) {
    throw new Error('Could not find <script type="module" src="/app.js"></script> in public/index.html');
  }
  return indexHtml
    .replace(cssBlockPattern, `\n  <style>${minCss}</style>`)
    .replace(
      appScriptPattern,
      `<script id="audit-data-inline" type="application/json">${safeInlineAudit}</script>\n  <script id="loot-data-inline" type="application/json">${safeInlineLoot}</script>\n  <script id="news-data-inline" type="application/json">${safeInlineNews}</script>\n  <script id="hyjal-stats-inline" type="application/json">${safeInlineHyjalStats}</script>\n  <script id="raid-analysis-inline" type="application/json">${safeInlineRaidAnalysis}</script>\n  <script id="changelog-data-inline" type="application/json">${safeInlineChangelog}</script>\n  <script type="module" src="/app.js?v=${buildVer}"></script>`
    );
}

function buildDistHyjalHtml(hyjalHtml, minBaseCss, minDarkCss, buildVer) {
  const baseCssPattern = /<link\s+rel="stylesheet"\s+href="\/css\/base\.css"\s*\/?>/i;
  if (!baseCssPattern.test(hyjalHtml)) {
    throw new Error('Could not find /css/base.css link in public/raids/hyjal/index.html');
  }
  const darkCssPattern = /<link\s+rel="stylesheet"\s+href="\/css\/theme-dark\.css"\s*\/?>/i;
  if (!darkCssPattern.test(hyjalHtml)) {
    throw new Error('Could not find /css/theme-dark.css link in public/raids/hyjal/index.html');
  }
  const hyjalCssPattern = /href="\/hyjal\/src\/styles\.css"/i;
  const hyjalJsPattern = /src="\/hyjal\/dist\/bundle\.js"/i;
  const shellClockPattern = /src="\/js\/shell-clock\.js"/i;
  if (!hyjalCssPattern.test(hyjalHtml) || !hyjalJsPattern.test(hyjalHtml)) {
    throw new Error('Could not find Hyjal CSS/JS links in public/raids/hyjal/index.html');
  }
  return hyjalHtml
    .replace(baseCssPattern, `<style>${minBaseCss}</style>`)
    .replace(hyjalCssPattern, `href="/hyjal/src/styles.css?v=${buildVer}"`)
    .replace(darkCssPattern, `<style>${minDarkCss}</style>`)
    .replace(hyjalJsPattern, `src="/hyjal/dist/bundle.js?v=${buildVer}"`)
    .replace(shellClockPattern, `src="/js/shell-clock.js?v=${buildVer}"`);
}

async function buildDist() {
  buildHyjalBundle();
  const buildVer = await computeBuildVersion();

  const [indexHtml, hyjalHtml, appJsRaw, auditRaw, lootRaw, newsRaw, hyjalStatsRaw, raidAnalysisRaw, changelogRaw, ...cssParts] = await Promise.all([
    fs.readFile(path.join(ROOT, 'public', 'index.html'), 'utf8'),
    fs.readFile(path.join(ROOT, 'public', 'raids', 'hyjal', 'index.html'), 'utf8'),
    fs.readFile(path.join(ROOT, 'public', 'app.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'public', 'data', 'audit.json'), 'utf8'),
    fs.readFile(path.join(ROOT, 'public', 'data', 'loot.json'), 'utf8'),
    fs.readFile(path.join(ROOT, 'public', 'data', 'news.json'), 'utf8').catch(() => '{"serverStatus":{"realm":"US PvP","region":"US","status":"online","label":"Online"},"wowheadNews":[],"bluePosts":[]}'),
    fs.readFile(path.join(ROOT, 'public', 'data', 'hyjal-stats.json'), 'utf8').catch(() => '{"bosses":{}}'),
    fs.readFile(path.join(ROOT, 'public', 'data', 'raid-analysis.json'), 'utf8').catch(() => '{"report":{},"wipeAnalyses":[],"fights":[],"rotations":[],"overallOptimizations":[]}'),
    fs.readFile(path.join(ROOT, 'public', 'data', 'changelog.json'), 'utf8').catch(() => '{"generatedAt":null,"snapshotCount":0,"earliestAt":null,"latestAt":null,"dayOverDay":null,"weekOverWeek":null,"majorEvents":[],"events":[]}'),
    ...CSS_FILES.map((name) => fs.readFile(path.join(ROOT, 'public', 'css', name), 'utf8')),
  ]);

  const minBaseCss = minifyCss(cssParts[0]);
  const minDarkCss = minifyCss(cssParts[cssParts.length - 1]);
  const minCss = minifyCss(cssParts.join('\n'));
  const minAuditJson = JSON.stringify(JSON.parse(auditRaw));
  const minLootJson = JSON.stringify(JSON.parse(lootRaw));
  const minNewsJson = JSON.stringify(JSON.parse(newsRaw));
  const minHyjalStatsJson = JSON.stringify(JSON.parse(hyjalStatsRaw));
  const minRaidAnalysisJson = JSON.stringify(JSON.parse(raidAnalysisRaw));
  const minChangelogJson = JSON.stringify(JSON.parse(changelogRaw));

  const distHtml = buildDistIndexHtml(
    indexHtml,
    minCss,
    escapeInlineJson(minAuditJson),
    escapeInlineJson(minLootJson),
    escapeInlineJson(minNewsJson),
    escapeInlineJson(minHyjalStatsJson),
    escapeInlineJson(minRaidAnalysisJson),
    escapeInlineJson(minChangelogJson),
    buildVer
  );
  const distHyjalHtml = buildDistHyjalHtml(hyjalHtml, minBaseCss, minDarkCss, buildVer);
  const distAppJs = stampEsModuleImports(appJsRaw, buildVer);

  const redirectsContent = [
    '/hyjal /raids/hyjal 301',
    '/hyjal/ /raids/hyjal 301',
    '/raids/hyjal /raids/hyjal/index.html 200',
    '/raids/hyjal/ /raids/hyjal/index.html 200',
    '/* /index.html 200',
    '',
  ].join('\n');

  await fs.rm(DIST_DIR, { recursive: true, force: true });
  await fs.mkdir(path.join(DIST_DIR, 'data'), { recursive: true });
  await fs.mkdir(path.join(DIST_DIR, 'raids', 'hyjal'), { recursive: true });

  const [jsFiles, srcFiles, hyjalFiles] = await Promise.all([
    copyDirStamped(path.join(ROOT, 'public', 'js'), path.join(DIST_DIR, 'js'), /\.js$/i, buildVer),
    copyDirStamped(path.join(ROOT, 'src'), path.join(DIST_DIR, 'src'), /\.mjs$/i, buildVer),
    copyHyjalStatic(path.join(ROOT, 'public', 'hyjal'), path.join(DIST_DIR, 'hyjal')),
    fs.writeFile(path.join(DIST_DIR, 'index.html'), distHtml, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, 'raids', 'hyjal', 'index.html'), distHyjalHtml, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, 'app.js'), distAppJs, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, 'data', 'audit.json'), minAuditJson, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, 'data', 'loot.json'), minLootJson, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, 'data', 'news.json'), minNewsJson, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, 'data', 'hyjal-stats.json'), minHyjalStatsJson, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, 'data', 'raid-analysis.json'), minRaidAnalysisJson, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, 'data', 'changelog.json'), minChangelogJson, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, '_headers'), buildHeadersContent(), 'utf8'),
    fs.writeFile(path.join(DIST_DIR, '_redirects'), redirectsContent, 'utf8'),
  ]);

  const htmlBytes = Buffer.byteLength(distHtml, 'utf8');
  console.log(
    `Built dist/ (v=${buildVer}) successfully: index.html=${htmlBytes}B, js=${jsFiles.length}, src=${srcFiles.length}, hyjal=${hyjalFiles}`
  );
}

buildDist().catch((err) => {
  console.error(err);
  process.exit(1);
});
