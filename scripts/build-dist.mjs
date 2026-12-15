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

async function copyDirFiltered(srcDir, destDir, extFilter) {
  await fs.mkdir(destDir, { recursive: true });
  const entries = await fs.readdir(srcDir, { withFileTypes: true });
  const copied = [];
  for (const entry of entries) {
    if (entry.isFile() && extFilter.test(entry.name)) {
      const content = await fs.readFile(path.join(srcDir, entry.name), 'utf8');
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

async function copyDirRecursive(srcDir, destDir) {
  await fs.cp(srcDir, destDir, { recursive: true });
  return countFilesRecursive(destDir);
}

async function buildDist() {
  buildHyjalBundle();

  const [indexHtml, appJs, auditRaw, lootRaw, ...cssParts] = await Promise.all([
    fs.readFile(path.join(ROOT, 'public', 'index.html'), 'utf8'),
    fs.readFile(path.join(ROOT, 'public', 'app.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'public', 'data', 'audit.json'), 'utf8'),
    fs.readFile(path.join(ROOT, 'public', 'data', 'loot.json'), 'utf8'),
    ...CSS_FILES.map((name) => fs.readFile(path.join(ROOT, 'public', 'css', name), 'utf8')),
  ]);

  const minCss = minifyCss(cssParts.join('\n'));
  const minAuditJson = JSON.stringify(JSON.parse(auditRaw));
  const minLootJson = JSON.stringify(JSON.parse(lootRaw));
  const safeInlineAudit = escapeInlineJson(minAuditJson);

  const cssBlockPattern = /(?:\s*<link\s+rel="stylesheet"\s+href="\/css\/[^"]+\.css"\s*\/?>)+/i;
  if (!cssBlockPattern.test(indexHtml)) {
    throw new Error('Could not find <link rel="stylesheet" href="/css/*.css" /> tags in public/index.html');
  }

  const appScriptPattern = /<script\s+type="module"\s+src="\/app\.js"><\/script>/i;
  if (!appScriptPattern.test(indexHtml)) {
    throw new Error('Could not find <script type="module" src="/app.js"></script> in public/index.html');
  }

  const distHtml = indexHtml
    .replace(cssBlockPattern, `\n  <style>${minCss}</style>`)
    .replace(
      appScriptPattern,
      `<script id="audit-data-inline" type="application/json">${safeInlineAudit}</script>\n  <script type="module" src="/app.js"></script>`
    );

  const headersContent = `/*
  Cache-Control: public, max-age=300, stale-while-revalidate=86400
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
/src/*
  Cache-Control: public, max-age=300, stale-while-revalidate=86400
/js/*
  Cache-Control: public, max-age=300, stale-while-revalidate=86400
/app.js
  Cache-Control: public, max-age=300, stale-while-revalidate=86400
`;

  const redirectsContent = `/hyjal /hyjal/ 301
/* /index.html 200
`;

  await fs.rm(DIST_DIR, { recursive: true, force: true });
  await fs.mkdir(path.join(DIST_DIR, 'data'), { recursive: true });

  const [jsFiles, srcFiles, hyjalFiles] = await Promise.all([
    copyDirFiltered(path.join(ROOT, 'public', 'js'), path.join(DIST_DIR, 'js'), /\.js$/i),
    copyDirFiltered(path.join(ROOT, 'src'), path.join(DIST_DIR, 'src'), /\.mjs$/i),
    copyDirRecursive(path.join(ROOT, 'public', 'hyjal'), path.join(DIST_DIR, 'hyjal')),
    fs.writeFile(path.join(DIST_DIR, 'index.html'), distHtml, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, 'app.js'), appJs, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, 'data', 'audit.json'), minAuditJson, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, 'data', 'loot.json'), minLootJson, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, '_headers'), headersContent, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, '_redirects'), redirectsContent, 'utf8'),
  ]);

  const htmlBytes = Buffer.byteLength(distHtml, 'utf8');
  console.log(
    `Built dist/ successfully: index.html=${htmlBytes}B (css=${Buffer.byteLength(minCss, 'utf8')}B, inline audit=${Buffer.byteLength(minAuditJson, 'utf8')}B, js=${jsFiles.length}, src=${srcFiles.length}, hyjal=${hyjalFiles})`
  );
}

buildDist().catch((err) => {
  console.error(err);
  process.exit(1);
});
