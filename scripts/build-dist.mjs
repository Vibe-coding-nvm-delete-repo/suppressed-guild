import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');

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

async function buildDist() {
  const [indexHtml, stylesCss, appJs, auditRaw, scoringMjs, catalogMjs, impactMjs, infographicsMjs] = await Promise.all([
    fs.readFile(path.join(ROOT, 'public', 'index.html'), 'utf8'),
    fs.readFile(path.join(ROOT, 'public', 'styles.css'), 'utf8'),
    fs.readFile(path.join(ROOT, 'public', 'app.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'public', 'data', 'audit.json'), 'utf8'),
    fs.readFile(path.join(ROOT, 'src', 'scoring.mjs'), 'utf8'),
    fs.readFile(path.join(ROOT, 'src', 'catalog.mjs'), 'utf8'),
    fs.readFile(path.join(ROOT, 'src', 'impact.mjs'), 'utf8'),
    fs.readFile(path.join(ROOT, 'src', 'infographics.mjs'), 'utf8'),
  ]);

  const minCss = minifyCss(stylesCss);
  const auditObj = JSON.parse(auditRaw);
  const minAuditJson = JSON.stringify(auditObj);
  const safeInlineAudit = escapeInlineJson(minAuditJson);

  const stylesheetLinkPattern = /<link\s+rel="stylesheet"\s+href="\/styles\.css"\s*\/?>/i;
  if (!stylesheetLinkPattern.test(indexHtml)) {
    throw new Error('Could not find <link rel="stylesheet" href="/styles.css" /> in public/index.html');
  }

  const appScriptPattern = /<script\s+type="module"\s+src="\/app\.js"><\/script>/i;
  if (!appScriptPattern.test(indexHtml)) {
    throw new Error('Could not find <script type="module" src="/app.js"></script> in public/index.html');
  }

  const distHtml = indexHtml
    .replace(stylesheetLinkPattern, `<style>${minCss}</style>`)
    .replace(
      appScriptPattern,
      `<script id="audit-data-inline" type="application/json">${safeInlineAudit}</script>\n  <script type="module" src="/app.js"></script>`
    );

  const headersContent = `/*
  Cache-Control: public, max-age=300, stale-while-revalidate=86400
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
/src/*
  Cache-Control: public, max-age=31536000, immutable
/app.js
  Cache-Control: public, max-age=300, stale-while-revalidate=86400
`;

  const redirectsContent = `/* /index.html 200
`;

  await fs.rm(DIST_DIR, { recursive: true, force: true });
  await fs.mkdir(path.join(DIST_DIR, 'data'), { recursive: true });
  await fs.mkdir(path.join(DIST_DIR, 'src'), { recursive: true });

  await Promise.all([
    fs.writeFile(path.join(DIST_DIR, 'index.html'), distHtml, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, 'app.js'), appJs, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, 'data', 'audit.json'), minAuditJson, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, 'src', 'scoring.mjs'), scoringMjs, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, 'src', 'catalog.mjs'), catalogMjs, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, 'src', 'impact.mjs'), impactMjs, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, 'src', 'infographics.mjs'), infographicsMjs, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, '_headers'), headersContent, 'utf8'),
    fs.writeFile(path.join(DIST_DIR, '_redirects'), redirectsContent, 'utf8'),
  ]);

  const htmlBytes = Buffer.byteLength(distHtml, 'utf8');
  console.log(
    `Built dist/ successfully: index.html=${htmlBytes}B (css=${Buffer.byteLength(minCss, 'utf8')}B, inline audit=${Buffer.byteLength(minAuditJson, 'utf8')}B)`
  );
}

buildDist().catch((err) => {
  console.error(err);
  process.exit(1);
});
